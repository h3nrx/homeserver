"use strict";

// Run with node --test tests/test_beammp.cjs (Node 22 or newer).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");

test("BeamMP settings, mods and console through the panel API", async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "beammp-test-"));
  const at = (...p) => path.join(dir, ...p);
  for (const d of ["ipc/commands", "ipc/responses", "files", "beam"]) fs.mkdirSync(at(d), { recursive: true });
  Object.assign(process.env, { FILES_DIR: at("files"), IPC_DIR: at("ipc"), AUTH_FILE: at("auth.json"), BEAM_DIR: at("beam"), LOCAL_ADDRESS: "192.168.0.5" });
  const panel = require("../server/bio/panel/server.js");

  // stands in for the host agent
  const calls = [];
  let status = { unit: "inactive", container: "missing", exit: "", started: "", info: null };
  const agent = setInterval(() => {
    for (const f of fs.readdirSync(at("ipc/commands")).filter(f => f.endsWith(".json"))) {
      const cmd = JSON.parse(fs.readFileSync(at("ipc/commands", f), "utf8"));
      fs.unlinkSync(at("ipc/commands", f));
      if (cmd.action !== "beam_status") calls.push(cmd);
      fs.writeFileSync(at("ipc/responses", f + ".new"), JSON.stringify({ ok: true, data: cmd.action === "beam_status" ? status : {} }));
      fs.renameSync(at("ipc/responses", f + ".new"), at("ipc/responses", f));
    }
  }, 20);
  t.after(() => { clearInterval(agent); panel.close(); fs.rmSync(dir, { recursive: true, force: true }); });

  const password = crypto.randomBytes(20).toString("hex");
  execFileSync(process.execPath, [require.resolve("../server/bio/panel/hash.js")], { input: password });
  await new Promise(resolve => panel.listen(0, "127.0.0.1", resolve));
  const host = "127.0.0.1:" + panel.address().port;
  let cookie = "";
  const call = async (endpoint, payload) => {
    const raw = Buffer.isBuffer(payload);
    const res = await fetch(`http://${host}/api/${endpoint}`, {
      method: payload ? "POST" : "GET", headers: { origin: "https://" + host, cookie },
      body: raw ? payload : payload && JSON.stringify(payload)
    });
    return { status: res.status, data: await res.json(), cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  assert.equal((await call("beammp")).status, 401);
  assert.equal((await call("beammp/upload?name=a.zip", Buffer.from("x"))).status, 401);
  cookie = (await call("login", { password })).cookie;

  let d = (await call("beammp")).data;
  assert.equal(d.state, "offline");
  assert.equal(d.settings.hasKey, false);
  assert.equal(d.localAddress, "192.168.0.5:30814");
  assert.equal((await call("beammp/start", {})).status, 409, "no start without a key");

  const key = crypto.randomUUID();
  const name = 'Ä "quoted" \\ name';
  const saved = await call("beammp/settings", { key, name, map: "utah", players: 12, cars: 3, address: "abc.example.com:4711" });
  assert.equal(saved.status, 200);
  assert.ok(!JSON.stringify(saved.data).includes(key), "the key never goes back to the browser");
  const toml = fs.readFileSync(at("beam/ServerConfig.toml"), "utf8");
  for (const line of [`AuthKey = "${key}"`, 'Name = "Ä \\"quoted\\" \\\\ name"', 'Map = "/levels/utah/info.json"', "MaxPlayers = 12", 'IP = "::"', "Private = true"]) {
    assert.ok(toml.split("\n").includes(line), line);
  }
  await call("beammp/settings", { key: "", name: "Other" });
  assert.ok(fs.readFileSync(at("beam/ServerConfig.toml"), "utf8").includes(key), "an empty key field keeps the key");
  for (const bad of [{ name: "" }, { name: "a\nAuthKey = 1" }, { players: 0 }, { players: "8" }, { cars: 99 }, { map: "../x" }, { key: "short" }, { address: "no-port" }, { address: "a.b:99999" }]) {
    assert.equal((await call("beammp/settings", bad)).status, 400, JSON.stringify(bad));
  }
  assert.equal((await call("beammp/start", {})).status, 200);
  assert.equal(calls.at(-1).action, "beam_start");

  assert.equal((await call("beammp/upload?name=my%20car.zip", Buffer.from("zip"))).status, 200);
  for (const bad of ["evil.exe", "", "..", "a%3Bb.zip"]) assert.equal((await call("beammp/upload?name=" + bad, Buffer.from("x"))).status, 400, bad);
  await call("beammp/upload?name=" + encodeURIComponent("../../up.zip"), Buffer.from("x"));
  assert.deepEqual(fs.readdirSync(at("beam/Resources/Client")).sort(), ["my car.zip", "up.zip"], "uploads stay in the mods folder");
  assert.equal((await call("beammp/mods/remove", { name: "../../settings.json" })).status, 404);
  assert.equal((await call("beammp/mods/remove", { name: "up.zip" })).data.mods.length, 1);

  assert.equal((await call("beammp/console", { command: "say hi" })).status, 409);
  status = { unit: "active", container: "running", exit: "0", started: new Date(Date.now() - 1000).toISOString(),
    info: { playerslist: "Alice;guest12;", maxplayers: "12", map: "/levels/utah/info.json" } };
  await call("beammp/settings", { cars: 4 });
  d = (await call("beammp")).data;
  assert.deepEqual([d.state, d.online, d.max, d.map, d.pending], ["online", ["Alice", "guest12"], 12, "utah", true]);
  assert.equal((await call("beammp/console", { command: "say hi" })).status, 200);
  assert.equal(calls.at(-1).command, "say hi");
  for (const command of ["exit", "lua", "say a\nexit", ""]) assert.equal((await call("beammp/console", { command })).status, 400);
  assert.equal((await call("beammp/kick", { name: "Alice" })).status, 200);
  assert.equal(calls.at(-1).command, "kick Alice");
  assert.equal((await call("beammp/kick", { name: "Nobody" })).status, 400);

  const beam = require("../server/bio/panel/beammp.js");
  assert.equal(beam.state({ unit: "active", container: "running", info: null }).state, "starting");
  assert.equal(beam.state({ unit: "active", container: "exited", exit: "1" }).state, "error");
  assert.equal(beam.state({ unit: "activating" }).state, "starting");
});
