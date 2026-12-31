import AuthenticationServices
import UIKit
import WebKit

/// La pantalla del juego. Habla con él con window.PAApp (lo mismo que en Android) y window.PATienda (compras, anuncios y entrar con Apple).
final class Pantalla: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, ASWebAuthenticationPresentationContextProviding {
    let almacen = Almacen()
    var sala: [URLQueryItem]?   // la sala de un enlace o de un QR, tal como la espera el juego
    private(set) var red: Red!
    private(set) var web: WKWebView!
    private(set) var arrancado = false
    private var tienda: Tienda!, anuncios: Anuncios!, apple: Apple!
    private var google: ASWebAuthenticationSession?
    private let toque = (UIImpactFeedbackGenerator(style: .light), UIImpactFeedbackGenerator(style: .medium), UIImpactFeedbackGenerator(style: .heavy))

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }   // para no salirse del juego sin querer al deslizar

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Fondo")
        UIApplication.shared.isIdleTimerDisabled = true
        red = Red({ [almacen] in almacen.abre($0) }, { [weak self] in DispatchQueue.main.async { self?.cuenta() } })
        let di: (String, [String: Any]) -> Void = { [weak self] q, d in self?.di(q, d) }
        tienda = Tienda(di)
        anuncios = Anuncios(self, di)
        apple = Apple(self, di)
        monta()
    }

    private func monta() {
        web?.removeFromSuperview()
        arrancado = false
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(Archivos(almacen), forURLScheme: "cocojuego")
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        c.userContentController.add(Debil(self), name: "coco")
        c.userContentController.addUserScript(WKUserScript(source: Self.puente, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        #if DEBUG
        // En las pruebas no se llama a los servidores de verdad
        if ProcessInfo.processInfo.environment["COCO_PRUEBA"] == "1" { c.userContentController.addUserScript(WKUserScript(source: "window.PA_CUENTAS={auth:'https://127.0.0.1:9/',token:'https://127.0.0.1:9/',db:'https://127.0.0.1:9'};window.PA_API='https://127.0.0.1:9/';window.__app=[];addEventListener('paapp',function(e){__app.push(e.detail)})", injectionTime: .atDocumentStart, forMainFrameOnly: true)) }
        #endif
        web = WKWebView(frame: view.bounds, configuration: c)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.allowsLinkPreview = false
        web.navigationDelegate = self
        web.uiDelegate = self
        #if DEBUG
        web.isInspectable = true
        #endif
        view.addSubview(web)
        almacen.arranca()
        carga()
    }

    private func carga() {
        var u = URLComponents(url: Archivos.inicio, resolvingAgainstBaseURL: false)!
        u.queryItems = sala
        sala = nil
        web.load(URLRequest(url: u.url!))
    }

    // ---------- Salas ----------
    /// El código de la sala y, si se sabe, dónde está su pantalla en la red de casa: cocoparty://sala/C2D3F, cocoparty://casa/192.168.1.34:8765/C2D3F
    /// o la dirección del QR (…?sala=C2D3F&r=c0a80122). Cualquier otra cosa no vale.
    static func codigo(_ u: URL) -> [URLQueryItem]? {
        let mio = u.scheme == "cocoparty", q = mio ? nil : URLComponents(url: u, resolvingAgainstBaseURL: false)?.queryItems, casa = mio && u.host == "casa" && u.pathComponents.count == 3
        let c = mio ? (u.host == "sala" || casa ? u.lastPathComponent : nil) : q?.first { $0.name == "sala" }?.value
        guard let c, Red.vale(c, "[A-Z0-9]{5}") else { return nil }
        var r = casa ? u.pathComponents[1] : q?.first { $0.name == "r" }?.value ?? ""
        if casa ? Red.deCasa(r) == nil : !Red.vale(r, "[0-9a-f]{8,9}") { r = "" }
        return [URLQueryItem(name: "sala", value: c)] + (r.isEmpty ? [] : [URLQueryItem(name: "r", value: r)])
    }
    func abre(sala s: [URLQueryItem]) { sala = s; if web != nil { carga() } }

    // ---------- Lo que le dice al juego y lo que el juego le pide ----------
    func di(_ q: String, _ d: [String: Any]) {
        var d = d
        d["q"] = q
        web?.callAsyncJavaScript("dispatchEvent(new CustomEvent('paapp',{detail:d}))", arguments: ["d": d], in: nil, in: .page)
    }

    /// Lo que llega de la red de casa (Red.swift)
    private func cuenta() { let t = red.recoge(); if !t.isEmpty { web?.evaluateJavaScript("window.paRed&&paRed(\(t))") } }

    /// Lo que tiene respuesta va por prompt(), que es lo único que el juego puede esperar en el momento; lo demás, por mensajes.
    static let puente = """
    (function(){
    var pide=function(){return JSON.parse(prompt('cocoparty',JSON.stringify([].slice.call(arguments)))||'null')},manda=function(){webkit.messageHandlers.coco.postMessage([].slice.call(arguments))};
    window.PAApp={version:function(){return 100},empieza:function(v){pide('empieza',v)},copia:function(v,p){return pide('copia',v,p)},pon:function(v,p,b){return pide('pon',v,p,b)},activa:function(v){return pide('activa',v)},red:function(q,a){return pide('red',q,a)},listo:function(){manda('listo')},recarga:function(){manda('recarga')}};
    window.PATienda={tienda:function(q){manda('tienda',q)},prepara:function(){manda('prepara')},anuncio:function(){manda('anuncio')},hayAnuncio:function(){return pide('hayAnuncio')},cambiaPermiso:function(){return pide('cambiaPermiso')},permiso:function(){manda('permiso')},apple:function(){manda('apple')}};
    navigator.vibrate=function(p){manda('vibra',[].concat(p).map(Number));return true};
    })();
    """

    private func nuestro(_ f: WKFrameInfo) -> Bool { f.isMainFrame && f.request.url?.scheme == "cocojuego" && f.securityOrigin.host == "localhost" }

    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt p: String, defaultText: String?, initiatedByFrame f: WKFrameInfo, completionHandler ok: @escaping (String?) -> Void) {
        guard p == "cocoparty", nuestro(f), let t = defaultText?.data(using: .utf8), let a = try? JSONSerialization.jsonObject(with: t) as? [Any], let q = a.first as? String else { return ok(nil) }
        if q == "red" { return ok((try? JSONSerialization.data(withJSONObject: [a.count > 2 ? red.pide(a[1] as? String ?? "", a[2] as? String ?? "") : ""])).map { String(String(decoding: $0, as: UTF8.self).dropFirst().dropLast()) }) }
        let v = a.count > 1 ? a[1] as? Int ?? 0 : 0, r = a.count > 2 ? a[2] as? String ?? "" : ""
        var si = false
        switch q {
        case "empieza": almacen.empieza(v)
        case "copia": si = almacen.copia(v, r)
        case "pon": si = a.count > 3 ? (a[3] as? String).flatMap { Data(base64Encoded: $0) }.map { almacen.pon(v, r, $0) } ?? false : false
        case "activa": si = almacen.activa(v); red.olvida()
        case "cambiaPermiso": si = anuncios.cambiaPermiso
        case "hayAnuncio": si = anuncios.hay
        default: break
        }
        ok(si ? "true" : "false")
    }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard nuestro(m.frameInfo), let a = m.body as? [Any], let q = a.first as? String else { return }
        switch q {
        case "listo": arrancado = true; almacen.listo()
        case "recarga": monta()
        case "tienda": if let x = a.last as? String { tienda.haz(x) }
        case "prepara": anuncios.prepara()
        case "anuncio": anuncios.ensena()
        case "permiso": anuncios.permiso()
        case "apple": apple.entra()
        case "vibra": vibra(a.last as? [Double] ?? [])
        default: break
        }
    }

    /// El iPhone no vibra «tantos milisegundos»: cada tiempo del juego es un toque más o menos fuerte.
    private func vibra(_ p: [Double]) {
        var t = 0.0
        for (i, ms) in p.prefix(12).enumerated() {
            if i % 2 == 0, ms > 0 {
                let g = ms < 16 ? toque.0 : ms < 45 ? toque.1 : toque.2
                if t == 0 { g.impactOccurred() } else { DispatchQueue.main.asyncAfter(deadline: .now() + t / 1000) { g.impactOccurred() } }
            }
            t += ms
        }
    }

    // ---------- Lo que se abre fuera del juego ----------
    func webView(_ w: WKWebView, decidePolicyFor n: WKNavigationAction, decisionHandler ok: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let u = n.request.url else { return ok(.cancel) }
        if u.scheme == "cocojuego" && u.host == "localhost" { return ok(.allow) }
        ok(.cancel)
        fuera(u)
    }
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for n: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = n.request.url { fuera(u) }
        return nil
    }
    private func fuera(_ u: URL) {
        guard u.scheme == "https" || u.scheme == "mailto" else { return }
        guard u.host == "accounts.google.com" else { UIApplication.shared.open(u); return }
        // Google se abre en la ventana segura de Apple para entrar; al terminar, su respuesta llega solo a esta app
        let st = URLComponents(url: u, resolvingAgainstBaseURL: false)?.percentEncodedQueryItems?.first { $0.name == "state" }?.value ?? ""
        let s = ASWebAuthenticationSession(url: u, callbackURLScheme: "cocoparty") { [weak self] v, _ in
            let q = v?.host == "google" ? v?.query(percentEncoded: true) : nil
            self?.google = nil
            self?.web?.callAsyncJavaScript("window.paGoogle&&paGoogle(q)", arguments: ["q": q ?? "state=\(st)&error=access_denied"], in: nil, in: .page)
        }
        s.presentationContextProvider = self
        google = s
        s.start()
    }
    func presentationAnchor(for s: ASWebAuthenticationSession) -> ASPresentationAnchor { view.window ?? ASPresentationAnchor() }

    // ---------- Permisos y tropiezos ----------
    func webView(_ w: WKWebView, requestMediaCapturePermissionFor o: WKSecurityOrigin, initiatedByFrame f: WKFrameInfo, type t: WKMediaCaptureType, decisionHandler ok: @escaping (WKPermissionDecision) -> Void) { ok(nuestro(f) && t == .camera ? .grant : .deny) }
    func webView(_ w: WKWebView, requestDeviceOrientationAndMotionPermissionFor o: WKSecurityOrigin, initiatedByFrame f: WKFrameInfo, decisionHandler ok: @escaping (WKPermissionDecision) -> Void) { ok(nuestro(f) ? .grant : .deny) }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { monta() }   // el iPhone ha cerrado el juego por falta de memoria
}

/// Para que el juego no se quede sujetando la pantalla cuando se vuelve a montar.
private final class Debil: NSObject, WKScriptMessageHandler {
    weak var d: WKScriptMessageHandler?
    init(_ d: WKScriptMessageHandler) { self.d = d }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { d?.userContentController(c, didReceive: m) }
}
