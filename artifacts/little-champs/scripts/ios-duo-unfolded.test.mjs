import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import postcss from "postcss";

const native = new URL("../ios/App/App/DuoChatLayout.swift", import.meta.url);
const read = () => fs.readFileSync(native, "utf8");
const extract = (name) => {
  const match = read().match(new RegExp(`static let ${name} = """\\n([\\s\\S]*?)\\n    """`));
  assert.ok(match, `${name} must remain a separately testable document-start script`);
  return match[1];
};

function page(url = "https://littlechamps.net/dashboard", ready = true) {
  const styles = [];
  const listeners = [];
  const root = { dataset: {}, appendChild: (style) => styles.push(style) };
  const document = {
    documentElement: ready ? root : null,
    head: { appendChild: (style) => styles.push(style) },
    getElementById: (id) => styles.find((style) => style.id === id),
    createElement: (tag) => ({ tag }),
    addEventListener: (event, callback, options) => listeners.push({ event, callback, options }),
  };
  const context = vm.createContext({ document, location: new URL(url) });
  return { document, root, styles, listeners, run: (name) => vm.runInContext(extract(name), context) };
}

test("keeps the original chat fix and installs a separate main-frame document-start script", () => {
  const swift = read();
  assert.match(swift, /guard isDuo else \{ return \}/);
  assert.match(swift, /source: unfoldedScript/);
  assert.equal((swift.match(/injectionTime: \.atDocumentStart/g) || []).length, 2);
  assert.equal((swift.match(/forMainFrameOnly: true/g) || []).length, 2);
  const p = page();
  for (let i = 0; i < 2; i++) {
    p.run("script");
    p.run("unfoldedScript");
  }
  assert.equal(p.styles.length, 2);
  assert.deepEqual(p.styles.map((style) => style.id), ["lc-duo-chat-layout", "lc-duo-unfolded-layout"]);
  assert.equal(p.root.dataset.lcDevice, "iphone-duo");
});

test("never installs unfolded styles on untrusted documents", () => {
  for (const url of [
    "http://littlechamps.net/dashboard",
    "https://example.com/dashboard",
    "https://littlechamps.net.example.com",
    "capacitor://localhost",
  ]) {
    const p = page(url);
    p.run("unfoldedScript");
    assert.equal(p.styles.length, 0, url);
    assert.deepEqual(p.root.dataset, {}, url);
  }
});

test("both scripts survive document-start before the HTML root exists", () => {
  const p = page(undefined, false);
  p.run("script");
  p.run("unfoldedScript");
  assert.equal(p.styles.length, 0);
  assert.equal(p.listeners.length, 2);
  p.document.documentElement = p.root;
  for (const event of p.listeners) {
    assert.equal(event.event, "DOMContentLoaded");
    assert.equal(event.options.once, true);
    event.callback();
  }
  assert.equal(p.styles.length, 2);
});

test("all unfolded CSS is hardware-scoped, two-axis gated, and excludes both starter screens", () => {
  const p = page();
  p.run("unfoldedScript");
  const css = postcss.parse(p.styles[0].textContent);
  let rules = 0;
  css.walkRules((rule) => {
    rules++;
    let ancestor = rule.parent;
    let gated = false;
    while (ancestor) {
      if (ancestor.type === "atrule" && ancestor.name === "media") {
        gated ||= /\(min-width:\s*600px\)/.test(ancestor.params)
          && /\(min-height:\s*600px\)/.test(ancestor.params);
      }
      ancestor = ancestor.parent;
    }
    assert.ok(gated, `Missing inner-display gate: ${rule.selector}`);
    for (const selector of rule.selectors) {
      assert.ok(selector.startsWith('html[data-lc-device="iphone-duo"]'), selector);
      if (selector.includes(".lc-kid-dashboard")) assert.ok(selector.includes(":not(.lc-kid-start)"), selector);
      if (selector.includes(".lc-dashboard:not")) assert.ok(selector.includes(":not(.lc-dashboard-start)"), selector);
      assert.doesNotMatch(selector, /#root|\bbody\b|lc-collapsible-chatbar/);
    }
  });
  assert.ok(rules >= 4);
});

test("unfolding changes layout only, without themes, persistence, or independent scrolling", () => {
  const script = extract("unfoldedScript");
  const p = page();
  p.run("unfoldedScript");
  const css = postcss.parse(p.styles[0].textContent);
  css.walkDecls((decl) => {
    assert.doesNotMatch(decl.prop, /^(background.*|color|font-family|box-shadow|text-shadow|filter|zoom)$/);
    if (/^overflow(-[xy])?$/.test(decl.prop)) assert.doesNotMatch(decl.value, /auto|scroll/);
    if (decl.prop === "position") assert.doesNotMatch(decl.value, /fixed|sticky/);
  });
  assert.doesNotMatch(script, /localStorage|sessionStorage|fetch\(|MutationObserver|setInterval|cloneNode|removeChild/);
});

test("the inner-display condition matches both inner rotations but neither outer rotation", () => {
  const p = page();
  p.run("unfoldedScript");
  const css = postcss.parse(p.styles[0].textContent);
  const media = css.nodes.find((node) => node.type === "atrule" && node.name === "media");
  const minWidth = Number(media.params.match(/min-width:\s*(\d+)px/)[1]);
  const minHeight = Number(media.params.match(/min-height:\s*(\d+)px/)[1]);
  // Representative CSS viewports, not a claim of measured Duo display sizes.
  for (const [width, height, expected] of [
    [640, 914, true], [914, 640, true],
    [440, 956, false], [956, 440, false],
    [599, 914, false], [914, 599, false],
  ]) {
    assert.equal(width >= minWidth && height >= minHeight, expected, `${width} x ${height}`);
  }
});

test("dashboard hooks used for the full-width summary and content columns still exist", () => {
  const readPage = (name) => fs.readFileSync(new URL(`../src/pages/${name}.tsx`, import.meta.url), "utf8");
  const parent = readPage("dashboard");
  for (const id of ["img-dashboard-logo", "dashboard-action-buttons", "parent-start-main-content", "parent-start-sidebar-content", "banner-trial", "banner-over-limit"]) {
    assert.ok(parent.includes(`data-testid="${id}"`), id);
  }
  const child = readPage("kid-dashboard");
  for (const id of ["img-kid-dashboard-logo", "kid-start-lower-content", "kid-start-sidebar-content"]) {
    assert.ok(child.includes(`data-testid="${id}"`), id);
  }
  assert.match(child, /className="lc-kid-filter-row flex items-center gap-2"/);
  assert.match(child, /className="lc-kid-points-card/);
});

test("parent actions stay in the left column while the sidebar starts alongside them", () => {
  const p = page();
  p.run("unfoldedScript");
  const css = postcss.parse(p.styles[0].textContent);
  const declarations = (ending) => {
    let found;
    css.walkRules((rule) => {
      if (rule.selector.includes(".lc-dashboard:not(") && rule.selector.endsWith(ending)) {
        found = Object.fromEntries(rule.nodes.filter((node) => node.type === "decl").map((decl) => [decl.prop, decl.value]));
      }
    });
    assert.ok(found, ending);
    return found;
  };
  const actions = declarations('> fieldset[data-testid="dashboard-action-buttons"]');
  assert.equal(actions["grid-column"], "1");
  assert.equal(actions["grid-template-columns"], "repeat(2, minmax(0, 1fr))");
  const sidebar = declarations('> [data-testid="parent-start-sidebar-content"]');
  assert.equal(sidebar["grid-column"], "2");
  assert.equal(sidebar["grid-row"], "span 2");
  assert.equal(sidebar.position, "static");
  const grid = declarations(".lc-dashboard-responsive-layout.grid");
  assert.equal(grid["grid-auto-flow"], "row dense");
  assert.equal(grid["grid-template-rows"], "auto min-content minmax(0, 1fr)");
});

test("open Duo headers suppress only the inherited extra top inset and reserve system-icon space", () => {
  const p = page();
  p.run("unfoldedScript");
  const css = postcss.parse(p.styles[0].textContent);
  let localInset;
  let statusClearance;
  css.walkDecls("--sat", (decl) => {
    assert.equal(localInset, undefined, "There should be just one scoped inset override");
    localInset = decl;
    assert.equal(decl.value, "0px");
    assert.ok(decl.parent.selector.includes(".lc-dashboard:not(.lc-dashboard-start)"));
    assert.ok(decl.parent.selector.includes(".lc-kid-dashboard:not(.lc-kid-start)"));
    assert.ok(decl.parent.selector.endsWith("))"), "Override belongs on dashboard roots, not their children");
  });
  css.walkRules((rule) => {
    if (rule.selector.endsWith("> [data-app-header] > .container")) {
      statusClearance = rule.nodes.find((decl) => decl.prop === "padding-right");
    }
  });
  assert.ok(localInset, "Keep header and content offsets in sync through local inheritance");
  assert.equal(statusClearance?.value, "max(10rem, env(safe-area-inset-right))");
  assert.equal(statusClearance.important, true);
  const script = extract("unfoldedScript");
  assert.doesNotMatch(script, /setProperty\([^)]*--sat|removeProperty\([^)]*--sat|StatusBar\.hide/);
  for (const name of ["dashboard", "kid-dashboard"]) {
    const source = fs.readFileSync(new URL(`../src/pages/${name}.tsx`, import.meta.url), "utf8");
    assert.match(source, /paddingTop: ['"`]max\(calc\(var\(--sat, env\(safe-area-inset-top\)\) - 6px\)/);
    assert.match(source, /paddingTop: [`']calc\(var\(--header-h\) \+ var\(--sat, env\(safe-area-inset-top\)\)/);
    assert.match(source, /<header\s+data-app-header/);
  }
});

test("Duo podium sizing follows its card instead of keeping desktop minimum widths", () => {
  const p = page();
  p.run("unfoldedScript");
  const css = postcss.parse(p.styles[0].textContent);
  const rule = (suffix) => {
    let found;
    css.walkRules((node) => {
      if (node.selector.endsWith(suffix)) {
        found = Object.fromEntries(node.nodes.filter((decl) => decl.type === "decl").map((decl) => [decl.prop, decl.value]));
      }
    });
    assert.ok(found, suffix);
    return found;
  };
  assert.equal(rule(".lc-leaderboard-card")["container-type"], "inline-size");
  const place = rule(".lc-leaderboard-card .lc-podium-place");
  assert.equal(place["min-width"], "0");
  assert.equal(place.flex, "1 1 0");
  assert.equal(rule(".lc-leaderboard-card .lc-podium-block").width, "100%");
  const winner = rule(".lc-leaderboard-card .lc-podium-place-1 .lc-podium-avatar");
  assert.equal(winner.width, "clamp(2rem, 20cqi, 4.75rem)");
  assert.equal(winner.height, winner.width);
  // At representative narrow card widths, all three avatar rings still fit.
  // CSS sizing arithmetic only; this does not replace native rendering.
  for (const cardWidth of [210, 240, 260, 340, 400]) {
    const content = cardWidth - 32; // Card padding: 1rem on each side.
    const column = Math.min(112, (content - 8 - 16) / 3); // Podium padding + two gaps.
    const winnerSize = Math.max(32, Math.min(content * .2, 76));
    const otherSize = Math.max(28, Math.min(content * .16, 64));
    assert.ok(winnerSize + 10 <= column, `Winner ring at ${cardWidth}px`);
    assert.ok(otherSize + 8 <= column, `Other rings at ${cardWidth}px`);
  }
  const source = fs.readFileSync(new URL("../src/components/leaderboard.tsx", import.meta.url), "utf8");
  for (const name of ["lc-podium", "lc-podium-place", "lc-podium-avatar", "lc-podium-block", "lc-podium-name", "lc-podium-points"]) {
    assert.ok(source.includes(name), name);
  }
  assert.ok(source.indexOf("podiumPerson(top3[1], 2)") < source.indexOf("podiumPerson(top3[0], 1)"));
  assert.ok(source.indexOf("podiumPerson(top3[0], 1)") < source.indexOf("podiumPerson(top3[2], 3)"));
});
