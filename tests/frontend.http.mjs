import assert from "node:assert/strict";
import { test } from "node:test";
import { baseURL, details, packages, published, therapies } from "./routes.mjs";

const request = (path) => fetch(new URL(path, baseURL), { signal: AbortSignal.timeout(15000) });

test("the existing video poster URL serves the optimized poster and the WebM fallback is available", async () => {
  const html = await (await request("/")).text();
  assert.match(html, /<video\b[^>]+poster="\/images\/hero-massage\.jpg"/);
  const [alias, poster, fallback] = await Promise.all([
    request("/images/hero-massage.jpg"), request("/images/featured-video-poster.jpg"),
    request("/videos/ayurveda-home-preview.webm"),
  ]);
  assert.equal(alias.status, 200);
  assert.equal(poster.status, 200);
  assert.deepEqual(await alias.arrayBuffer(), await poster.arrayBuffer());
  assert.equal(fallback.status, 200);
  assert.match(fallback.headers.get("content-type") ?? "", /video\/webm/);
});

test("public and admin responses have independent CSP nonces and security headers", async () => {
  const nonces = [];
  for (const path of ["/", "/admin/login"]) {
    const response = await request(path);
    const csp = response.headers.get("content-security-policy") ?? "";
    const scripts = csp.split(";").find((directive) => directive.trim().startsWith("script-src")) ?? "";
    const nonce = scripts.match(/'nonce-([^']+)'/)?.[1];
    assert.ok(nonce, path);
    assert.doesNotMatch(scripts, /unsafe-inline/, path);
    assert.match(csp, /frame-ancestors 'none'/, path);
    assert.match(await response.text(), new RegExp("nonce=\"" + nonce.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\""), path);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(response.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.match(response.headers.get("strict-transport-security") ?? "", /max-age=63072000; includeSubDomains; preload/);
    assert.match(response.headers.get("permissions-policy") ?? "", /camera=\(\)/);
    assert.equal(response.headers.get("cross-origin-opener-policy"), "same-origin");
    assert.equal(response.headers.get("x-powered-by"), null);
    nonces.push(nonce);
  }
  assert.notEqual(...nonces);
});
const body = (html) => html.split("</main>")[0].split('<main id="main-content"')[1];
const prices = (html) => [...html.matchAll(/Rs\. ([\d,]+)/g)].map((match) => match[1]);
const detailLinks = (html, catalog) =>
  [...body(html).matchAll(new RegExp('href="/services/' + catalog + '/([^"]+)"', "g"))]
    .map((match) => match[1]);

test("production routes expose distinct metadata, headings and working inquiry links", async () => {
  const titles = new Set();
  for (const path of published) {
    const response = await request(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    titles.add(html.match(/<title>([^<]+)<\/title>/)?.[1]);
    assert.match(html, /<meta name="description" content="[^"]+"/, path);
    assert.match(html, /<meta property="og:title"/, path);
    assert.match(html, /<meta name="twitter:card"/, path);
    assert.equal((html.match(/<main\b/g) ?? []).length, 1, path);
    assert.equal((body(html).match(/<h1\b/g) ?? []).length, 1, path);
    assert.match(html, /href="https:\/\/wa\.me\/9779869421864\?text=/, path);
    const service = details.find(([url]) => url === path);
    if (service) {
      const [, name] = service;
      assert.ok(body(html).includes(name.replaceAll("&", "&amp;")), path);
      assert.deepEqual(prices(html), [], path);
      assert.match(body(html), /Get this Package/, path);
      assert.match(body(html), /href="https:\/\/wa\.me\/9779869421864\?text=/, path);
    }
  }
  assert.equal(titles.size, published.length);
  assert.ok(!titles.has(undefined));
  for (const path of ["/services/therapies/unknown", "/services/packages/unknown", "/support"]) {
    assert.equal((await request(path)).status, 404, path);
  }
});

test("catalog order matches the fixtures and public prices are hidden", async () => {
  const [home, therapy, plans] = await Promise.all(["/", "/services/therapies", "/services/packages"]
    .map(async (path) => (await request(path)).text()));
  const featured = therapies.slice(0, 7);
  assert.deepEqual(detailLinks(home, "therapies").slice(-(featured.length + therapies.length)), [...featured, ...therapies].map(([slug]) => slug));
  assert.deepEqual(detailLinks(therapy, "therapies"), [
    therapies[0][0], therapies[6][0], therapies[2][0],
    therapies[7][0], therapies[8][0], therapies[9][0], therapies[1][0],
    therapies[10][0], therapies[11][0], therapies[3][0], therapies[4][0],
    therapies[12][0], therapies[13][0], therapies[5][0],
  ]);
  const catalog = body(therapy);
  const labels = [
    "Ayurvedic Massage", "Ayurvedic Massage with Therapy (Cupping, Tens)",
    "Potli Massage Therapy (Whole-body)", "Single Herbal Steam", "Sauna/Steam (Single)",
    "Sauna/Steam (Group)", "Ayurvedic Massage + Herbal Steam", "Ayurvedic Massage + Sauna/Steam",
    "Head Massage + Shiro-Dhara", "Basti + Tens/Cupping + Whole-body + Steam",
    "Shiro-Dhara", "Matra Basti", "Ayurvedic Facial", "Acupuncture",
    "Leech Therapy", "Kothi/Musa/Khil", "Detox Foot Spa",
  ];
  let position = 0;
  for (const label of labels) {
    const next = catalog.indexOf(">" + label + "<", position);
    assert.ok(next >= position, label);
    position = next + label.length + 1;
  }
  for (const html of [home, therapy, plans]) assert.deepEqual(prices(html), []);
  for (const html of [home, plans]) assert.deepEqual(detailLinks(html, "packages"), packages.map(([slug]) => slug));
  assert.match(home, /id="contact"/);
  assert.match(home, /id="services-overview-heading"/);
  assert.match(home, /Doctor consultation hours/);
  assert.match(home, /id="home-reviews-heading"/);
  const video = home.match(/<video\b[^>]*>/)?.[0];
  assert.ok(video);
  assert.match(video, /src="\/videos\/ayurveda-home-preview\.mp4"/);
  assert.match(video, /poster="\/images\/hero-massage\.jpg"/);
  assert.match(video, /\bautoplay(?:="")?(?:\s|>)/i);
  assert.match(video, /\bmuted(?:="")?(?:\s|>)/i);
  assert.match(video, /\bloop(?:="")?(?:\s|>)/i);
  assert.match(video, /\bplaysinline(?:="")?(?:\s|>)/i);
  assert.match(video, /preload="auto"/);
  assert.doesNotMatch(home, /Pause background video|Play background video/);
  assert.match(home, /href="https:\/\/maps\.app\.goo\.gl\/jhvauL9BNgJWSfVG6"/);
  assert.match(home, /facebook\.com\/profile\.php\?id=100064152904733/);
  assert.doesNotMatch(home, /map shows the general area/i);
});

test("robots and sitemap describe exactly the public routes when configured", async () => {
  const [robots, sitemap, home] = await Promise.all(["/robots.txt", "/sitemap.xml", "/"].map(async (path) => {
    const response = await request(path);
    assert.equal(response.status, 200, path);
    return response.text();
  }));
  assert.match(robots, /Disallow: \/admin/);
  const entries = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]));
  const origin = process.env.TEST_SITE_URL;
  if (!origin) {
    assert.deepEqual(entries, []);
    assert.doesNotMatch(robots, /Sitemap:/);
    assert.doesNotMatch(home, /rel="canonical"|property="og:image"/);
    return;
  }
  for (const entry of entries) assert.equal(entry.origin, new URL(origin).origin);
  assert.deepEqual(entries.map((url) => url.pathname).sort(), [...published].sort());
  assert.ok(robots.includes(new URL("/sitemap.xml", origin).href));
  const canonical = home.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  assert.ok(canonical);
  assert.equal(new URL(canonical).href, new URL("/", origin).href);
});
