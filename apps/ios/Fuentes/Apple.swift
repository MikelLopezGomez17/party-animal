import AuthenticationServices
import CryptoKit
import UIKit

/// «Continuar con Apple». El número de un solo uso (nonce) va firmado por Apple dentro de la respuesta: así no se puede usar una de otra vez.
final class Apple: NSObject, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    private unowned let vc: UIViewController
    private let di: (String, [String: Any]) -> Void
    private var nonce = ""
    init(_ vc: UIViewController, _ di: @escaping (String, [String: Any]) -> Void) { self.vc = vc; self.di = di }

    static func hex<S: Sequence>(_ d: S) -> String where S.Element == UInt8 { d.map { String(format: "%02x", $0) }.joined() }

    func entra() {
        nonce = Self.hex((0..<32).map { _ in UInt8.random(in: 0...255) })   // SystemRandomNumberGenerator: el azar seguro del sistema
        let r = ASAuthorizationAppleIDProvider().createRequest()
        r.requestedScopes = [.email]
        r.nonce = Self.hex(SHA256.hash(data: Data(nonce.utf8)))
        let c = ASAuthorizationController(authorizationRequests: [r])
        c.delegate = self
        c.presentationContextProvider = self
        c.performRequests()
    }
    func presentationAnchor(for c: ASAuthorizationController) -> ASPresentationAnchor { vc.view.window ?? ASPresentationAnchor() }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization a: ASAuthorization) {
        guard let c = a.credential as? ASAuthorizationAppleIDCredential, let t = c.identityToken.flatMap({ String(data: $0, encoding: .utf8) }) else { return di("apple", ["est": "mal"]) }
        di("apple", ["token": t, "nonce": nonce, "code": c.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? ""])
    }
    func authorizationController(controller: ASAuthorizationController, didCompleteWithError e: Error) {
        di("apple", ["est": (e as? ASAuthorizationError)?.code == .canceled ? "cancelada" : "mal"])
    }
}
