import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { baseURL } from "./routes.mjs";

test("public HTTP requests cannot read or modify protected admin content", async () => {
  const get = (path, options) => fetch(new URL(path, baseURL), { redirect: "manual", ...options });
  const dashboard = await get("/admin");
  assert.equal(dashboard.status, 200);
  const html = await dashboard.text();
  const configured = process.env.TEST_ADMIN_CONFIGURED === "true";
  assert.match(html, configured ? /Sign in with your authorized clinic staff account/ : /Staff sign-in is currently unavailable/);
  assert.doesNotMatch(html, /Therapy dashboard|Ayurvedic Massage|Save therapy/);
  const editor = await get("/admin/therapies/ayurvedic-massage", { headers: { Cookie: "__Host-admin-session=forged" } });
  assert.equal(editor.status, 404);
  assert.doesNotMatch(await editor.text(), /Save therapy|name="price"/);
  if (configured) {
    assert.equal((await get("/auth/login?screen_hint=signup")).status, 400);
    const unsolicited = await get("/auth/callback?code=fixture&state=unrecognized");
    assert.equal(unsolicited.status, 400);
    assert.equal(await unsolicited.text(), "Staff sign-in could not be completed.");
    assert.ok(!(unsolicited.headers.get("set-cookie") ?? "").includes("__Host-admin-session"));
    assert.equal((await get("/auth/logout", { headers: { "Sec-Fetch-Site": "cross-site" } })).status, 403);
  } else {
    assert.equal((await get("/auth/login")).status, 503);
  }
  assert.equal((await get("/auth/access-token")).status, 404);
  const audit = await get("/admin/audit?before=100");
  assert.equal(audit.status, 404);
  assert.doesNotMatch(await audit.text(), /Audit history|recorded_at/);
  const packageList = await get("/admin/packages");
  assert.equal(packageList.status, 404);
  const packageEditor = await get("/admin/packages/shiro-dhara-seven-day");
  assert.equal(packageEditor.status, 404);
  assert.doesNotMatch(await packageEditor.text(), /Save package|name="price"/);

  const manifest = JSON.parse(await readFile(".next/server/server-reference-manifest.json", "utf8"));
  for (const [group, id] of [["therapies", "ayurvedic-massage"], ["packages", "shiro-dhara-seven-day"]]) {
    const action = Object.entries(manifest.node).find(([, entry]) =>
      Object.keys(entry.workers).some((worker) => worker.startsWith("app/admin/" + group + "/")));
    assert.ok(action, "Compiled Server Action was found for " + group);
    const payload = new FormData();
    payload.set("0", JSON.stringify([id, "$K1"]));
    payload.set("1_name", "Anonymous edit");
    const submitted = await get("/admin/" + group + "/" + id, {
      method: "POST", headers: { Origin: "https://clinic.example.org", "Next-Action": action[0] },
      body: payload,
    });
    assert.equal(submitted.status, 404);
  }
});
