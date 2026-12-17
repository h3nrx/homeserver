"use strict";
// Local administrator only. Changing the password keeps an enrolled factor.
const auth = require("./auth.js");
async function main() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const password = Buffer.concat(chunks).toString("utf8");
  if (Array.from(password).length < 12 || password.length > 256) {
    throw new Error("Use a password with 12 to 256 characters.");
  }
  let previous;
  try { previous = auth.read(); }
  catch (e) { if (e.code !== "ENOENT") throw e; }
  auth.commit(previous, { ...previous, ...await auth.newPassword(password) });
}
main().catch(() => {
  console.error("Password could not be saved. Check its length and panel-data permissions.");
  process.exitCode = 1;
});
