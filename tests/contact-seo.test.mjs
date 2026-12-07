import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeWhatsAppNumber, getWhatsAppUrl } from "../src/lib/whatsapp.ts";

test("WhatsApp requires explicit international formatting and confirmation", () => {
  const formatted = "+1 202-555-0100";
  assert.equal(normalizeWhatsAppNumber(formatted), "12025550100");
  for (const invalid of ["2025550100", "0012025550100", "+012025550100", "+123", "+1234567890123456", "+1 202 555 0100 ext 2"]) {
    assert.equal(normalizeWhatsAppNumber(invalid), null, invalid);
    assert.equal(getWhatsAppUrl("Test", { number: invalid, confirmed: true }), null);
  }
  assert.equal(
    getWhatsAppUrl(),
    "https://wa.me/9779869421864?text=" +
      encodeURIComponent(
        "Namaste! I would like to inquire about treatments at Kanchan Ayurvedic Upachar Kendra.",
      ),
  );
  assert.equal(getWhatsAppUrl("Test", { number: formatted, confirmed: false }), null);
  assert.equal(getWhatsAppUrl("A & B", { number: formatted, confirmed: true }),
    "https://wa.me/12025550100?text=A%20%26%20B");
});

test("canonical and sharing URLs require a configured HTTPS origin", async () => {
  const previous = process.env.SITE_URL;
  try {
    delete process.env.SITE_URL;
    const missing = await import("../src/lib/site-metadata.ts?missing");
    assert.equal(missing.pageMetadata("/", "Home", "Description").alternates, undefined);

    process.env.SITE_URL = "http://localhost:3000";
    const invalid = await import("../src/lib/site-metadata.ts?invalid");
    assert.equal(invalid.siteOrigin, undefined);

    process.env.SITE_URL = "https://clinic.example.org";
    const configured = await import("../src/lib/site-metadata.ts?configured");
    const page = configured.pageMetadata("/about", "About", "Description");
    assert.equal(page.alternates.canonical.href, "https://clinic.example.org/about");
    assert.equal(page.openGraph.url.href, page.alternates.canonical.href);
    assert.equal(page.twitter.images[0].url.href, "https://clinic.example.org/images/kanchan-logo.png");
  } finally {
    if (previous === undefined) delete process.env.SITE_URL;
    else process.env.SITE_URL = previous;
  }
});

test("consultation status uses Nepal time and closes at the end of each shift", async () => {
  const { isConsultationOpen } = await import("../src/lib/consultation.ts");
  for (const [date, open] of [
    ["2026-12-06T07:14:59Z", false],
    ["2026-12-06T07:15:00Z", true],
    ["2026-12-10T11:14:59Z", true],
    ["2026-12-10T11:15:00Z", false],
    ["2026-12-11T05:14:59Z", false],
    ["2026-12-11T05:15:00Z", true],
    ["2026-12-11T09:15:00Z", false],
    ["2026-12-12T08:00:00Z", false],
  ]) assert.equal(isConsultationOpen(new Date(date)), open, date);
});
