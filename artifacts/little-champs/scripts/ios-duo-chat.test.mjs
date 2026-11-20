import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const native = new URL("../ios/App/App/", import.meta.url);
const read = (name) => fs.readFileSync(new URL(name, native), "utf8");
const swift = read("DuoChatLayout.swift");
const script = swift.match(/static let script = """\n([\s\S]*?)\n    """/)[1];

function page(url = "https://littlechamps.net/dashboard", ready = true) {
  const styles = [];
  const listeners = new Map();
  const root = { dataset: {}, appendChild: (element) => styles.push(element) };
  const document = {
    documentElement: ready ? root : null,
    head: { appendChild: (element) => styles.push(element) },
    getElementById: (id) => styles.find((element) => element.id === id),
    createElement: (tag) => ({ tag }),
    addEventListener: (event, callback, options) => listeners.set(event, { callback, options }),
  };
  const context = vm.createContext({ document, location: new URL(url) });
  return { root, styles, listeners, document, run: () => vm.runInContext(script, context) };
}

test("only the exact Duo hardware model receives the script, including its simulator", () => {
  assert.match(swift, /duoModelIdentifier = "iPhone19,4"/);
  assert.match(swift, /#if targetEnvironment\(simulator\)/);
  assert.match(swift, /environment\["SIMULATOR_MODEL_IDENTIFIER"\] == duoModelIdentifier/);
  assert.match(swift, /guard uname\(&info\) == 0 else \{ return false \}/);
  assert.match(swift, /return identifier == duoModelIdentifier/);
  assert.match(swift, /guard isDuo else \{ return \}/);
  assert.doesNotMatch(swift, /UIScreen\.main|userAgent|screen\.width|innerWidth|localStorage/);
});

test("injects once on the live host without altering other documents", () => {
  const p = page();
  p.run();
  p.run();
  assert.equal(p.styles.length, 1);
  assert.equal(p.styles[0].tag, "style");
  assert.equal(p.root.dataset.lcDevice, "iphone-duo");
  for (const url of ["https://example.com", "http://littlechamps.net", "capacitor://localhost"]) {
    const other = page(url);
    other.run();
    assert.equal(other.styles.length, 0);
    assert.deepEqual(other.root.dataset, {});
  }
});

test("handles document-start before an HTML root exists", () => {
  const p = page(undefined, false);
  p.run();
  assert.equal(p.styles.length, 0);
  const ready = p.listeners.get("DOMContentLoaded");
  assert.equal(ready.options.once, true);
  p.document.documentElement = p.root;
  ready.callback();
  assert.equal(p.styles.length, 1);
});

test("all CSS rules are Duo-only and collapsed-only, with no theme or expanded overrides", () => {
  const p = page();
  p.run();
  const css = p.styles[0].textContent;
  const selectors = [...css.matchAll(/([^{}]+)\{/g)].map((match) => match[1].trim());
  assert.equal(selectors.length, 6);
  for (const selector of selectors) {
    assert.ok(selector.startsWith('html[data-lc-device="iphone-duo"]'));
    assert.ok(selector.includes(".is-collapsed"));
  }
  assert.match(css, /left: auto !important/);
  assert.match(css, /right: 0 !important/);
  assert.match(css, /width: 56px !important/);
  assert.match(css, /min-width: 44px !important/);
  assert.match(css, /min-height: 44px !important/);
  assert.match(css, /> \.flex > :not\(\.lc-collapsible-chatbar-toggle\)/);
  assert.doesNotMatch(css, /background|color:|opacity:|\.dark|is-expanded|padding-bottom|safe-area-inset/);
});

test("both dashboards still have the existing wrappers and a separate collapsed unread badge", () => {
  for (const name of ["dashboard", "kid-dashboard"]) {
    const source = fs.readFileSync(new URL(`../src/pages/${name}.tsx`, import.meta.url), "utf8");
    const start = source.indexOf('className={`fixed bottom-0 left-0 right-0 z-50 overflow-x-hidden');
    assert.ok(start >= 0, name);
    const bar = source.slice(start, source.indexOf('data-testid="badge-unread-chat-count-collapsed"', start));
    assert.match(bar, /<div\s+style=\{\{\s+transform: chatBarCollapsed/);
    assert.match(bar, /<div className=\{!chatBarCollapsed \? 'sm:max-w-2xl sm:mx-auto' : undefined\}>\s*<Card className=\{`lc-collapsible-chatbar/);
    assert.match(bar, />\s*<div className="flex items-center/);
    assert.match(bar, /className="lc-collapsible-chatbar-toggle/);
    assert.match(bar, /onClick=\{\(\) => setChatBarCollapsed\(c => !c\)\}/);
    assert.match(bar, /\{chatBarCollapsed && unreadChatData/);
    assert.match(bar, /<span\s+className="absolute -top-1 left-1/);
  }
});

test("registers the helper and installs before creating the existing custom WebView", () => {
  const controller = read("ViewController.swift");
  const install = controller.indexOf("DuoChatLayout.install(in: configuration)");
  assert.ok(install >= 0 && install < controller.indexOf("let webView = FreshStartWebView"));
  assert.match(swift, /injectionTime: \.atDocumentStart/);
  assert.match(swift, /forMainFrameOnly: true/);
  const project = read("../App.xcodeproj/project.pbxproj");
  assert.match(project, /E40000000000000000000001 .*isa = PBXBuildFile; fileRef = E40000000000000000000011/);
  assert.match(project, /E40000000000000000000011 .*isa = PBXFileReference;.*path = DuoChatLayout\.swift/);
  const sources = project.match(/Begin PBXSourcesBuildPhase section[\s\S]*?End PBXSourcesBuildPhase section/)[0];
  assert.match(sources, /E40000000000000000000001 \/\* DuoChatLayout.swift in Sources \*\//);
});
