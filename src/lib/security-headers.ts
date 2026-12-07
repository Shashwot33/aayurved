export function contentSecurityPolicy(nonce: string, development: boolean, storage?: string) {
  let storageHost = "https://*.public.blob.vercel-storage.com";
  if (storage) {
    try {
      const url = new URL(storage);
      if (url.protocol === "https:") storageHost = url.origin;
    } catch {
      // Keep the default media source if configuration is invalid.
    }
  }
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data: ${storageHost}`,
    `media-src 'self' blob: ${storageHost}`,
    "font-src 'self'",
    `connect-src 'self' https://challenges.cloudflare.com ${storageHost}`,
    "frame-src https://www.google.com https://maps.google.com https://www.youtube-nocookie.com https://player.vimeo.com https://challenges.cloudflare.com",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
