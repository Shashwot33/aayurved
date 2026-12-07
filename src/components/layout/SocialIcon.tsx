export default function SocialIcon({ platform }: { platform: "facebook" | "instagram" | "tiktok" }) {
  if (platform === "tiktok") return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
      <path d="M14 3h3a4.5 4.5 0 0 0 4 4.2v3a7.5 7.5 0 0 1-4-1.5V16a5.5 5.5 0 1 1-6-5.5v3a2.5 2.5 0 1 0 3 2.5z" />
    </svg>
  );
  return platform === "facebook" ? (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
      <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.3v3h2.8v8h3.4Z" />
    </svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.8" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}
