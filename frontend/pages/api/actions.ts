"use server";

import { SignJWT } from "jose";

const SHARED_SECRET = process.env.SECRET || "top_secret";

export async function verifyCaptchaAndGetToken(captchaResponse: string) {
  // mock verification of catcha from a 3rd party (eg. turnstile or recaptcha)
  if (captchaResponse !== "success") {
    throw new Error("Captcha Failed");
  }

  // generate 5min HMAC token
  if (!SHARED_SECRET) throw new Error("Misconfigured server");

  const secretKey = new TextEncoder().encode(SHARED_SECRET);

  const token = await new SignJWT({ user_id: "anonymous" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(secretKey);

  return token; // the secret neevr leaves this server function, only the token is returned
}
