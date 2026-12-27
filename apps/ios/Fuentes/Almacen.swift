import Foundation

/// Guarda las versiones del juego. La app trae una dentro (carpeta juego) y las que se descargan van a Application Support/juego/N.
/// Una versión recién activada está a prueba: si el juego no llega a arrancar dos veces seguidas, se vuelve a la anterior. (Igual que Almacen.java.)
final class Almacen {
    private let dentro: URL, base: URL, pf: UserDefaults
    private(set) var actual: Int   // 0 = la que viene en la app
    private static let ruta = try! NSRegularExpression(pattern: "^[A-Za-z0-9_][A-Za-z0-9_-]*(\\.[A-Za-z0-9_-]+)*(/[A-Za-z0-9_][A-Za-z0-9_-]*(\\.[A-Za-z0-9_-]+)*)*\\z")

    init(dentro: URL = Bundle.main.bundleURL.appendingPathComponent("juego"),
         base: URL = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("juego"),
         pf: UserDefaults = .standard) {
        self.dentro = dentro
        self.pf = pf
        try? FileManager.default.createDirectory(at: base, withIntermediateDirectories: true)
        var b = base, r = URLResourceValues()
        r.isExcludedFromBackup = true   // se puede volver a descargar
        try? b.setResourceValues(r)
        self.base = b
        actual = pf.integer(forKey: "actual")
    }

    static func rutaBuena(_ p: String) -> Bool { p.utf16.count < 200 && ruta.firstMatch(in: p, range: NSRange(location: 0, length: p.utf16.count)) != nil }
    private func dir(_ v: Int) -> URL { base.appendingPathComponent(String(v)) }

    /// Elige con qué versión se arranca. Se llama antes de cada carga del juego.
    func arranca() {
        let d = Self.version(dentro) ?? 0
        var prueba = pf.integer(forKey: "prueba"), v = actual
        if v > 0 && (v <= d || !completa(v)) { v = 0 }                       // la app nueva ya trae una igual o mejor
        else if v > 0 && prueba >= 2 { let a = pf.integer(forKey: "antes"); v = a > d && a != v && completa(a) ? a : 0 }   // no arrancaba
        if v != actual { prueba = 0 }
        actual = v
        pf.set(v, forKey: "actual")
        pf.set(v > 0 ? prueba + 1 : 0, forKey: "prueba")
    }

    /// El juego ha arrancado bien: la versión es buena y las demás sobran.
    func listo() {
        pf.set(0, forKey: "prueba")
        pf.set(actual, forKey: "antes")
        for f in (try? FileManager.default.contentsOfDirectory(at: base, includingPropertiesForKeys: nil)) ?? [] where f.lastPathComponent != String(actual) { try? FileManager.default.removeItem(at: f) }
    }

    func empieza(_ v: Int) {
        guard v > 0, v != actual else { return }
        try? FileManager.default.removeItem(at: dir(v))
        try? FileManager.default.createDirectory(at: dir(v), withIntermediateDirectories: true)
    }

    func copia(_ v: Int, _ p: String) -> Bool { abre(p).map { pon(v, p, $0) } ?? false }

    func pon(_ v: Int, _ p: String, _ datos: Data) -> Bool {
        guard Self.rutaBuena(p), v > 0, v != actual else { return false }
        let f = dir(v).appendingPathComponent(p)
        do {
            try FileManager.default.createDirectory(at: f.deletingLastPathComponent(), withIntermediateDirectories: true)
            try datos.write(to: f, options: .atomic)
            return true
        } catch { return false }
    }

    func activa(_ v: Int) -> Bool {
        guard v > 0, v != actual, completa(v) else { return false }
        pf.set(actual, forKey: "antes")
        pf.set(v, forKey: "actual")
        pf.set(0, forKey: "prueba")
        actual = v
        return true
    }

    /// Un archivo del juego, de la versión activa; nil si no existe.
    func abre(_ p: String) -> Data? { Self.rutaBuena(p) ? try? Data(contentsOf: (actual > 0 ? dir(actual) : dentro).appendingPathComponent(p)) : nil }

    private static func json(_ d: URL) -> [String: Any]? { (try? Data(contentsOf: d.appendingPathComponent("version.json"))).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } }
    private static func version(_ d: URL) -> Int? { json(d)?["v"] as? Int }
    private func completa(_ v: Int) -> Bool {
        guard let j = Self.json(dir(v)), j["v"] as? Int == v, let a = j["archivos"] as? [String: Any], a["index.html"] != nil else { return false }
        return a.keys.allSatisfy { FileManager.default.fileExists(atPath: dir(v).appendingPathComponent($0).path) }
    }
}
