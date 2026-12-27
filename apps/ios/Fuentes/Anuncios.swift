import GoogleMobileAds
import UIKit
import UserMessagingPlatform

/// Un anuncio a pantalla completa entre una partida y otra, solo en la pantalla que aloja y sin el pack. No se usa el identificador
/// de publicidad del iPhone, así que no hace falta pedir permiso para rastrear.
@MainActor final class Anuncios: NSObject, FullScreenContentDelegate {
    private static let descanso: TimeInterval = 4 * 60   // entre un anuncio y otro, como poco
    private unowned let vc: UIViewController
    private let di: (String, [String: Any]) -> Void
    private let id = Bundle.main.object(forInfoDictionaryKey: "CocoAnuncio") as? String ?? ""
    private var anuncio: InterstitialAd?
    private var pedido = false, cargando = false, ultimo: Date?

    init(_ vc: UIViewController, _ di: @escaping (String, [String: Any]) -> Void) { self.vc = vc; self.di = di }

    var cambiaPermiso: Bool { ConsentInformation.shared.privacyOptionsRequirementStatus == .required }
    func permiso() { ConsentForm.presentPrivacyOptionsForm(from: vc) { _ in } }

    /// Pregunta por el permiso de los anuncios (donde la ley lo pide) y deja uno preparado.
    func prepara() {
        if pedido { carga(); return }
        pedido = true
        ConsentInformation.shared.requestConsentInfoUpdate(with: RequestParameters()) { [weak self] e in
            guard let s = self else { return }
            if e != nil { return s.empieza() }
            ConsentForm.loadAndPresentIfRequired(from: s.vc) { _ in s.empieza() }
        }
    }
    private func empieza() {
        guard ConsentInformation.shared.canRequestAds else { pedido = false; return }
        MobileAds.shared.requestConfiguration.maxAdContentRating = .general
        MobileAds.shared.start { [weak self] _ in DispatchQueue.main.async { self?.carga() } }
    }
    private func carga() {
        guard anuncio == nil, !cargando, ConsentInformation.shared.canRequestAds else { return }
        cargando = true
        InterstitialAd.load(with: id, request: Request()) { [weak self] a, _ in
            self?.cargando = false
            a?.fullScreenContentDelegate = self
            self?.anuncio = a
        }
    }
    func ensena() {
        guard let a = anuncio else { if pedido { carga() }; return }
        if let u = ultimo, Date().timeIntervalSince(u) < Self.descanso { return }
        anuncio = nil
        ultimo = Date()
        a.present(from: vc)
    }
    func adDidDismissFullScreenContent(_ ad: FullScreenPresentingAd) { di("anuncio", ["est": "cerrado"]); carga() }
}
