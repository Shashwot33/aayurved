import { clinicNumbers } from "./contact.ts";

type WhatsAppContact = {
  readonly number: string;
  readonly confirmed: boolean;
};

const clinicWhatsApp: WhatsAppContact = clinicNumbers[0];
const defaultMessage =
  "Namaste! I would like to inquire about treatments at Kanchan Ayurvedic Upachar Kendra.";

export function normalizeWhatsAppNumber(value: string): string | null {
  const international = value.trim();
  // Require an explicit country code and accept only digits and formatting separators.
  if (!/^\+[1-9]\d*(?:[ -]\d+)*$/.test(international)) return null;

  const digits = international.slice(1).replace(/[ -]/g, "");
  return /^\d{8,15}$/.test(digits) ? digits : null;
}

export function getWhatsAppUrl(
  message = defaultMessage,
  contact: WhatsAppContact | null = clinicWhatsApp,
): string | null {
  // A well-formed number does not establish that the clinic owns it.
  if (!contact?.confirmed) return null;

  const digits = normalizeWhatsAppNumber(contact.number);
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
}
