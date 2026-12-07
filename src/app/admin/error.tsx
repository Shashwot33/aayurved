"use client";

export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <section role="alert" className="rounded-lg border border-border bg-surface p-6">
      <h1 className="text-3xl">Staff administration is temporarily unavailable</h1>
      <button type="button" onClick={reset} className="mt-4 min-h-11 rounded-full bg-primary px-5 text-background">
        Try again
      </button>
    </section>
  );
}
