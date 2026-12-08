import assert from "node:assert/strict";
import { createServer } from "node:net";
import { test } from "node:test";
import { sendEmailLoginCode } from "../src/lib/admin/email-login.ts";

const smtpVariables = [
  "BREVO_SMTP_HOST",
  "BREVO_SMTP_PORT",
  "BREVO_SMTP_LOGIN",
  "BREVO_SMTP_KEY",
  "ADMIN_EMAIL_OTP_FROM",
];

function withSmtpEnvironment(values, callback) {
  const previous = Object.fromEntries(smtpVariables.map((key) => [key, process.env[key]]));
  Object.assign(process.env, values);
  return Promise.resolve()
    .then(callback)
    .finally(() => {
      for (const key of smtpVariables) {
        if (previous[key] === undefined) delete process.env[key];
        else process.env[key] = previous[key];
      }
    });
}

test("email login codes use the configured SMTP credentials and sender", async () => {
  let message = "";
  let authenticatedUser = "";
  let authenticatedPassword = "";
  const server = createServer((socket) => {
    let input = "";
    let inData = false;
    let authStep = "";
    socket.write("220 localhost ESMTP\r\n");

    socket.on("data", (chunk) => {
      input += chunk.toString();
      const lines = input.split("\r\n");
      input = lines.pop() ?? "";
      for (const line of lines) {
        if (inData) {
          if (line === ".") {
            inData = false;
            socket.write("250 queued\r\n");
          } else {
            message += line + "\n";
          }
        } else if (authStep === "login-user") {
          authenticatedUser = Buffer.from(line, "base64").toString();
          authStep = "login-password";
          socket.write("334 UGFzc3dvcmQ6\r\n");
        } else if (authStep === "login-password") {
          authenticatedPassword = Buffer.from(line, "base64").toString();
          authStep = "";
          socket.write("235 authenticated\r\n");
        } else if (/^EHLO\b/i.test(line)) {
          socket.write("250-localhost\r\n250-AUTH LOGIN PLAIN\r\n250 SIZE 1000000\r\n");
        } else if (/^AUTH LOGIN\b/i.test(line)) {
          authStep = "login-user";
          socket.write("334 VXNlcm5hbWU6\r\n");
        } else if (/^AUTH PLAIN\s+/i.test(line)) {
          const credentials = Buffer.from(line.split(/\s+/)[2], "base64").toString().split("\0");
          authenticatedUser = credentials[1];
          authenticatedPassword = credentials[2];
          socket.write("235 authenticated\r\n");
        } else if (/^(MAIL FROM|RCPT TO)\b/i.test(line)) {
          socket.write("250 accepted\r\n");
        } else if (/^DATA$/i.test(line)) {
          inData = true;
          socket.write("354 continue\r\n");
        } else if (/^QUIT$/i.test(line)) {
          socket.write("221 closing\r\n");
          socket.end();
        } else {
          socket.write("250 ok\r\n");
        }
      }
    });
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    await withSmtpEnvironment({
      BREVO_SMTP_HOST: "127.0.0.1",
      BREVO_SMTP_PORT: String(port),
      BREVO_SMTP_LOGIN: "fixture-login@smtp-brevo.com",
      BREVO_SMTP_KEY: "fixture-smtp-key",
      ADMIN_EMAIL_OTP_FROM: "verified@example.org",
    }, async () => {
      const challenge = await sendEmailLoginCode("clinic@example.org", "ab".repeat(32));
      assert.match(challenge, /^[a-f0-9]{48}\.[a-f0-9]{64}$/);
    });
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }

  assert.equal(authenticatedUser, "fixture-login@smtp-brevo.com");
  assert.equal(authenticatedPassword, "fixture-smtp-key");
  assert.match(message, /From: verified@example\.org/);
  assert.match(message, /To: clinic@example\.org/);
  assert.match(message, /Your sign-in code is \d{6}\./);
});

test("email login codes fail closed when SMTP credentials are incomplete", async () => {
  await withSmtpEnvironment({
    BREVO_SMTP_HOST: "smtp-relay.brevo.com",
    BREVO_SMTP_PORT: "587",
    BREVO_SMTP_LOGIN: "",
    BREVO_SMTP_KEY: "",
    ADMIN_EMAIL_OTP_FROM: "verified@example.org",
  }, async () => {
    assert.equal(await sendEmailLoginCode("clinic@example.org", "ab".repeat(32)), null);
  });
});
