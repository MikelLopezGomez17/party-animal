import XCTest
@testable import CoCoParty

/// Las mismas pruebas que la app de Android: guardar versiones, estrenarlas y volver atrás si una no arranca.
final class AlmacenPruebas: XCTestCase {
    private var dentro: URL!, base: URL!, pf: UserDefaults!
    override func setUpWithError() throws {
        let t = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        dentro = t.appendingPathComponent("dentro"); base = t.appendingPathComponent("base")
        try FileManager.default.createDirectory(at: dentro, withIntermediateDirectories: true)
        try json(10).write(to: dentro.appendingPathComponent("version.json"))
        try Data("dentro".utf8).write(to: dentro.appendingPathComponent("index.html"))
        try Data("z".utf8).write(to: dentro.appendingPathComponent("z.js"))
        pf = UserDefaults(suiteName: UUID().uuidString)
    }
    private func json(_ v: Int) -> Data { try! JSONSerialization.data(withJSONObject: ["v": v, "archivos": ["index.html": "a", "vendor/z.js": "b"]]) }
    private func nuevo() -> Almacen { let a = Almacen(dentro: dentro, base: base, pf: pf); a.arranca(); return a }
    private func lee(_ a: Almacen, _ p: String = "index.html") -> String? { a.abre(p).map { String(decoding: $0, as: UTF8.self) } }
    private func baja(_ a: Almacen, _ v: Int, entera: Bool = true) {
        a.empieza(v)
        XCTAssertTrue(a.pon(v, "index.html", Data("juego \(v)".utf8)))
        if entera { XCTAssertTrue(a.pon(v, "vendor/z.js", Data("z".utf8))) }
        XCTAssertTrue(a.pon(v, "version.json", json(v)))
    }

    func testActualizaYSeQueda() {
        let a = nuevo(); XCTAssertEqual(lee(a), "dentro"); baja(a, 11); XCTAssertTrue(a.activa(11))
        var n = nuevo(); XCTAssertEqual(lee(n), "juego 11"); n.listo()
        for _ in 0..<5 { n = nuevo(); XCTAssertEqual(n.actual, 11); n.listo() }
    }
    func testAMediasNoSeActiva() { let a = nuevo(); baja(a, 11, entera: false); XCTAssertFalse(a.activa(11)); XCTAssertEqual(nuevo().actual, 0) }
    func testSiNoArrancaVuelve() {
        let a = nuevo(); baja(a, 11); XCTAssertTrue(a.activa(11)); nuevo().listo()
        let b = nuevo(); baja(b, 12); XCTAssertTrue(b.activa(12))
        XCTAssertEqual(nuevo().actual, 12); XCTAssertEqual(nuevo().actual, 12)   // dos intentos sin llegar a arrancar
        XCTAssertEqual(nuevo().actual, 11)
    }
    func testLaAppNuevaManda() throws {
        let a = nuevo(); baja(a, 11); XCTAssertTrue(a.activa(11))
        try json(12).write(to: dentro.appendingPathComponent("version.json"))
        XCTAssertEqual(nuevo().actual, 0)
    }
    func testRutas() {
        for p in ["index.html", "vendor/three.module.min.js", "img/mini/ya.png", "fuentes/LICENCIA-nunito.txt"] { XCTAssertTrue(Almacen.rutaBuena(p), p) }
        for p in ["", "../x", "a/../b", "/etc/passwd", ".oculto", "a//b", "a/", "a b", "a\n", "%2e%2e/x"] { XCTAssertFalse(Almacen.rutaBuena(p), p) }
    }
    func testCopia() { let a = nuevo(); a.empieza(11); XCTAssertTrue(a.copia(11, "z.js")); XCTAssertFalse(a.copia(11, "no.js")); XCTAssertFalse(a.pon(0, "index.html", Data())) }
    func testSalas() {
        for u in ["cocoparty://sala/C2D3F", "https://cocopartygame.com/index.html?sala=C2D3F"] { XCTAssertEqual(Pantalla.codigo(URL(string: u)!), [URLQueryItem(name: "sala", value: "C2D3F")]) }
        for u in ["cocoparty://google?state=C2D3F", "cocoparty://sala/c2d3f", "https://cocopartygame.com/", "cocoparty://sala/C2D3FF"] { XCTAssertNil(Pantalla.codigo(URL(string: u)!), u) }
    }
}
