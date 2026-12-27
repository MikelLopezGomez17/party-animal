import GoogleMobileAds
import UIKit
import UserMessagingPlatform

/// Un anuncio a pantalla completa entre una partida y otra (y en las largas, entre ronda y ronda: lo decide el juego), solo en la pantalla que aloja y sin el pack. No se usa el identificador
/// de publicidad del iPhone, así que no hace falta pedir permiso para rastrear.
@MainActor final class Anuncios: NSObject, FullScreenContentDelegate {
    private static let descanso: TimeInterval = 4 * 60   // entre un anuncio y otro, como poco
    private unowned let vc: UIViewController
    private let di: (String, [String: Any]) -> Void
    private let id = Bundle.main.object(forInfoDictionaryKey: "CocoAnuncio") as? String ?? ""
    private var anuncio: InterstitialAd?
    private var pedido = false, cargando = false, ultimo: Date?, cargado = Date.distantPast
    private static let caduca: TimeInterval = 55 * 60   // un anuncio guardado vale una hora
    private var fresco: Bool { anuncio != nil && Date().timeIntervalSince(cargado) < Self.caduca }
    private var toca: Bool { ultimo.map { Date().timeIntervalSince($0) >= Self.descanso } ?? true }
    /// ¿Hay uno listo para salir? Si no, se pide otro para la próxima vez.
    var hay: Bool { if fresco && toca { return true }; if pedido { carga() }; return false }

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
        guard !fresco, !cargando, ConsentInformation.shared.canRequestAds else { return }
        cargando = true
        InterstitialAd.load(with: id, request: Request()) { [weak self] a, _ in
            self?.cargando = false
            a?.fullScreenContentDelegate = self
            self?.anuncio = a
            self?.cargado = Date()
        }
    }
    func ensena() {
        guard hay, let a = anuncio else { return di("anuncio", ["est": "nada"]) }
        anuncio = nil
        ultimo = Date()
        a.present(from: vc)
    }
    func ad(_ ad: FullScreenPresentingAd, didFailToPresentFullScreenContentWithError error: Error) { di("anuncio", ["est": "nada"]); carga() }
    func adDidDismissFullScreenContent(_ ad: FullScreenPresentingAd) { di("anuncio", ["est": "cerrado"]); carga() }
}
