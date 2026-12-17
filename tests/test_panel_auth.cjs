"use strict";

// Run with node --test tests/test_panel_auth.cjs (Node 22 or newer).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");

test("Panel password rotation, passkey setup and session revocation", async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "panel-test-"));
  process.env.FILES_DIR = process.env.IPC_DIR = dir;
  process.env.AUTH_FILE = path.join(dir, "auth.json");
  const auth = require("../server/bio/panel/auth.js");
  const keys = require("../server/bio/panel/passkey.js");
  const panel = require("../server/bio/panel/server.js");
  t.after(() => {
    panel.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const password = crypto.randomBytes(20).toString("hex");
  const newPassword = crypto.randomBytes(20).toString("hex");
  const localReset = input => execFileSync(process.execPath, [require.resolve("../server/bio/panel/hash.js")], { input });
  localReset(password);
  const old = auth.read();
  assert.deepEqual(Object.keys(old).sort(), ["hash", "salt"]);
  assert.equal(fs.statSync(process.env.AUTH_FILE).mode & 0o777, 0o600);
  await new Promise(resolve => panel.listen(0, "127.0.0.1", resolve));
  const host = "127.0.0.1:" + panel.address().port;
  const call = async (endpoint, cookie = "", payload) => {
    const res = await fetch("http://" + host + "/api/" + endpoint, {
      method: payload ? "POST" : "GET",
      headers: { origin: "https://" + host, cookie, "content-type": "application/json" },
      body: JSON.stringify(payload)
    });
    return { status: res.status, data: await res.json(), cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  const signIn = async password => {
    const result = await call("login", "", { password });
    assert.equal(result.status, 200);
    return result.cookie;
  };
  const a = await signIn(password), b = await signIn(password);
  assert.notEqual(a, b);
  assert.equal((await call("security", "", { action: "begin", password })).status, 401);
  assert.equal((await call("security", a, { action: "password", password, newPassword: "short" })).status, 400);
  const enrollment = await call("security", a, { action: "begin", password });
  assert.equal(enrollment.status, 200);
  assert.equal(enrollment.data.options.authenticatorSelection.userVerification, "required");
  assert.equal(enrollment.data.options.authenticatorSelection.authenticatorAttachment, "platform");
  assert.equal((await call("security", b, { action:"enable" })).status, 409);
  assert.equal(auth.read().passkey, undefined);
  const changed = await call("security", a, { action: "password", password, newPassword });
  assert.equal(changed.status, 200);
  for (const token of [a, b]) assert.equal((await call("session", token)).data.authed, false);
  assert.equal(await auth.matches(auth.read(), password), false);
  assert.throws(() => auth.commit(old, old), /changed/);
  const c = await signIn(newPassword);
  localReset(password);
  assert.equal((await call("session", c)).data.authed, false);

  // A local reset must preserve a paired device, even after losing its browser session.
  const info = auth.read();
  const recovery = crypto.randomBytes(16).toString("hex");
  const passkey = {
    key: crypto.randomBytes(64).toString("base64url"), id: crypto.randomBytes(16).toString("base64url"),
    origin: "https://panel.test", counter: 0, recovery: crypto.createHash("sha256").update(recovery).digest("hex")
  };
  auth.commit(info, { ...info, passkey });
  localReset(newPassword);
  assert.deepEqual(auth.read().passkey, passkey);
  assert.equal((await call("login", "", { password: newPassword })).status, 401);
  assert.equal((await call("passkey", "", { action: "login" })).status, 400);
  const req = { headers: { host: "panel.test", origin: passkey.origin } };
  const options = await keys.options(req, passkey, "login", null);
  assert.equal(options.userVerification, "required");
  assert.equal(options.rpId, "panel.test");
  assert.equal((await call("login", "", { password: newPassword, recovery })).data.recovered, true);
  assert.equal(auth.read().passkey, undefined);
  assert.equal(keys.canRecover(auth.read().passkey, recovery), false);
});
