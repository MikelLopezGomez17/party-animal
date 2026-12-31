import WebKit
import XCTest
@testable import CoCoParty

/// La sala sin internet: lo que da a los navegadores, quién entra y quién no, y que los mensajes llegan en los dos sentidos. (Igual que RedTest.java.)
final class RedPruebas: XCTestCase {
    /// Lo que cada Red le cuenta a su juego
    private final class Oido {
        private var l: [[String]] = [], c = NSCondition()
        func mete(_ t: String) { c.lock(); l += (try? JSONSerialization.jsonObject(with: Data(t.utf8)) as? [[String]]) ?? []; c.broadcast(); c.unlock() }
        func saca() -> [String] { c.lock(); defer { c.unlock() }; let fin = Date().addingTimeInterval(5); while l.isEmpty { if !c.wait(until: fin) { return [] } }; return l.removeFirst() }
    }
    private var juego = ["version.json": "{\"v\": 54}", "index.html": "<html><head><meta content=\"connect-src 'self' blob:\"></head></html>", "main.js": String(repeating: "// ñandú\n", count: 200)]
    /// (El aviso necesita la Red que todavía se está creando: se la guarda aquí en cuanto existe.)
    private final class Caja { weak var red: Red? }
    private func nueva() -> (Red, Oido) { let o = Oido(), k = Caja(), r = Red({ [weak self] in self?.juego[$0].map { Data($0.utf8) } }, { if let t = k.red?.recoge(), !t.isEmpty { o.mete(t) } }); k.red = r; return (r, o) }
    private func pide(_ p: Int, _ ruta: String, _ cab: String = "") -> String {
        var e: InputStream?, s: OutputStream?
        Stream.getStreamsToHost(withName: "127.0.0.1", port: p, inputStream: &e, outputStream: &s)
        guard let e, let s else { return "" }
        e.open(); s.open(); defer { e.close(); s.close() }
        let q = Array("GET \(ruta) HTTP/1.1\r\nHost: 127.0.0.1:\(p)\r\n\(cab)Connection: close\r\n\r\n".utf8); s.write(q, maxLength: q.count)
        var d = Data(), b = [UInt8](repeating: 0, count: 8192)
        while true { let n = e.read(&b, maxLength: b.count); if n <= 0 { break }; d.append(contentsOf: b[0..<n]) }
        return String(decoding: d, as: UTF8.self)
    }
    private func puerto(_ e: String) -> Int { ((try? JSONSerialization.jsonObject(with: Data(e.utf8)) as? [String: Any])?["p"] as? Int) ?? 0 }

    func test1DaElJuegoYNadaMas() {
        let (a, _) = nueva(), p = puerto(a.pide("abre", "7\nC2D3F")); defer { a.apaga() }
        XCTAssertGreaterThanOrEqual(p, 8765)
        let i = pide(p, "/C2D3F"); XCTAssertTrue(i.hasPrefix("HTTP/1.1 200 OK") && i.contains("<head>\n<meta name=\"pa-red\" content=\"C2D3F\">") && i.contains("connect-src 'self' ws://127.0.0.1:\(p) blob:"), i)
        let m = pide(p, "/main.js"); XCTAssertTrue(m.hasSuffix(juego["main.js"]!), m)
        let marca = m.components(separatedBy: "ETag: ").last!.components(separatedBy: "\r\n").first!
        XCTAssertTrue(pide(p, "/main.js", "If-None-Match: \(marca)\r\n").hasPrefix("HTTP/1.1 304"))
        XCTAssertTrue(pide(p, "/main.js", "Accept-Encoding: gzip\r\n").contains("Content-Encoding: gzip"))
        for r in ["/../secreto", "/a/../../secreto", "///secreto", "/.secreto", "/%2e%2e/secreto", "/no-hay.js"] { XCTAssertTrue(pide(p, r).hasPrefix("HTTP/1.1 404"), r) }
        _ = a.pide("nota", "[1]")
        XCTAssertTrue(pide(p, "/nota?c=C2D3G").hasPrefix("HTTP/1.1 404")); XCTAssertTrue(pide(p, "/nota?c=C2D3F").hasSuffix("[1]")); XCTAssertTrue(pide(p, "/hola?c=C2D3F").hasSuffix("{\"coco\":54}"))
        XCTAssertEqual(a.pide("abre", "8\nABCDE"), "null")
    }
    func test2HablanEntreEllas() {
        let (a, oa) = nueva(), (b, ob) = nueva(), p = puerto(a.pide("abre", "7\nC2D3F")); defer { a.apaga(); b.apaga() }
        _ = b.pide("une", "3\n127.0.0.1:\(p)/C2D3F/CCCCCCCCCC3"); XCTAssertEqual(ob.saca(), ["c", "3", "+54"])
        _ = b.pide("yo", "3\nhola \"ñ\""); XCTAssertEqual(oa.saca(), ["m", "7", "CCCCCCCCCC3\nhola \"ñ\""])
        _ = b.pide("yo", "3\n!12"); XCTAssertEqual(ob.saca(), ["c", "3", "!12"])
        _ = a.pide("di", "6\n*\nde otra sala"); _ = a.pide("di", "7\nCCCCCCCCCC3\nqué tal"); XCTAssertEqual(ob.saca(), ["c", "3", "qué tal"])
        let largo = String(repeating: "é", count: 100_000)
        _ = a.pide("di", "7\n*\n" + largo); XCTAssertEqual(ob.saca(), ["c", "3", largo]); _ = b.pide("yo", "3\n" + largo); XCTAssertEqual(oa.saca(), ["m", "7", "CCCCCCCCCC3\n" + largo])
        _ = b.pide("deja", "3"); XCTAssertEqual(oa.saca(), ["-", "7", "CCCCCCCCCC3"])
        _ = b.pide("une", "4\n127.0.0.1:\(p)/C2D3G/CCCCCCCCCC3"); XCTAssertEqual(ob.saca(), ["x", "4", "4404"])
        _ = b.pide("une", "5\n127.0.0.1:\(p)/C2D3F/CCCCCCCCCC3"); XCTAssertEqual(ob.saca(), ["c", "5", "+54"]); _ = a.pide("cierra", "7"); XCTAssertEqual(ob.saca(), ["x", "5", "1001"])
        for d in ["192.168.1.34:8765", "10.0.0.2:8766", "172.16.4.4:8765"] { XCTAssertNotNil(Red.deCasa(d), d) }
        for d in ["8.8.8.8:8765", "172.32.0.1:8765", "192.168.1.300:8765", "192.168.1.3:80", "casa.es:8765", ""] { XCTAssertNil(Red.deCasa(d), d) }
        XCTAssertEqual(Pantalla.codigo(URL(string: "cocoparty://casa/192.168.1.34:8765/C2D3F")!)?.map(\.value), ["C2D3F", "192.168.1.34:8765"]); XCTAssertEqual(Pantalla.codigo(URL(string: "https://x.es/index.html?sala=C2D3F&r=c0a80122")!)?.map(\.value), ["C2D3F", "c0a80122"])
        XCTAssertEqual(Pantalla.codigo(URL(string: "cocoparty://casa/8.8.8.8:8765/C2D3F")!)?.count, 1); XCTAssertNil(Pantalla.codigo(URL(string: "cocoparty://casa/C2D3F/x/y")!))
    }
    /// El juego de verdad abre la sala sin internet y un móvil entra en ella
    @MainActor func test3ElJuegoAlojaSinInternet() async {
        let p = (UIApplication.shared.connectedScenes.first as! UIWindowScene).windows.first!.rootViewController as! Pantalla
        func js(_ t: String) async -> Any? { try? await p.web.callAsyncJavaScript(t, arguments: [:], in: nil, contentWorld: .page) }
        func espera(_ q: String, _ s: Double = 60, _ si: () async -> Bool) async { let fin = Date().addingTimeInterval(s); while Date() < fin { if await si() { return }; try? await Task.sleep(nanoseconds: 300_000_000) }; XCTFail("No llega: " + q) }
        await espera("el juego", 90) { p.arrancado }
        _ = await js("if (!document.querySelector('#home.on')) location.reload()")   // la prueba de antes lo deja en otra pantalla
        await espera("el menú") { await js("return !!document.querySelector('#home.on')") as? Bool == true }
        _ = await js("const c=(q)=>document.querySelector(q).click();const w=(n)=>new Promise((r)=>setTimeout(r,n));c('#bPlay');await w(400);c('#mjCrea');await w(400);c('#mcTab')")
        await espera("la sala sin internet") { ((await js("return document.getElementById('lobqr').dataset.c||''")) as? String ?? "").hasPrefix("http://") }
        let qr = await js("return document.getElementById('lobqr').dataset.c") as? String ?? "", c = qr.components(separatedBy: "/")
        print("QR", qr); guard c.count == 4 else { return XCTFail(qr) }
        let (b, ob) = nueva(); _ = b.pide("une", "3\n\(c[2])/\(c[3])/DDDDDDDDDD4")
        let v = await Task.detached { ob.saca() }.value; XCTAssertEqual(v.first, "c"); XCTAssertTrue(v.last?.hasPrefix("+") == true, "\(v)")
        _ = b.pide("yo", "3\n{\"t\":\"q\",\"i\":\"DDDDDDDDDD4\",\"r\":\"c\"}")
        var f: [String] = [], esta = false
        for _ in 0..<12 where !esta { f = await Task.detached { ob.saca() }.value; esta = f.last?.contains("\"code\":\"\(c[3])\"") == true }   // (antes puede llegar algún latido de la sala)
        XCTAssertTrue(esta, "\(f)".prefix(400).description)
        b.apaga(); _ = await js("document.getElementById('bBack').click()")
    }
}
