import { headers } from "next/headers";
import TurnstileWidget from "./TurnstileWidget";

export default async function Turnstile({ action }: { action: string }) {
  const siteKey = process.env.TURNSTILE_SITE_KEY;
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return siteKey ? <TurnstileWidget nonce={nonce} siteKey={siteKey} action={action} /> : null;
}
