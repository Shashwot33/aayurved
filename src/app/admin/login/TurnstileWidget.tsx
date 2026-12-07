"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";

type TurnstileApi = {
  render(element: HTMLElement, options: { sitekey: string; action: string; size: "flexible" }): string;
  remove(id: string): void;
};

export default function TurnstileWidget({ siteKey, action, nonce }: {
  siteKey: string; action: string; nonce?: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const turnstile = (window as Window & { turnstile?: TurnstileApi }).turnstile;
    if (!ready || !container.current || !turnstile) return;
    const id = turnstile.render(container.current, { sitekey: siteKey, action, size: "flexible" });
    return () => turnstile.remove(id);
  }, [action, ready, siteKey]);
  return <>
    <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
      strategy="afterInteractive" nonce={nonce} onReady={() => setReady(true)} />
    <div ref={container} />
  </>;
}
