import UIKit

@main
final class App: UIResponder, UIApplicationDelegate {
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool { true }
}

final class Escena: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private var pantalla: Pantalla? { window?.rootViewController as? Pantalla }

    func scene(_ s: UIScene, willConnectTo sesion: UISceneSession, options o: UIScene.ConnectionOptions) {
        guard let s = s as? UIWindowScene else { return }
        let w = UIWindow(windowScene: s), p = Pantalla()
        p.sala = (o.urlContexts.map(\.url) + o.userActivities.compactMap(\.webpageURL)).compactMap(Pantalla.codigo).first
        w.rootViewController = p
        window = w
        w.makeKeyAndVisible()
    }
    func scene(_ s: UIScene, openURLContexts c: Set<UIOpenURLContext>) { if let x = c.compactMap({ Pantalla.codigo($0.url) }).first { pantalla?.abre(sala: x) } }
    func scene(_ s: UIScene, continue u: NSUserActivity) { if let x = u.webpageURL.flatMap(Pantalla.codigo) { pantalla?.abre(sala: x) } }
}
