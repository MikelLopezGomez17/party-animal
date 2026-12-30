import StoreKit

/// El juego completo y los packs de Cocotazos, comprados en App Store. Aquí no se da nada: el recibo, firmado por Apple, lo comprueba nuestro
/// servidor. El juego lo pide con window.PATienda (ver docs/pack.js y docs/monedero.js).
@MainActor final class Tienda {
    private let di: (String, [String: Any]) -> Void
    private let id = Bundle.main.object(forInfoDictionaryKey: "CocoProducto") as? String ?? ""
    private static let cocos = "cocos_"   // así empiezan los packs de Cocotazos (docs/packs.js)
    private var cosas: [String: Product] = [:]
    private var oye: Task<Void, Never>?
    private var comprando = false, celebradas = Set<UInt64>()   // Apple puede avisar de la misma compra por dos sitios: se celebra una vez

    init(_ di: @escaping (String, [String: Any]) -> Void) {
        self.di = di
        // Compras que terminan más tarde (por ejemplo, las que aprueba un familiar)
        oye = Task { [weak self] in for await r in Transaction.updates { guard let yo = self else { return }; await yo.entrega(r, nuevo: yo.comprando) } }
    }
    deinit { oye?.cancel() }

    func haz(_ q: String) {
        Task {
            switch q {
            case "precio": await busca([id])
            case "compra": await compra(id)
            case "recupera":
                do { try await AppStore.sync() } catch { return di("compra", ["est": "cancelada"]) }
                if await !mira(nuevo: true) { di("compra", ["est": "nada"]) }
            case "mira": _ = await mira(nuevo: false)
            case "pendientes": for await r in Transaction.unfinished { await entrega(r, nuevo: false) }   // pagados que no llegaron a entrar
            default:
                if q.hasPrefix("precios:") { await busca(q.dropFirst(8).split(separator: ",").map(String.init)) }
                else if q.hasPrefix("hecho:") { await gasta(String(q.dropFirst(6))) }
                else if q.hasPrefix(Self.cocos) { await compra(q) }
            }
        }
    }

    private func busca(_ ids: [String]) async {
        let l = (try? await Product.products(for: ids)) ?? []
        for p in l {
            cosas[p.id] = p
            if p.id.hasPrefix(Self.cocos) { di("cocos", ["id": p.id, "precio": p.displayPrice]) } else { di("precio", ["precio": p.displayPrice, "antes": ""]) }
        }
        if l.isEmpty { di("compra", ["est": "mal"]) }
    }

    private func compra(_ que: String) async {
        if cosas[que] == nil { await busca([que]) }
        guard let p = cosas[que] else { return }
        comprando = true; defer { comprando = false }
        do {
            switch try await p.purchase() {
            case .success(let r): if await !entrega(r, nuevo: true) { di("compra", ["est": "mal"]) }
            case .pending: di("compra", ["est": "pendiente"])
            default: di("compra", ["est": "cancelada"])
            }
        } catch { di("compra", ["est": "mal"]) }
    }

    private func mira(nuevo: Bool) async -> Bool {
        var hay = false
        for await r in Transaction.currentEntitlements where await entrega(r, nuevo: nuevo) { hay = true }
        return hay
    }

    @discardableResult private func entrega(_ r: VerificationResult<Transaction>, nuevo: Bool) async -> Bool {
        guard case .verified(let t) = r, t.revocationDate == nil else { return false }
        let nueva = nuevo && celebradas.insert(t.id).inserted
        if t.productID == id {
            di("recibo", ["tienda": "apple", "recibo": r.jwsRepresentation, "nuevo": nueva])
            await t.finish()
            return true
        }
        guard t.productID.hasPrefix(Self.cocos) else { return false }
        // Un pack no se da por terminado hasta que el servidor dice que los Cocotazos ya están en la cuenta («hecho:»)
        di("recibo", ["tienda": "apple", "recibo": r.jwsRepresentation, "nuevo": nueva, "cocos": t.productID, "fin": String(t.id)])
        return true
    }

    private func gasta(_ fin: String) async {
        for await r in Transaction.unfinished { if case .verified(let t) = r, String(t.id) == fin { await t.finish() } }
    }
}
