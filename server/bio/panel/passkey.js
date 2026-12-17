"use strict";

const crypto = require("node:crypto");
const webauthn = require("./webauthn.cjs");
const challenges = new Map();
const ttl = 120000;
const digest = value => crypto.createHash("sha256").update(value).digest("hex");

// Pin the exact HTTPS origin at enrollment. Later host or proxy changes must
// never silently change the relying party of a registered passkey.
function site(req) {
  const url = new URL(req.headers.origin);
  if (url.protocol !== "https:" || url.host !== req.headers.host ||
      url.origin !== req.headers.origin) return null;
  return { origin: url.origin, rpID: url.hostname };
}

async function begin(req) {
  const { origin, rpID } = site(req);
  const options = await webauthn.generateRegistrationOptions({
    rpID, rpName: "Homeserver", userName: "Admin", userID: crypto.randomBytes(32),
    timeout: ttl, attestationType: "none", supportedAlgorithmIDs: [-7, -257],
    authenticatorSelection: {
      authenticatorAttachment: "platform", residentKey: "required",
      requireResidentKey: true, userVerification: "required"
    }
  });
  const recovery = crypto.randomBytes(16).toString("hex");
  return {
    setup: { origin, rpID, challenge: options.challenge, recovery: digest(recovery), expires: Date.now() + ttl },
    options, recovery: recovery.match(/.{4}/g).join("-")
  };
}

async function finish(req, setup, response) {
  try {
    if (!setup || setup.expires <= Date.now() || setup.origin !== site(req).origin) return null;
    const result = await webauthn.verifyRegistrationResponse({
      response, expectedOrigin: setup.origin, expectedRPID: setup.rpID, expectedChallenge: setup.challenge,
      requireUserVerification: true, supportedAlgorithmIDs: [-7, -257]
    });
    if (!result.verified) return null;
    const { id, publicKey, counter } = result.registrationInfo.credential;
    return { origin: setup.origin, id, key: Buffer.from(publicKey).toString("base64url"), counter, recovery: setup.recovery };
  } catch { return null; }
}

async function options(req, passkey, action, session) {
  const { origin, rpID } = site(req);
  if (origin !== passkey.origin) return null;
  const data = await webauthn.generateAuthenticationOptions({
    rpID, timeout: ttl, userVerification: "required", allowCredentials: [{ id: passkey.id }]
  });
  const now = Date.now();
  for (const [k,v] of challenges) if (v.expires <= now) challenges.delete(k);
  if (challenges.size >= 256) challenges.delete(challenges.keys().next().value);
  challenges.set(data.challenge, { action, session, expires: now + ttl, id: passkey.id });
  return data;
}

async function verify(req, passkey, action, session, body) {
  const issued = challenges.get(body.challenge);
  challenges.delete(body.challenge);
  if (!issued || issued.expires <= Date.now() || issued.id !== passkey.id ||
      issued.action !== action || issued.session !== session || body.assertion?.id !== passkey.id) return null;
  try {
    const { origin, rpID } = site(req);
    if (origin !== passkey.origin) return null;
    const result = await webauthn.verifyAuthenticationResponse({
      response: body.assertion, expectedOrigin: origin, expectedRPID: rpID, expectedChallenge: body.challenge,
      requireUserVerification: true, credential: {
        id: passkey.id, publicKey: Buffer.from(passkey.key, "base64url"), counter: passkey.counter
      }
    });
    return result.verified ? { ...passkey, counter: result.authenticationInfo.newCounter } : null;
  } catch { return null; }
}

function canRecover(passkey, code) {
  if (!passkey || typeof code !== "string") return false;
  const normalized = code.toLowerCase().replace(/[- ]/g, "");
  return /^[a-f0-9]{32}$/.test(normalized) &&
    crypto.timingSafeEqual(Buffer.from(digest(normalized), "hex"), Buffer.from(passkey.recovery, "hex"));
}
module.exports = { site, begin, finish, options, verify, canRecover };
