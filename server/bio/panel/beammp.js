"use strict";
/*
 * BeamMP (BeamNG.drive multiplayer): settings, mods and log of the server.
 * settings.json is the source of truth. ServerConfig.toml, which the server
 * reads at startup, is written from it.
 */
const fs = require("fs");
const fsp = fs.promises;
const path = require("path");

const DIR = process.env.BEAM_DIR || "/beammp";
const SETTINGS = path.join(DIR, "settings.json");
const CONFIG = path.join(DIR, "ServerConfig.toml");
const MODS = path.join(DIR, "Resources", "Client");
const LOG = path.join(DIR, "Server.log");
const PORT = 30814;

const MAPS = {
  gridmap_v2: "Grid Map V2", johnson_valley: "Johnson Valley", automation_test_track: "Automation Test Track",
  east_coast_usa: "East Coast USA", hirochi_raceway: "Hirochi Raceway", italy: "Italy",
  jungle_rock_island: "Jungle Rock Island", industrial: "Industrial Site", small_island: "Small Island",
  smallgrid: "Small Grid", utah: "Utah", west_coast_usa: "West Coast USA",
  driver_training: "Driver Training", derby: "Derby Arenas", snowy_mountain: "Snowy Mountain",
};
const MAP = /^[A-Za-z0-9_.-]{1,80}$/;
const KEY = /^[A-Za-z0-9-]{30,40}$/;
const CONTROL = /[\x00-\x1f\x7f]/;
const ADDRESS = /^[A-Za-z0-9]([A-Za-z0-9.-]{0,120}[A-Za-z0-9])?:\d{1,5}$/;
const MOD = /^[A-Za-z0-9_()[\] .+-]{1,120}\.zip$/i;
const DEFAULTS = {
  key: "", name: "__BRAND__", description: "", map: "gridmap_v2", players: 8, cars: 2,
  listed: false, guests: true, address: "", changed: 0,
};

async function read() {
  let saved = {};
  try { saved = JSON.parse(await fsp.readFile(SETTINGS, "utf8")); }
  catch (e) { if (e.code !== "ENOENT") throw e; }
  return { ...DEFAULTS, ...saved };
}

// the key only ever goes in: the browser just learns whether there is one
function visible({ key, changed, ...rest }) { return { ...rest, hasKey: !!key }; }

/** Merge `body` into `s`. Returns an error text, or null when everything is fine. */
function merge(s, body) {
  const text = (k, max) => {
    if (!(k in body)) return true;
    if (typeof body[k] !== "string" || CONTROL.test(body[k]) || body[k].trim().length > max) return false;
    s[k] = body[k].trim();
    return true;
  };
  const number = (k, min, max) => {
    if (!(k in body)) return true;
    if (!Number.isInteger(body[k]) || body[k] < min || body[k] > max) return false;
    s[k] = body[k];
    return true;
  };
  if (!text("name", 60) || !s.name) return "The server name needs 1 to 60 characters.";
  if (!text("description", 200)) return "The description can have up to 200 characters.";
  if (!number("players", 1, 50)) return "Players: pick a number from 1 to 50.";
  if (!number("cars", 1, 20)) return "Cars per player: pick a number from 1 to 20.";
  for (const k of ["listed", "guests"]) if (k in body) s[k] = body[k] === true;
  if (!text("map", 80) || !MAP.test(s.map)) return "That isn't a valid map name.";
  if (!text("address", 130) || (s.address && (!ADDRESS.test(s.address) || +s.address.split(":")[1] > 65535))) return "The address looks like name.example.com:12345.";
  // an empty field keeps the stored key
  if (typeof body.key === "string" && body.key.trim()) {
    if (!KEY.test(body.key.trim())) return "That doesn't look like a BeamMP key.";
    s.key = body.key.trim();
  }
  return null;
}

// JSON strings without control characters are valid TOML strings
function toml(s) {
  return [
    "# Written by the admin panel. Change the settings there, edits here are overwritten.",
    "[General]",
    ...Object.entries({
      AuthKey: s.key, Name: s.name, Description: s.description, Map: `/levels/${s.map}/info.json`,
      MaxPlayers: s.players, MaxCars: s.cars, Private: !s.listed, AllowGuests: s.guests,
      // "::" also takes IPv4. With "0.0.0.0" BeamMP 3.9.3 drops every player ("bad address cast").
      IP: "::", Port: PORT, Tags: "Freeroam", ResourceFolder: "Resources",
      LogChat: true, Debug: false, InformationPacket: true,
    }).map(([k, v]) => `${k} = ${JSON.stringify(v)}`),
    "", "[Misc]", "ImScaredOfUpdates = true", 'UpdateReminderTime = "30d"', "",
  ].join("\n");
}

async function put(file, data) {
  await fsp.writeFile(`${file}.tmp`, data, { mode: 0o600 });
  await fsp.rename(`${file}.tmp`, file);
}
async function write(s) {
  await put(SETTINGS, JSON.stringify(s));
  await put(CONFIG, toml(s));
}

async function mods() {
  let names = [];
  try { names = await fsp.readdir(MODS); } catch (e) { if (e.code !== "ENOENT") throw e; }
  const out = [];
  for (const name of names.filter((n) => MOD.test(n)).sort((a, b) => a.localeCompare(b))) {
    const st = await fsp.stat(path.join(MODS, name)).catch(() => null);
    if (st?.isFile()) out.push({ name, size: st.size });
  }
  return out;
}

async function log(lines, max = 96 * 1024) {
  let fh;
  try {
    fh = await fsp.open(LOG, "r");
    const { size } = await fh.stat(), length = Math.min(size, max);
    const { buffer } = await fh.read(Buffer.alloc(length), 0, length, size - length);
    let text = buffer.toString("utf8");
    if (size > length) text = text.slice(text.indexOf("\n") + 1);
    return text.replace(/\x1b\[[0-9;]*[A-Za-z]/g, "").split("\n").filter(Boolean).slice(-lines);
  } catch (e) {
    if (e.code === "ENOENT") return [];
    throw e;
  } finally { await fh?.close(); }
}

/** What the agent reports, as one state plus the players. */
function state(a) {
  const info = a.info;
  const out = { state: "offline", online: [], max: 0, map: "" };
  if (a.unit === "activating") out.state = "starting";
  else if (a.unit === "deactivating") out.state = "stopping";
  else if (a.unit === "failed") out.state = "error";
  else if (a.unit !== "active") out.state = "offline";
  else if (a.container === "running") out.state = info ? "online" : "starting";
  else if (a.container === "created" || a.container === "restarting") out.state = "starting";
  else out.state = a.exit && a.exit !== "0" ? "error" : "offline";
  if (out.state === "online") {
    out.online = String(info.playerslist || "").split(";").filter(Boolean);
    out.max = +info.maxplayers || 0;
    out.map = (/^\/levels\/([^/]+)\//.exec(info.map || "") || [])[1] || "";
  }
  return out;
}

module.exports = { MAPS, MODS, MOD, PORT, read, visible, merge, toml, write, mods, log, state };
