import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { baseURL, packages, published } from "./routes.mjs";

const candidates = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/chromium",
  "/usr/bin/google-chrome",
];
const executable = process.env.BROWSER_EXECUTABLE ?? candidates.find(existsSync);
if (!executable || !existsSync(executable)) throw new Error("Set BROWSER_EXECUTABLE to a Chromium browser.");

const profile = await mkdtemp(join(tmpdir(), "kanchan-qa-"));
const browser = spawn(executable, [
  "--headless=new", "--disable-gpu", "--no-first-run",
  "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank",
], { stdio: "ignore", windowsHide: true });
const browserExit = new Promise((resolve) => {
  browser.once("error", resolve);
  browser.once("exit", resolve);
});

async function waitForPort() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const activePort = await readFile(join(profile, "DevToolsActivePort"), "utf8");
      return activePort.split("\n")[0].trim();
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      await delay(250);
    }
  }
  throw new Error("Browser debugging port did not become available.");
}

let ws;
try {
  const port = await waitForPort();
  const tabs = await fetch("http://127.0.0.1:" + port + "/json/list").then((response) => response.json());
  ws = new WebSocket(tabs.find((tab) => tab.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  const consoleErrors = [];
  let destination = "/";
  let id = 0;
  const pending = new Map();
  const assetErrors = new Set();
  ws.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    const { method, params } = message;
    if (method === "Runtime.exceptionThrown") {
      const error = params.exceptionDetails;
      consoleErrors.push(destination + ": " + (error.exception?.description ?? error.text));
    }
    if (method === "Runtime.consoleAPICalled" && params.type === "error") {
      consoleErrors.push(destination + ": " + params.args.map((arg) => arg.value ?? arg.description).join(" "));
    }
    if (method === "Network.responseReceived" && params.response.status >= 400 &&
        ["Image", "Media", "Font", "Script", "Stylesheet"].includes(params.type)) {
      const url = new URL(params.response.url);
      const imageSource = url.searchParams.get("url") ?? url.pathname;
      const expectedPhotoPath =
        /\/images\/(therapies|packages)\//.test(imageSource) ||
        /\/images\/(blog-default|reviews-banner)\.jpg$/.test(imageSource);
      const expectedPhotoPlaceholder =
        params.type === "Image" &&
        [400, 404].includes(params.response.status) &&
        expectedPhotoPath;
      if (!expectedPhotoPlaceholder) {
        assetErrors.add(params.response.status + " " + params.response.url);
      }
    }
    pending.get(message.id)?.(message);
  };

  function send(method, params = {}) {
    return new Promise((resolveCommand, reject) => {
      const commandId = ++id;
      const timeout = setTimeout(() => {
        pending.delete(commandId);
        reject(new Error("Browser command timed out: " + method));
      }, 15000);
      pending.set(commandId, (message) => {
        clearTimeout(timeout);
        pending.delete(commandId);
        if (message.error) reject(new Error(message.error.message));
        else resolveCommand(message.result);
      });
      ws.send(JSON.stringify({ id: commandId, method, params }));
    });
  }

  async function ev(expression) {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true });
    if (result.exceptionDetails) throw new Error(expression);
    return result.result.value;
  }

  async function wait(expression) {
    for (let attempt = 0; attempt < 60; attempt++) {
      if (await ev(expression)) return;
      await delay(250);
    }
    throw new Error("Browser condition timed out: " + expression);
  }

  async function go(path) {
    destination = path;
    const url = new URL(path, baseURL).href;
    await send("Page.navigate", { url });
    await wait('location.href === ' + JSON.stringify(url) + ' && document.readyState === "complete"');
  }

  async function key(key, code) {
    for (const type of ["keyDown", "keyUp"]) {
      await send("Input.dispatchKeyEvent", {
        type, key, code: key, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code,
        ...(key === "Enter" && type === "keyDown" ? { text: "\r" } : {}),
      });
    }
  }

  function click(selector) {
    return ev("document.querySelector(" + JSON.stringify(selector) + ").click()");
  }

  await send("Runtime.enable");
  await send("Network.enable");
  await send("Network.setBlockedURLs", { urls: ["*://wa.me/*", "*://www.google.com/*"] });

  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:850,deviceScaleFactor:1,mobile:false});
  await go('/');
  await key('Tab',9);
  assert.equal(await ev('document.activeElement.textContent.trim()'),'Skip to content');
  assert.equal(await ev('getComputedStyle(document.activeElement).outlineStyle'),'solid');
  await key('Enter',13);
  await wait('document.activeElement.id === "main-content"');
  await ev('document.querySelector("nav[aria-label=Primary] button").focus()');
  await key('Enter',13);
  await wait('document.activeElement.getAttribute("aria-expanded") === "true"');
  await key('Tab',9);
  await wait('document.activeElement.textContent.trim() === "All treatments"');
  await key('Escape',27);
  await wait('document.activeElement.getAttribute("aria-expanded") === "false"');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:670,deviceScaleFactor:1,mobile:false});
  await go('/about');
  const menu='button[aria-controls=mobile-navigation]';
  await click(menu);
  await wait('document.activeElement.textContent.trim() === "Home"');
  const mobileHrefs = await ev('[...document.querySelectorAll("#mobile-navigation ul a")].map(a=>a.getAttribute("href"))');
  for (const href of ["/", "/services/therapies", "/services/packages", "/membership", "/about", "/reviews", "/blog", "/contact"]) {
    assert.ok(mobileHrefs.includes(href), "mobile navigation includes " + href);
  }
  assert.ok(mobileHrefs.some((href) => href.endsWith("/ayurvedic-massage-with-therapy-cupping-tens")));
  await key('Escape',27);
  await wait('!document.querySelector("#mobile-navigation") && document.activeElement.getAttribute("aria-controls") === "mobile-navigation"');
  await click(menu);
  await wait('!!document.querySelector("#mobile-navigation")');
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 850, deviceScaleFactor: 1, mobile: false });
  await wait('!document.querySelector("#mobile-navigation")');
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 670, deviceScaleFactor: 1, mobile: false });
  await click(menu);
  await wait('!!document.querySelector("#mobile-navigation")');
  await click('#mobile-navigation a[href="/contact"]');
  await wait('location.pathname === "/contact" && !document.querySelector("#mobile-navigation")');
  assert.equal(await ev('document.querySelector("main h1").textContent'), "Contact Us");
  await go('/services/packages/'+packages[0][0]);
  assert.equal(await ev('Array.from(document.querySelectorAll("main a")).some(a => a.hostname === "wa.me" && a.textContent.includes("Get this Package"))'), true);
  await go('/services/therapies');
  await click('main a[href="/services/therapies/ayurvedic-massage"]');
  await wait('location.pathname === "/services/therapies/ayurvedic-massage"');
  assert.equal(await ev('Array.from(document.querySelectorAll("main a")).some(a => a.hostname === "wa.me" && a.textContent.includes("Get this Package"))'), true);
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  await go('/?video-check=1');
  await wait('!!document.querySelector("video[src]")');
  assert.deepEqual(await ev('(() => { const video = document.querySelector("video"); return { autoPlay: video.autoplay, muted: video.muted, loop: video.loop, inline: video.playsInline, preload: video.preload, poster: new URL(video.poster).pathname }; })()'), {
    autoPlay: true, muted: true, loop: true, inline: true, preload: "auto", poster: "/images/hero-massage.jpg",
  });
  await wait('document.querySelector("video").currentTime > 0.1 && !document.querySelector("video").paused');
  assert.equal(await ev('Array.from(document.images).every(i=>i.hasAttribute("alt"))'),true);
  assert.equal(await ev("Array.from(document.querySelectorAll('#contact a')).some(a => a.href === 'https://maps.app.goo.gl/jhvauL9BNgJWSfVG6')"), true);
  const directionsHref = await ev("Array.from(document.querySelectorAll('#contact a')).find(a => a.href.startsWith('https://www.google.com/maps/dir/'))?.href");
  assert.equal(new URL(directionsHref).searchParams.get("destination"), "27.6725008,85.3877894");
  assert.equal(await ev("Array.from(document.querySelectorAll('#contact a')).some(a => a.href === 'https://www.facebook.com/profile.php?id=100064152904733')"), true);
  assert.equal(await ev('new URL(document.querySelector("#contact iframe").src).searchParams.get("q")'), "27.6725008,85.3877894");
  assert.equal(await ev('document.querySelectorAll("#contact iframe").length'),1);
  assert.equal(await ev('Array.from(document.links).some(a=>a.hostname==="wa.me")'),true);
  const therapySelector = 'section[aria-labelledby="featured-treatments-heading"] ul a[href="/services/therapies/ayurvedic-massage"]';
  const therapyBounds = await ev(`(() => { const row = document.querySelector(${JSON.stringify(therapySelector)}); row.scrollIntoView({ behavior: "instant", block: "center" }); const rect = row.getBoundingClientRect(); return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }; })()`);
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: therapyBounds.x, y: therapyBounds.y });
  await wait('!!document.querySelector("#therapy-preview-ayurvedic-massage")');
  const detailsSelector = '#therapy-preview-ayurvedic-massage a[href="/services/therapies/ayurvedic-massage"]';
  const whatsappSelector = '#therapy-preview-ayurvedic-massage a[href^="https://wa.me/"]';
  await wait('!!document.querySelector("#therapy-preview-ayurvedic-massage div.h-24.w-24 svg.lucide-leaf")');
  const previewBounds = await ev('(() => { const rect = document.querySelector("#therapy-preview-ayurvedic-massage").getBoundingClientRect(); return { left: rect.left, right: rect.right, viewport: window.innerWidth }; })()');
  assert.ok(previewBounds.left >= previewBounds.viewport / 2 && previewBounds.right <= previewBounds.viewport && previewBounds.right >= previewBounds.viewport - 24, JSON.stringify(previewBounds));
  assert.equal(await ev(`document.querySelector(${JSON.stringify(detailsSelector)})?.textContent.includes("View details")`), true);
  assert.equal(await ev(`document.querySelector(${JSON.stringify(whatsappSelector)})?.textContent.includes("Get this Package")`), true);
  assert.equal(await ev(`document.querySelector(${JSON.stringify(whatsappSelector)})?.target`), "_blank");
  assert.match(await ev(`document.querySelector(${JSON.stringify(whatsappSelector)})?.rel`), /noopener/);
  assert.match(await ev(`document.querySelector(${JSON.stringify(whatsappSelector)})?.rel`), /noreferrer/);
  const videoBeforeHover = await ev('document.querySelector("video").currentTime');
  await wait(`document.querySelector("video").currentTime > ${videoBeforeHover + 0.4} && !document.querySelector("video").paused`);
  await key("Escape", 27);
  await wait('!document.querySelector("#therapy-preview-ayurvedic-massage")');
  const therapyRow = `document.querySelector(${JSON.stringify(therapySelector)})`;
  await ev(`${therapyRow}.blur(); ${therapyRow}.focus()`);
  await wait('!!document.querySelector("#therapy-preview-ayurvedic-massage")');
  await key("Escape", 27);
  await wait('!document.querySelector("#therapy-preview-ayurvedic-massage")');
  await go("/blog");
  await wait('!!document.querySelector("main [role=img] svg.lucide-leaf")');
  await go("/reviews");
  await wait(`!!document.querySelector(${JSON.stringify('main div[class*="aspect-[21/9]"] svg.lucide-leaf')})`);
  await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await go("/");
  await wait('!matchMedia("(hover: hover) and (pointer: fine)").matches');
  const touchBounds = await ev(`(() => { const row = document.querySelector(${JSON.stringify(therapySelector)}); row.scrollIntoView({ behavior: "instant", block: "center" }); const rect = row.getBoundingClientRect(); return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }; })()`);
  await send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: touchBounds.x, y: touchBounds.y, id: 1, radiusX: 1, radiusY: 1, force: 1 }],
  });
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await wait('!!document.querySelector("#therapy-preview-ayurvedic-massage")');
  await key("Escape", 27);
  await wait('!document.querySelector("#therapy-preview-ayurvedic-massage")');
  await send("Emulation.setTouchEmulationEnabled", { enabled: false });

  console.log('Browser contact, hover-card, keyboard, and continuous-video checks passed');
  for (const width of [320,375,390,768,1024,1280]) {
    await send('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:false});
    for(const path of published) {
      await go(path);
      const dims=await ev('({page:document.documentElement.scrollWidth, viewport:document.documentElement.clientWidth, main:document.querySelector("main")?.getBoundingClientRect().width})');
      assert.ok(dims.page <= dims.viewport && dims.main <= dims.viewport, JSON.stringify({width,path,dims}));
    }
  }
  for (const width of [320, 1280]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height: 800, deviceScaleFactor: 1, mobile: false });
    await go("/admin");
    assert.equal(await ev('document.querySelector("main h1").textContent'), "Staff administration");
    assert.equal(await ev(`!!document.querySelector('nav[aria-label="Staff navigation"]')`), false);
    assert.equal(await ev("document.documentElement.scrollWidth <= document.documentElement.clientWidth"), true);
  }
  console.log("Unauthenticated staff entry passed at mobile and desktop widths.");
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await go('/');
  await wait('!document.querySelector("#featured-treatments-heading").closest("section").querySelector("video")');
  assert.deepEqual(consoleErrors, []);
  assert.deepEqual([...assetErrors], []);
  console.log('Reduced-motion featured-video fallback passed');
  console.log(`Layout: ${published.length} routes x 6 widths passed, no document overflow or JavaScript console errors`);

  console.log("Navigation, keyboard focus, mobile menu, inquiry links and video controls passed.");
} finally {
  ws?.close();
  browser.kill();
  await Promise.race([browserExit, delay(3000, undefined, { ref: false })]);
  if (dirname(resolve(profile)) !== resolve(tmpdir())) throw new Error("Unexpected browser profile path");
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
