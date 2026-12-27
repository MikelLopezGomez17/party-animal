import StoreKit
import StoreKitTest
import WebKit
import XCTest
@testable import CoCoParty

/// El juego de verdad dentro de la app: que arranque, que tenga todo lo que necesita y que hable con las compras.
@MainActor final class JuegoPruebas: XCTestCase {
    private var p: Pantalla { (UIApplication.shared.connectedScenes.first as! UIWindowScene).windows.first!.rootViewController as! Pantalla }

    private func espera(_ s: Double, _ q: String, _ si: () async -> Bool) async {
        let fin = Date().addingTimeInterval(s)
        while Date() < fin { if await si() { return }; try? await Task.sleep(nanoseconds: 300_000_000) }
        XCTFail("No llega: " + q)
    }
    private func js(_ t: String) async -> Any? { try? await p.web.callAsyncJavaScript(t, arguments: [:], in: nil, contentWorld: .page) }
    private func foto(_ n: String) async {
        try? await Task.sleep(nanoseconds: 900_000_000)
        let d = "/tmp/coco-fotos"; try? FileManager.default.createDirectory(atPath: d, withIntermediateDirectories: true)
        if let i = try? await p.web.takeSnapshot(configuration: nil), let x = i.jpegData(compressionQuality: 0.6) { try? x.write(to: URL(fileURLWithPath: "\(d)/\(UIDevice.current.userInterfaceIdiom == .pad ? "ipad" : "iphone")-\(n).jpg")) }
    }
    private func arranca() async { await espera(90, "el juego") { p.arrancado }; await espera(20, "el menú") { await js("return !!document.querySelector('#home.on')") as? Bool == true } }

    func test1ElJuegoArranca() async {
        await arranca()
        let d = await js("""
        const k='prueba'+Date.now();localStorage.setItem(k,'1');const ls=localStorage.getItem(k);localStorage.removeItem(k);
        const db=await new Promise((r)=>{const q=indexedDB.open('prueba');q.onsuccess=()=>r(true);q.onerror=()=>r(false)});
        const h=(await crypto.subtle.digest('SHA-256',new Uint8Array(3))).byteLength;
        return {origen:location.origin,seguro:isSecureContext,ls,db,h,camara:!!navigator.mediaDevices?.getUserMedia,gl:!!document.createElement('canvas').getContext('webgl2'),fuente:document.fonts.check('20px "Lilita One"'),version:document.querySelector('#pver').textContent,app:PAApp.version(),vibra:navigator.vibrate([10,20,30]),permiso:PATienda.cambiaPermiso(),movimiento:typeof DeviceMotionEvent.requestPermission,lengua:CCi.lang}
        """) as? [String: Any] ?? [:]
        print("DATOS", d)
        XCTAssertEqual(d["origen"] as? String, "cocojuego://localhost")
        for c in ["seguro", "db", "camara", "gl", "fuente", "vibra"] { XCTAssertEqual(d[c] as? Bool, true, c) }
        XCTAssertEqual(d["ls"] as? String, "1"); XCTAssertEqual(d["h"] as? Int, 32); XCTAssertEqual(d["app"] as? Int, 100)
        await foto("1inicio")
    }

    func test2GuardaUnaVersion() async {
        await arranca()
        let r = await js("PAApp.empieza(9999);const a=PAApp.pon(9999,'index.html',btoa('hola')),b=PAApp.copia(9999,'main.js'),c=PAApp.pon(9999,'../fuera.js',btoa('x')),d=PAApp.activa(9999);return [a,b,c,d]") as? [Bool]
        XCTAssertEqual(r, [true, true, false, false])   // a medias no se activa
    }

    func test3ComprarElPack() async throws {
        let t = try SKTestSession(configurationFileNamed: "Tienda")
        t.resetToDefaultState(); t.clearTransactions(); t.disableDialogs = true
        // Los simuladores de iOS 26.3 a 26.5 no cargan la tienda de prueba (fallo de Apple): ahí no se puede probar
        let hay = try await Product.products(for: ["juego_completo"])
        if hay.isEmpty, #available(iOS 26.3, *) { throw XCTSkip("Este simulador no deja probar compras") }
        await arranca()
        _ = await js("document.querySelector('#bHomeSet').click();document.querySelector('#bPack').click()")
        await espera(20, "el precio") { await js("return __app.some((x)=>x.q==='precio'&&/2[.,]99/.test(x.precio))") as? Bool == true }
        await foto("2pack")
        _ = await js("document.querySelector('[data-pk=compra]').click()")
        await espera(30, "el recibo") { await js("return __app.some((x)=>x.q==='recibo'&&x.nuevo&&x.tienda==='apple'&&x.recibo.split('.').length===3)") as? Bool == true }
        _ = await js("__app.length=0;PATienda.tienda('mira')")
        await espera(20, "la compra guardada") { await js("return __app.some((x)=>x.q==='recibo'&&!x.nuevo)") as? Bool == true }
        await foto("3comprado")
        _ = await js("document.querySelector('[data-pk=x]').click();document.querySelector('#optX').click()")
    }

    func test4UnMinijuegoEn3D() async {
        await arranca()
        _ = await js("document.querySelector('#bPlay').click()")
        await foto("4jugar")
        _ = await js("document.querySelector('#bTrain').click()")
        await foto("5entrenar")
    }
}
