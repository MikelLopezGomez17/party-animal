import WebKit

/// Sirve el juego desde el propio aparato: cocojuego://localhost/juego/…
final class Archivos: NSObject, WKURLSchemeHandler {
    static let inicio = URL(string: "cocojuego://localhost/juego/index.html")!
    private static let tipos = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "json": "application/json; charset=utf-8", "png": "image/png", "woff2": "font/woff2", "txt": "text/plain; charset=utf-8"]
    private let almacen: Almacen
    init(_ a: Almacen) { almacen = a }

    func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
        guard let u = t.request.url else { return }
        var p = u.path.hasPrefix("/juego/") ? String(u.path.dropFirst(7)) : ""
        if u.path == "/juego/" { p = "index.html" }
        let d = u.host == "localhost" ? almacen.abre(p) : nil
        let r = HTTPURLResponse(url: u, statusCode: d == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: [
            "Content-Type": Self.tipos[(p as NSString).pathExtension] ?? "application/octet-stream", "Content-Length": String(d?.count ?? 0), "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
        ])!
        t.didReceive(r)
        t.didReceive(d ?? Data())
        t.didFinish()
    }
    func webView(_ w: WKWebView, stop t: WKURLSchemeTask) { }   // se contesta de una vez: no hay nada que parar
}
