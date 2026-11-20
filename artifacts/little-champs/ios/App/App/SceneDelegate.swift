import UIKit
import Capacitor

/// Own the single application window using the lifecycle required by Xcode 27.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene,
               willConnectTo session: UISceneSession,
               options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        // Register cold-start link delivery before the bridge can appear.
        SceneDelegateProxy.shared.scene(
            scene, willConnectTo: session, options: connectionOptions
        )

        let appWindow = UIWindow(windowScene: windowScene)
        // Keep our plugins, native outage screen, startup artwork and updater.
        // A plain CAPBridgeViewController would silently bypass those features.
        appWindow.rootViewController = ViewController()
        window = appWindow
        appWindow.makeKeyAndVisible()
    }

    func sceneDidBecomeActive(_ scene: UIScene) {
        // Preserve the status-bar refresh after camera/photo pickers dismiss.
        DispatchQueue.main.async { [weak self] in
            self?.window?.rootViewController?.setNeedsStatusBarAppearanceUpdate()
        }
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
