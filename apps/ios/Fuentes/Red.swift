import CryptoKit
import Foundation

/// Jugar sin internet. La pantalla que aloja hace de servidor en su propia wifi: les da el juego a los móviles que entran con el QR
/// (http://192.168.1.34:8765/C2D3F) y pasa los mensajes entre ellos y el juego de esta pantalla. Nada de esto sale de esa red.
/// Hace lo mismo que Red.java (android/), que es donde está explicado, y habla igual con el juego (docs/red.js).
final class Red {
    static let puerto = 8765, moviles = 12
    private static let noHay = 4404, muchos = 4429, llena = 4409
    private static let sala5 = "(?=.*\\d)(?=.*[A-Z])[2-9A-Z]{5}", quien = "[A-Za-z0-9]{8,64}"
    struct Fin: Error {}

    private let archivos: (String) -> Data?, aviso: () -> Void
    private let cerrojo = NSRecursiveLock()   // de todo lo de abajo
    private var puerta: Int32 = -1, puertoPuesto = 0, abiertas = 0
    private var sala = "", manda = "", nota = "[]", laVersion = ""
    private var dentro: [String: Cable] = [:], fuera: [String: Cable] = [:], dejadas: Set<String> = []
    private var hechos: [String: Hecho] = [:], guardado = 0
    private var fallos: [String: (n: Int, desde: Date, ultimo: String)] = [:]
    private var porContar: [[String]] = [], pesa = 0, busqueda = 0

    init(_ a: @escaping (String) -> Data?, _ v: @escaping () -> Void) { archivos = a; aviso = v }

    @discardableResult private func con<T>(_ f: () -> T) -> T { cerrojo.lock(); defer { cerrojo.unlock() }; return f() }
    fileprivate static func hilo(_ f: @escaping () -> Void) { Thread.detachNewThread(f) }
    static func vale(_ t: String, _ p: String) -> Bool { t.range(of: "\\A(?:\(p))\\z", options: .regularExpression) != nil }

    // ---------- Con el juego de este aparato (window.PAApp.red y window.paRed) ----------
    func pide(_ q: String, _ a: String) -> String {
        let l = Self.parte(a), n = l.0, x = l.1
        switch q {
        case "abre":
            guard Self.vale(x, Self.sala5) else { return "null" }
            return con {
                guard enciende() else { return "null" }
                if x != sala { echa() }
                sala = x
                manda = n
                // Quien siguiera conectado (al recargarse el juego de la pantalla) vuelve a presentarse
                for c in dentro.values { c.manda("-"); c.manda("+" + version()) }
                return estado()
            }
        case "ips": return con { estado() }
        case "cierra": con { if n == manda { sala = ""; manda = ""; echa() } }
        case "di":
            let y = Self.parte(x)
            con {
                guard n == manda else { return }
                if y.0 == "*" { let m = Self.marco(1, Array(y.1.utf8)); for c in dentro.values { c.pon(m) } } else { dentro[y.0]?.manda(y.1) }
            }
        case "nota": if a.utf8.count < 60000 { con { nota = a } }
        case "une": Self.hilo { [weak self] in self?.une(n, x) }
        case "yo": con { fuera[n] }?.manda(x)
        case "deja": con { dejadas.insert(n); return fuera.removeValue(forKey: n) }?.corta(1000)
        case "busca": busca(n, x)
        default: return "null"
        }
        return ""
    }
    private static func parte(_ t: String) -> (String, String) {
        guard let i = t.utf8.firstIndex(of: 10) else { return (t, "") }
        return (String(t[..<i]), String(t[t.utf8.index(after: i)...]))
    }

    private func cuenta(_ k: String, _ n: String, _ t: String) {
        guard !n.isEmpty else { return }
        let primero: Bool = con {
            guard pesa < 8 << 20 else { return false }   // el juego no está escuchando
            porContar.append([k, n, t])
            pesa += t.utf8.count
            return porContar.count == 1
        }
        if primero { aviso() }
    }
    /// Todo lo que haya que contarle al juego, en una lista de JSON; vacío si no hay nada.
    func recoge() -> String {
        let l: [[String]] = con { defer { porContar = []; pesa = 0 }; return porContar }
        return l.isEmpty ? "" : (try? JSONSerialization.data(withJSONObject: l)).map { String(decoding: $0, as: UTF8.self) } ?? ""
    }

    private func estado() -> String { "{\"p\":\(puerta < 0 ? 0 : puertoPuesto),\"ip\":[\(Self.ips().map { "\"\($0)\"" }.joined(separator: ","))]}" }

    /// El juego guardado ha cambiado de versión: lo que estaba preparado para mandar ya no vale.
    func olvida() { con { hechos = [:]; guardado = 0; laVersion = "" } }

    func apaga() {
        con {
            sala = ""
            manda = ""
            busqueda += 1
            echa()
            for c in fuera.values { c.corta(1001) }
            fuera = [:]
            puerta = -1   // quien escucha lo ve y cierra
        }
    }
    private func echa() { for c in dentro.values { c.corta(1001) }; dentro = [:] }

    // ---------- La puerta ----------
    private func enciende() -> Bool {
        if puerta >= 0 { return true }
        for k in 0..<10 {   // si otra app usa ese número, se prueba con el siguiente
            let s = socket(AF_INET, SOCK_STREAM, 0)
            guard s >= 0 else { return false }
            var si: Int32 = 1, a = Self.lugar(INADDR_ANY, Self.puerto + k)
            setsockopt(s, SOL_SOCKET, SO_REUSEADDR, &si, socklen_t(4))
            let ok = withUnsafePointer(to: &a) { $0.withMemoryRebound(to: sockaddr.self, capacity: 1) { bind(s, $0, socklen_t(MemoryLayout<sockaddr_in>.size)) } } == 0 && listen(s, 50) == 0
            if !ok { close(s); continue }
            _ = fcntl(s, F_SETFL, O_NONBLOCK)
            puerta = s
            puertoPuesto = Self.puerto + k
            Self.hilo { [weak self] in Self.escucha(s) { self } }
            return true
        }
        return false
    }
    private static func lugar(_ ip: UInt32, _ p: Int) -> sockaddr_in {
        var a = sockaddr_in()
        a.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
        a.sin_family = sa_family_t(AF_INET)
        a.sin_port = in_port_t(p).bigEndian
        a.sin_addr.s_addr = ip.bigEndian
        return a
    }
    private static func escucha(_ p: Int32, _ yo: () -> Red?) {
        while true {
            var f = pollfd(fd: p, events: Int16(POLLIN), revents: 0)
            let k = poll(&f, 1, 500)
            guard let r = yo(), r.con({ r.puerta == p }) else { break }
            // El iPhone puede quitarle la puerta a una app que ha estado en segundo plano: se vuelve a abrir
            if f.revents & Int16(POLLNVAL | POLLERR | POLLHUP) != 0 { close(p); r.con { r.puerta = -1; if !r.sala.isEmpty { _ = r.enciende() } }; return }
            if k <= 0 { continue }
            var a = sockaddr_in(), n = socklen_t(MemoryLayout<sockaddr_in>.size)
            let s = withUnsafeMutablePointer(to: &a) { $0.withMemoryRebound(to: sockaddr.self, capacity: 1) { accept(p, $0, &n) } }
            if s < 0 { continue }
            _ = fcntl(s, F_SETFL, 0)
            let e = Enchufe(s, 20), ip = String(cString: inet_ntoa(a.sin_addr))
            guard r.con({ r.abiertas < 120 ? { r.abiertas += 1; return true }() : false }) else { e.cuelga(); continue }
            hilo { try? r.atiende(e, ip); e.cuelga(); r.con { r.abiertas -= 1 } }
        }
        close(p)
    }

    // ---------- Páginas ----------
    private struct Peticion {
        var modo = "", ruta = "", pregunta = "", cab: [String: String] = [:]
        var sala: String { pregunta.hasPrefix("c=") ? String(pregunta.dropFirst(2)) : "" }
        /// Lee una petición, o nil si no es una página (algunos navegadores prueban antes con https: se les cuelga enseguida).
        static func lee(_ e: Enchufe) throws -> Peticion? {
            let c = try e.uno()
            guard c >= 65, c <= 90 else { return nil }
            var t = [c], p = Peticion()
            for _ in 1..<12000 {
                let c = try e.uno()
                if c != 10 { if c != 13 { t.append(c) }; continue }
                let l = String(decoding: t, as: UTF8.self)
                t = []
                if p.modo.isEmpty {
                    let x = l.components(separatedBy: " ")
                    guard x.count == 3, x[1].hasPrefix("/") else { return nil }
                    p.modo = x[0]
                    let i = x[1].firstIndex(of: "?") ?? x[1].endIndex
                    p.ruta = String(x[1][..<i])
                    p.pregunta = String(x[1][i...].dropFirst())
                } else if l.isEmpty { return p } else if let i = l.firstIndex(of: ":") {
                    p.cab[l[..<i].trimmingCharacters(in: .whitespaces).lowercased()] = l[l.index(after: i)...].trimmingCharacters(in: .whitespaces)
                }
            }
            return nil
        }
    }
    private struct Hecho { var b: [UInt8], gz: Bool, tipo: String, marca: String }

    private func atiende(_ e: Enchufe, _ ip: String) throws {
        for _ in 0..<1000 {
            guard let p = try Peticion.lee(e) else { return }
            if p.cab["upgrade"]?.lowercased() == "websocket" { return try enchufa(p, e, ip) }
            let cabeza = p.modo == "HEAD"
            guard cabeza || p.modo == "GET" else { return try responde(e, 405, "text/plain", nil, false, [], false) }
            try pagina(p, e, ip, cabeza)
            if p.cab["connection"]?.lowercased() == "close" { return }
        }
    }
    private func pagina(_ p: Peticion, _ e: Enchufe, _ ip: String, _ cabeza: Bool) throws {
        let r = String(p.ruta.dropFirst())
        if r == "hola" || r == "nota" {
            let si = acierta(p.sala, ip)
            return try responde(e, si ? 200 : 404, "application/json; charset=utf-8", nil, false, Array((si ? r == "hola" ? "{\"coco\":\(con { version() })}" : con { nota } : "{}").utf8), cabeza)
        }
        let gz = p.cab["accept-encoding"]?.contains("gzip") == true
        var h: Hecho?
        if r.isEmpty || r == "index.html" || Self.vale(r, "[0-9A-Za-z]{5}") { h = portada(r.count == 5 ? r.uppercased() : "", p.cab["host"] ?? "", gz) }
        else if Self.vale(r, "[A-Za-z0-9_-][A-Za-z0-9_./-]{0,120}"), !r.contains(".."), !r.contains("//") { h = archivo(r, gz) }
        guard let h else { return try responde(e, 404, "text/plain", nil, false, [], cabeza) }
        if h.marca == p.cab["if-none-match"] { return try responde(e, 304, h.tipo, h.marca, false, [], true) }
        try responde(e, 200, h.tipo, h.marca, h.gz, h.b, cabeza)
    }
    /// La portada, con el código de la sala apuntado y permiso para hablar con esta pantalla (y solo con ella).
    private func portada(_ cod: String, _ anfitrion: String, _ gz: Bool) -> Hecho? {
        guard var t = archivos("index.html").map({ String(decoding: $0, as: UTF8.self) }) else { return nil }
        let a = Self.vale(anfitrion, "[A-Za-z0-9.:-]{1,60}") ? anfitrion : "127.0.0.1"
        for (x, y) in [("connect-src 'self'", "connect-src 'self' ws://\(a)"), ("<head>", "<head>\n<meta name=\"pa-red\" content=\"\(Self.vale(cod, Self.sala5) ? cod : "")\">")] { if let i = t.range(of: x) { t.replaceSubrange(i, with: y) } }
        return Self.haz(Array(t.utf8), "text/html; charset=utf-8", gz)
    }
    private func archivo(_ r: String, _ gz: Bool) -> Hecho? {
        let k = (gz ? "z:" : "n:") + r
        if let h = con({ hechos[k] }) { return h }
        guard let d = archivos(r) else { return nil }
        let t = Self.tipo(r), h = Self.haz(Array(d), t, gz && (t.hasPrefix("text/") || t.hasPrefix("application/json") || t.hasPrefix("image/svg")))
        con { if guardado < 24 << 20 { guardado += h.b.count; hechos[k] = h } }
        return h
    }
    private static func haz(_ b: [UInt8], _ tipo: String, _ gz: Bool) -> Hecho {
        let c = crc(b), z = gz ? comprime(b, c) : nil
        return Hecho(b: z ?? b, gz: z != nil, tipo: tipo, marca: "\"" + String(c, radix: 16) + "-" + String(b.count, radix: 16) + (z != nil ? "z" : "") + "\"")
    }
    private static let tabla: [UInt32] = (0..<256).map { (0..<8).reduce(UInt32($0)) { c, _ in c & 1 == 1 ? 0xEDB8_8320 ^ (c >> 1) : c >> 1 } }
    private static func crc(_ b: [UInt8]) -> UInt32 { ~b.reduce(~UInt32(0)) { tabla[Int(($0 ^ UInt32($1)) & 255)] ^ ($0 >> 8) } }
    /// Lo que Foundation llama «zlib» es el contenido a secas: aquí se le pone el envoltorio de gzip.
    private static func comprime(_ b: [UInt8], _ c: UInt32) -> [UInt8]? {
        guard !b.isEmpty, let d = try? (Data(b) as NSData).compressed(using: .zlib) else { return nil }
        let n = UInt32(truncatingIfNeeded: b.count), cola = [c, n].flatMap { v in (0..<4).map { UInt8(truncatingIfNeeded: v >> (8 * UInt32($0))) } }
        return [31, 139, 8, 0, 0, 0, 0, 0, 0, 3] + Array(d as Data) + cola
    }
    private static let tipos = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "txt": "text/plain; charset=utf-8", "json": "application/json; charset=utf-8", "svg": "image/svg+xml", "png": "image/png", "jpg": "image/jpeg", "webp": "image/webp", "woff2": "font/woff2", "mp3": "audio/mpeg"]
    private static func tipo(_ p: String) -> String { tipos[(p as NSString).pathExtension] ?? "application/octet-stream" }

    private func responde(_ e: Enchufe, _ n: Int, _ tipo: String, _ marca: String?, _ gz: Bool, _ b: [UInt8], _ cabeza: Bool) throws {
        let t = "HTTP/1.1 \(n) \([200: "OK", 304: "Not Modified", 405: "Method Not Allowed"][n] ?? "Not Found")\r\nContent-Type: \(tipo)" + (n == 304 ? "" : "\r\nContent-Length: \(b.count)") + (gz ? "\r\nContent-Encoding: gzip" : "")
            + (marca.map { "\r\nETag: \($0)" } ?? "") + "\r\nVary: Accept-Encoding\r\nCache-Control: no-cache\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\nConnection: keep-alive\r\n\r\n"
        try e.manda(Array(t.utf8) + (cabeza ? [] : b))
    }
    private func version() -> String {
        if laVersion.isEmpty { laVersion = archivos("version.json").flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }.flatMap { $0["v"] as? Int }.map(String.init) ?? "0" }
        return laVersion
    }

    // ---------- Mensajes ----------
    /// ¿Es el código de esta sala? Quien prueba muchos distintos tiene que esperar (repetir el mismo no cuenta: es que vuelve a mirar).
    private func acierta(_ c: String, _ ip: String) -> Bool {
        con {
            if !sala.isEmpty && sala == c { return true }
            if fallos.count > 500 { fallos = [:] }
            var f = fallos[ip] ?? (0, Date(), "")
            if Date().timeIntervalSince(f.desde) > 600 { f = (0, Date(), f.ultimo) }
            if f.ultimo != c { f.n += 1 }
            f.ultimo = c
            fallos[ip] = f
            return false
        }
    }
    private func enchufa(_ p: Peticion, _ e: Enchufe, _ ip: String) throws {
        let k = p.cab["sec-websocket-key"] ?? "", r = p.ruta.components(separatedBy: "/")   // "", ws, código, quién
        guard !k.isEmpty, k.count <= 60, r.count == 4, r[1] == "ws", Self.vale(r[3], Self.quien) else { return }
        let h = Data(Insecure.SHA1.hash(data: Data((k + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").utf8))).base64EncodedString()
        try e.manda(Array("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: \(h)\r\n\r\n".utf8))
        let c = Cable(e, ip)
        if con({ (fallos[ip]?.n ?? 0) > 40 }) { c.corta(Self.muchos) } else if !acierta(r[2], ip) { c.corta(Self.noHay) } else { unido(c, r[3]) }
        c.espera()
    }
    private func unido(_ c: Cable, _ yo: String) {
        let antes: Cable?? = con {
            let a = dentro[yo]
            // Es el mismo móvil, que vuelve tras un corte. Desde otro aparato no se le puede quitar el sitio a nadie
            if let a, a.ip != c.ip { return .none }
            if a == nil && dentro.count >= Self.moviles { return .none }
            dentro[yo] = c
            return .some(a)
        }
        guard let antes else { return c.corta(Self.llena) }
        antes?.corta(1000)
        c.manda("+" + con { version() })
        while let t = c.lee(256 << 10) { if t.hasPrefix("!") { c.manda(t) } else { cuenta("m", con { manda }, yo + "\n" + t) } }
        if con({ dentro[yo] === c ? { dentro[yo] = nil; return true }() : false }) { cuenta("-", con { manda }, yo) }
        c.corta(1000)
    }

    fileprivate static func marco(_ op: UInt8, _ d: [UInt8]) -> [UInt8] {
        let n = d.count
        let c: [UInt8] = n < 126 ? [128 | op, UInt8(n)] : n < 65536 ? [128 | op, 126, UInt8(n >> 8), UInt8(n & 255)] : [128 | op, 127] + (0..<8).map { UInt8(truncatingIfNeeded: n >> (56 - 8 * $0)) }
        return c + d
    }

    /// Un enchufe de la red. Se cierra solo cuando ya nadie lo usa; «cuelga» despierta a quien esté esperando.
    fileprivate final class Enchufe {
        let s: Int32
        private var b = [UInt8](repeating: 0, count: 16384), i = 0, n = 0
        init(_ s: Int32, _ segundos: Int) {
            self.s = s
            var si: Int32 = 1
            setsockopt(s, SOL_SOCKET, SO_NOSIGPIPE, &si, socklen_t(4))
            setsockopt(s, IPPROTO_TCP, TCP_NODELAY, &si, socklen_t(4))
            espera(segundos)
            var t = timeval(tv_sec: 15, tv_usec: 0)
            setsockopt(s, SOL_SOCKET, SO_SNDTIMEO, &t, socklen_t(MemoryLayout<timeval>.size))
        }
        deinit { close(s) }
        func espera(_ segundos: Int) { var t = timeval(tv_sec: segundos, tv_usec: 0); setsockopt(s, SOL_SOCKET, SO_RCVTIMEO, &t, socklen_t(MemoryLayout<timeval>.size)) }
        func cuelga() { shutdown(s, SHUT_RDWR) }
        private func llena() throws {
            repeat { n = recv(s, &b, b.count, 0) } while n < 0 && errno == EINTR
            i = 0
            if n <= 0 { n = 0; throw Fin() }
        }
        func uno() throws -> UInt8 {
            if i >= n { try llena() }
            i += 1
            return b[i - 1]
        }
        func lee(_ k: Int) throws -> [UInt8] {
            var r: [UInt8] = []
            r.reserveCapacity(k)
            while r.count < k {
                if i >= n { try llena() }
                let j = min(n, i + k - r.count)
                r += b[i..<j]
                i = j
            }
            return r
        }
        func manda(_ d: [UInt8]) throws {
            try d.withUnsafeBytes { p in
                var j = 0
                while j < d.count {
                    let k = send(s, p.baseAddress! + j, d.count - j, 0)
                    if k < 0 && errno == EINTR { continue }
                    if k <= 0 { throw Fin() }
                    j += k
                }
            }
        }
    }

    /// Una conexión de mensajes (WebSocket). Lo que se manda va en cola y lo escribe su propio hilo: un móvil lento no hace esperar a los demás.
    fileprivate final class Cable {
        let e: Enchufe, ip: String
        private(set) var por = 1006   // con qué número se ha despedido el otro lado
        private var cola: [[UInt8]] = [], lleva = 0, fin = false
        private let c = NSCondition(), acabado = DispatchSemaphore(value: 0)
        init(_ e: Enchufe, _ ip: String) { self.e = e; self.ip = ip; Red.hilo { self.escribe() } }

        func manda(_ t: String) { pon(Red.marco(1, Array(t.utf8))) }
        func pon(_ m: [UInt8]) {
            c.lock(); defer { c.unlock() }
            if fin { return }
            lleva += m.count
            if lleva > 3 << 20 { fin = true; e.cuelga() } else { cola.append(m) }   // si no da abasto, que vuelva a entrar y reciba todo de nuevo
            c.signal()
        }
        /// Se despide y cuelga.
        func corta(_ n: Int) {
            c.lock(); defer { c.unlock() }
            if fin { return }
            fin = true
            cola.append(Red.marco(8, [UInt8(n >> 8), UInt8(n & 255)]))
            c.signal()
        }
        private func escribe() {
            while true {
                c.lock()
                while cola.isEmpty && !fin { c.wait() }
                let j = Array(cola.joined()), ultimo = fin
                cola = []
                c.unlock()
                if j.isEmpty || (try? e.manda(j)) == nil { break }
                c.lock(); lleva -= j.count; c.unlock()
                if ultimo { usleep(120_000); break }
            }
            c.lock(); fin = true; c.unlock()
            e.cuelga()
            acabado.signal()
        }
        /// Deja salir la despedida antes de colgar.
        func espera() { _ = acabado.wait(timeout: .now() + 3) }

        /// El siguiente mensaje de texto, o nil si se ha despedido o manda algo que no toca.
        func lee(_ tope: Int) -> String? { (try? leeAlgo(tope)) ?? nil }
        private func leeAlgo(_ tope: Int) throws -> String? {
            var junta: [UInt8] = []
            while true {
                let a = try e.uno(), b = try e.uno(), op = a & 15
                var n = Int(b & 127)
                if n > 125 { n = try e.lee(n == 126 ? 2 : 8).reduce(0) { $0 > tope ? $0 : $0 << 8 | Int($1) } }
                if n > tope { return nil }
                let m = b & 128 != 0 ? try e.lee(4) : []   // los navegadores siempre lo tapan; nuestra app no
                var d = try e.lee(n)
                if !m.isEmpty { for i in d.indices { d[i] ^= m[i & 3] } }
                if op == 9 { pon(Red.marco(10, d)); continue }
                if op == 10 { continue }
                if op > 1 { if op == 8 && d.count > 1 { por = Int(d[0]) << 8 | Int(d[1]) }; return nil }
                junta += d
                if junta.count > tope { return nil }
                if a & 128 != 0 { return String(decoding: junta, as: UTF8.self) }
            }
        }
    }

    // ---------- Hacia otra pantalla ----------
    /// Solo direcciones de una red de casa, nunca de internet: "192.168.1.34:8765".
    static func deCasa(_ d: String) -> (UInt32, Int)? {
        let x = d.components(separatedBy: ":")
        guard vale(d, "(\\d{1,3}\\.){3}\\d{1,3}:\\d{2,5}"), let p = Int(x[1]), p > 1023, p < 65536 else { return nil }
        let b = x[0].components(separatedBy: ".").compactMap { UInt32($0) }
        guard b.count == 4, b.allSatisfy({ $0 < 256 }) else { return nil }
        guard b[0] == 10 || b[0] == 127 || (b[0] == 172 && b[1] >> 4 == 1) || (b[0] == 192 && b[1] == 168) || (b[0] == 169 && b[1] == 254) else { return nil }
        return (b[0] << 24 | b[1] << 16 | b[2] << 8 | b[3], p)
    }
    private static func conecta(_ ip: UInt32, _ p: Int, _ ms: Int32, _ segundos: Int) -> Enchufe? {
        let s = socket(AF_INET, SOCK_STREAM, 0)
        guard s >= 0 else { return nil }
        let e = Enchufe(s, segundos)
        var a = lugar(ip, p)
        _ = fcntl(s, F_SETFL, O_NONBLOCK)
        if withUnsafePointer(to: &a, { $0.withMemoryRebound(to: sockaddr.self, capacity: 1) { connect(s, $0, socklen_t(MemoryLayout<sockaddr_in>.size)) } }) != 0 {
            guard errno == EINPROGRESS else { return nil }
            var f = pollfd(fd: s, events: Int16(POLLOUT), revents: 0), mal: Int32 = 0, n = socklen_t(4)
            guard poll(&f, 1, ms) == 1, getsockopt(s, SOL_SOCKET, SO_ERROR, &mal, &n) == 0, mal == 0 else { return nil }
        }
        _ = fcntl(s, F_SETFL, 0)
        return e
    }
    /// El juego de este aparato se une a la pantalla de otro. Lo que llega se cuenta con «c», y al cortarse, con «x» y por qué.
    private func une(_ n: String, _ x: String) {
        let i = x.firstIndex(of: "/") ?? x.endIndex, d = String(x[..<i]), r = String(x[i...])
        var por = 1006
        if let a = Self.deCasa(d), Self.vale(r, "/[0-9A-Z]{5}/" + Self.quien), let e = Self.conecta(a.0, a.1, 4000, 5) {
            let k = Data((0..<16).map { _ in UInt8.random(in: 0...255) }).base64EncodedString()
            var c: [UInt8] = []
            if (try? e.manda(Array("GET /ws\(r) HTTP/1.1\r\nHost: \(d)\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: \(k)\r\n\r\n".utf8))) != nil {
                while c.count < 2000, c.suffix(4) != [13, 10, 13, 10], let b = try? e.uno() { c.append(b) }
            }
            if String(decoding: c, as: UTF8.self).hasPrefix("HTTP/1.1 101") {
                let q = Cable(e, d)
                con { () -> Cable? in let otro = fuera[n]; fuera[n] = q; return otro }?.corta(1000)
                if con({ dejadas.contains(n) }) { q.corta(1000) }
                e.espera(12)   // la pantalla contesta cada poco: tanto silencio es que se ha cortado
                while let t = q.lee(4 << 20) { cuenta("c", n, t) }
                por = q.por
                q.corta(1000)
            }
        }
        if con({ fuera[n] = nil; return dejadas.remove(n) != nil }) { return }
        cuenta("x", n, String(por))
    }

    // ---------- La red ----------
    /// Las direcciones de este aparato en la red de casa: primero la wifi, luego la que comparte él mismo. La de los datos no vale.
    static func ips() -> [String] {
        var l: [(Int, String)] = [], p: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&p) == 0 else { return [] }
        defer { freeifaddrs(p) }
        var i = p
        while let x = i {
            defer { i = x.pointee.ifa_next }
            let n = String(cString: x.pointee.ifa_name), g = n == "en0" ? 0 : n.hasPrefix("bridge") ? 1 : n.hasPrefix("en") ? 2 : -1
            guard g >= 0, x.pointee.ifa_flags & UInt32(IFF_UP) != 0, let a = x.pointee.ifa_addr, a.pointee.sa_family == sa_family_t(AF_INET) else { continue }
            let ip = String(cString: inet_ntoa(a.withMemoryRebound(to: sockaddr_in.self, capacity: 1) { $0.pointee.sin_addr }))
            if deCasa(ip + ":8765") != nil { l.append((g, ip)) }
        }
        return l.sorted { $0.0 < $1.0 }.map(\.1)
    }
    /// Pregunta en la red de casa quién tiene abierta esa sala (para entrar escribiendo el código, sin QR). Contesta con «b» y dónde está, o nada.
    private func busca(_ n: String, _ cod: String) {
        let yo: Int = con { busqueda += 1; return busqueda }
        var l: [UInt32] = []
        if Self.vale(cod, Self.sala5) { for ip in Self.ips() { if let a = Self.deCasa(ip + ":8765")?.0 { l += (1..<255).map { a & 0xFFFF_FF00 | $0 } } } }
        guard !l.isEmpty else { return cuenta("b", n, "") }
        var ya = false, sig = 0, quedan = min(60, l.count)
        for _ in 0..<quedan {
            Self.hilo { [self] in
                while let ip: UInt32 = con({ () -> UInt32? in guard yo == busqueda, !ya, sig < l.count else { return nil }; sig += 1; return l[sig - 1] }) {
                    if saluda(ip, cod), con({ defer { ya = true }; return !ya }) { cuenta("b", n, "\(ip >> 24).\(ip >> 16 & 255).\(ip >> 8 & 255).\(ip & 255):\(Self.puerto)") }
                }
                if con({ () -> Bool in quedan -= 1; defer { if quedan == 0 { ya = true } }; return quedan == 0 && !ya }) { cuenta("b", n, "") }
            }
        }
    }
    private func saluda(_ ip: UInt32, _ cod: String) -> Bool {
        guard let e = Self.conecta(ip, Self.puerto, 650, 2), (try? e.manda(Array("GET /hola?c=\(cod) HTTP/1.1\r\nHost: coco\r\nConnection: close\r\n\r\n".utf8))) != nil, let r = try? e.lee(12) else { return false }
        return String(decoding: r, as: UTF8.self).hasSuffix("200")
    }
}
