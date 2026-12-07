export function publicDestination(value: unknown) {
  if (typeof value !== "string" || !/^\/(?!\/)/.test(value) || /[\\\x00-\x20]/.test(value)) return null;
  const parsed = new URL(value, "https://clinic.invalid");
  if (parsed.origin !== "https://clinic.invalid" || /^\/(admin|api|auth)(\/|$)/.test(parsed.pathname) ||
      /%2f|%5c/i.test(parsed.pathname)) return null;
  return parsed.pathname + parsed.search + parsed.hash;
}
