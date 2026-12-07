import "server-only";

export function formText(form: FormData, key: string): string | null {
  const values = form.getAll(key);
  return values.length === 1 && typeof values[0] === "string" ? values[0].trim() : null;
}

export function formInteger(input: string | null, max: number): number | null {
  if (!input || !/^\d{1,10}$/.test(input)) return null;
  const number = Number(input);
  return number <= max ? number : null;
}

export function formNprPrice(input: string | null): number | null {
  const match = input && /^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(input);
  if (!match) return null;
  const minor = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return minor <= 2147483647 ? minor : null;
}
