import StoreKit

/// El pack, comprado en App Store. Aquí no se decide quién lo tiene: el recibo, firmado por Apple, lo comprueba nuestro servidor.
@MainActor final class Tienda {
    private let di: (String, [String: Any]) -> Void
    private let id = Bundle.main.object(forInfoDictionaryKey: "CocoProducto") as? String ?? ""
    private var pack: Product?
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
            case "precio": await precio()
            case "compra": await compra()
            case "recupera":
                do { try await AppStore.sync() } catch { return di("compra", ["est": "cancelada"]) }
                if await !mira(nuevo: true) { di("compra", ["est": "nada"]) }
            case "mira": _ = await mira(nuevo: false)
            default: break
            }
        }
    }

    private func precio() async {
        pack = try? await Product.products(for: [id]).first
        if let p = pack { di("precio", ["precio": p.displayPrice, "antes": ""]) } else { di("compra", ["est": "mal"]) }
    }

    private func compra() async {
        if pack == nil { await precio() }
        guard let p = pack else { return }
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
        guard case .verified(let t) = r, t.productID == id, t.revocationDate == nil else { return false }
        di("recibo", ["tienda": "apple", "recibo": r.jwsRepresentation, "nuevo": nuevo && celebradas.insert(t.id).inserted])
        await t.finish()
        return true
    }
}
