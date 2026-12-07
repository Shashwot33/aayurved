import { mkdir, writeFile } from "node:fs/promises";
import { provisionPasswordHash, usablePepper } from "../src/lib/admin/argon-password.ts";

async function provision() {
  const pepper = usablePepper();
  if (!pepper) throw new Error("Set PASSWORD_PEPPER to 32 random bytes encoded as hex.");
  if (process.stdin.isTTY) throw new Error("Provide a password through secure redirected standard input.");
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of process.stdin) {
    bytes += chunk.length;
    if (bytes > 1026) throw new Error("Password input exceeds the setup limit.");
    chunks.push(chunk);
  }
  const password = Buffer.concat(chunks).toString("utf8").replace(/\r?\n$/, "");
  const hash = await provisionPasswordHash(password, pepper);
  await mkdir(".data", { recursive: true });
  await writeFile(".data/owner-password.env", `ADMIN_OWNER_PASSWORD_HASH='${hash}'\n`, { flag: "wx", mode: 0o600 });
  console.log("Wrote the private owner credential file.");
}

provision().catch((error: unknown) => {
  console.error(error instanceof Error && !error.cause ? error.message : "Password provisioning failed.");
  process.exitCode = 1;
});
