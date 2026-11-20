import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const native = new URL("../ios/App/App/", import.meta.url);
const read = (name) => fs.readFileSync(new URL(name, native), "utf8");
const scene = read("SceneDelegate.swift");
const delegate = read("AppDelegate.swift");
const plist = read("Info.plist");
const project = read("../App.xcodeproj/project.pbxproj");

test("declares one scene and avoids a second storyboard-created bridge", () => {
  assert.match(plist, /<key>UIApplicationSceneManifest<\/key>/);
  assert.match(plist, /<key>UIApplicationSupportsMultipleScenes<\/key>\s*<false\/>/);
  assert.match(plist, /<key>UIWindowSceneSessionRoleApplication<\/key>/);
  assert.match(plist, /<string>\$\(PRODUCT_MODULE_NAME\)\.SceneDelegate<\/string>/);
  assert.match(plist, /<key>UILaunchStoryboardName<\/key>\s*<string>LaunchScreen<\/string>/);
  assert.doesNotMatch(plist, /<key>(UIMainStoryboardFile|UISceneStoryboardFile)<\/key>/);
});

test("uses matching scene configurations and the custom application controller", () => {
  assert.match(plist, /<key>UISceneConfigurationName<\/key>\s*<string>Default Configuration<\/string>/);
  assert.match(delegate, /configurationForConnecting connectingSceneSession: UISceneSession/);
  assert.match(delegate, /name: "Default Configuration"/);
  assert.match(delegate, /sessionRole: connectingSceneSession\.role/);
  assert.match(delegate, /configuration\.delegateClass = SceneDelegate\.self/);
  assert.match(scene, /class SceneDelegate: UIResponder, UIWindowSceneDelegate/);
  assert.match(scene, /UIWindow\(windowScene: windowScene\)/);
  assert.match(scene, /appWindow\.rootViewController = ViewController\(\)/);
  assert.match(scene, /window = appWindow/);
  assert.doesNotMatch(scene, /= CAPBridgeViewController\(\)/);
});

test("installs cold-start link forwarding before the bridge can appear", () => {
  const proxy = scene.indexOf("SceneDelegateProxy.shared.scene(");
  assert.ok(proxy >= 0 && proxy < scene.indexOf("ViewController()"));
  assert.match(scene, /scene, willConnectTo: session, options: connectionOptions/);
  assert.match(scene, /SceneDelegateProxy\.shared\.scene\(scene, openURLContexts: URLContexts\)/);
  assert.match(scene, /SceneDelegateProxy\.shared\.scene\(scene, continue: userActivity\)/);
});

test("keeps camera status-bar restoration in the scene activation callback", () => {
  assert.match(scene, /func sceneDidBecomeActive\(_ scene: UIScene\)/);
  assert.match(scene, /DispatchQueue\.main\.async \{ \[weak self\] in/);
  assert.match(scene, /self\?\.window\?\.rootViewController\?\.setNeedsStatusBarAppearanceUpdate\(\)/);
  assert.doesNotMatch(delegate, /func applicationDidBecomeActive/);
});

test("retains process-level push callbacks and custom bridge behavior", () => {
  assert.match(delegate, /didRegisterForRemoteNotificationsWithDeviceToken/);
  assert.match(delegate, /\.capacitorDidRegisterForRemoteNotifications/);
  assert.match(delegate, /didFailToRegisterForRemoteNotificationsWithError/);
  assert.match(delegate, /\.capacitorDidFailToRegisterForRemoteNotifications/);
  const bridge = read("ViewController.swift");
  assert.match(bridge, /registerPluginInstance\(AppleSignInPlugin\(\)\)/);
  assert.match(bridge, /NativeWebUpdater\.installGuard\(in: webView\)/);
  assert.match(bridge, /configureNativeFallback\(\)/);
  assert.match(bridge, /UIApplication\.didBecomeActiveNotification/);
  assert.match(bridge, /UIApplication\.didEnterBackgroundNotification/);
});

test("registers the scene source in the application group and compiled sources", () => {
  const sources = project.match(/Begin PBXSourcesBuildPhase section[\s\S]*?End PBXSourcesBuildPhase section/)[0];
  const groups = project.match(/Begin PBXGroup section[\s\S]*?End PBXGroup section/)[0];
  assert.match(project, /E30000000000000000000001 .*isa = PBXBuildFile; fileRef = E30000000000000000000011/);
  assert.match(project, /E30000000000000000000011 .*isa = PBXFileReference;.*path = SceneDelegate\.swift;/);
  assert.match(sources, /E30000000000000000000001 \/\* SceneDelegate\.swift in Sources \*\//);
  assert.match(groups, /E30000000000000000000011 \/\* SceneDelegate\.swift \*\//);
});
