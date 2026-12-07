import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

function phoneKeys(value = process.env.PHONE_ENC_KEY) {
  if (!value || !/^[a-f0-9]{64}$/i.test(value)) throw new Error("Configure a 32-byte phone encryption key.");
  const root = Buffer.from(value, "hex");
  return {
    encryption: createHmac("sha256", root).update("owner-phone-encryption:v1").digest(),
    lookup: createHmac("sha256", root).update("owner-phone-lookup:v1").digest(),
  };
}

export function lookupPhone(phone: string, key?: string) {
  return createHmac("sha256", phoneKeys(key).lookup).update(phone).digest("hex");
}

export function encryptPhone(phone: string, account: string, key?: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", phoneKeys(key).encryption, iv);
  cipher.setAAD(Buffer.from(account));
  return Buffer.concat([iv, cipher.update(phone, "utf8"), cipher.final(), cipher.getAuthTag()]);
}

export function decryptPhone(value: Buffer, account: string, key?: string) {
  if (value.length < 29) throw new Error("Invalid stored phone record.");
  const cipher = createDecipheriv("aes-256-gcm", phoneKeys(key).encryption, value.subarray(0, 12));
  cipher.setAAD(Buffer.from(account));
  cipher.setAuthTag(value.subarray(-16));
  return Buffer.concat([cipher.update(value.subarray(12, -16)), cipher.final()]).toString("utf8");
}
