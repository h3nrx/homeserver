"use strict";

// Shared by the panel and the local password tool. Existing salt/hash files
// remain valid. Only credential changes affect the session revision.
const crypto = require("node:crypto");
const fs = require("node:fs");
const scrypt = require("node:util").promisify(crypto.scrypt);
const params = { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
const file = process.env.AUTH_FILE || "/data/auth.json";
const hex = n => crypto.randomBytes(n).toString("hex");
const digest = value => crypto.createHash("sha256").update(value).digest("hex");

function read() {
  const info = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!/^[a-f0-9]{32}$/.test(info.salt) || !/^[a-f0-9]{128}$/.test(info.hash) ||
      ("passkey" in info && (!/^[a-zA-Z0-9_-]{20,}$/.test(info.passkey?.key || "") ||
        !info.passkey?.id || !info.passkey.origin?.startsWith("https://") ||
        !Number.isSafeInteger(info.passkey.counter) || !/^[a-f0-9]{64}$/.test(info.passkey.recovery)))) {
    throw new Error("Invalid panel credentials");
  }
  return info;
}

function revision(info) {
  return digest([info.salt, info.hash, info.passkey?.key].join(":"));
}

// Coordinate with the SSH tool and reject stale writes after async checks.
function commit(previous, next) {
  const tmp = file + ".new-" + hex(12);
  const lock = file + ".lock";
  fs.mkdirSync(lock, { mode: 0o700 });
  try {
    if (previous ? JSON.stringify(read()) !== JSON.stringify(previous) : fs.existsSync(file)) {
      throw new Error("Credentials changed during the operation");
    }
    fs.writeFileSync(tmp, JSON.stringify(next), { mode: 0o600, flag: "wx", flush: true });
    fs.renameSync(tmp, file);
  } finally {
    fs.rmdirSync(lock);
    fs.rmSync(tmp, { force: true });
  }
}

async function newPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, 64, params);
  return { salt: salt.toString("hex"), hash: hash.toString("hex") };
}
async function matches(info, password) {
  if (typeof password !== "string" || password.length > 256) return false;
  const actual = await scrypt(password, Buffer.from(info.salt, "hex"), 64, params);
  return crypto.timingSafeEqual(actual, Buffer.from(info.hash, "hex"));
}

module.exports = { read, revision, commit, newPassword, matches };
