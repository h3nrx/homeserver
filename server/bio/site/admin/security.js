"use strict";

const panelSecurity = (() => {
  const t = (en, de) => UI_LANG === "de" ? de : en;
  let enabled = false;
  let expiration;
  const root = document.querySelector("#v-security");
  const help = document.querySelector("#login-factor");
  const recovery = document.querySelector("#login-recovery");
  const supported = () => window.isSecureContext && window.PublicKeyCredential && navigator.credentials;
  const unsupported = t("Open the HTTPS address in a browser with passkey support.", "Öffne die HTTPS-Adresse in einem Browser mit Passkey-Unterstützung.");
  const cancel = t("Passkey confirmation was cancelled or unavailable.", "Die Passkey-Bestätigung wurde abgebrochen oder ist nicht verfügbar.");

  // Support Safari versions predating PublicKeyCredential.toJSON().
  function decode(value) {
    return Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  }
  function encode(value) {
    return btoa(String.fromCharCode(...new Uint8Array(value))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  async function promptDevice(options, create = false) {
    if (!supported()) throw new Error(unsupported);
    const publicKey = { ...options, challenge: decode(options.challenge) };
    if (create) publicKey.user = { ...options.user, id: decode(options.user.id) };
    else publicKey.allowCredentials = options.allowCredentials.map(item => ({ ...item, id: decode(item.id) }));
    let key;
    try {
      key = await (create ? navigator.credentials.create({ publicKey }) : navigator.credentials.get({ publicKey }));
    } catch { throw new Error(cancel); }
    if (!key) throw new Error(cancel);
    const response = {};
    for (const field of ["clientDataJSON", "attestationObject", "authenticatorData", "signature", "userHandle"]) {
      if (key.response[field]) response[field] = encode(key.response[field]);
    }
    return { type: key.type, id: key.id, rawId: encode(key.rawId), response, clientExtensionResults: key.getClientExtensionResults() };
  }
  async function assertion(action) {
    if (!enabled) return {};
    const options = await api("/api/passkey", { method: "POST", body: { action } });
    return { challenge: options.challenge, assertion: await promptDevice(options) };
  }
  function configure(on, refresh = false) {
    if (refresh && enabled === !!on) return;
    enabled = !!on;
    help.hidden = !enabled;
    recovery.value = "";
    recovery.required = false;
    help.querySelector("details").open = false;
  }
  help.querySelector("details").addEventListener("toggle", e => {
    recovery.required = e.target.open;
    if (!e.target.open) recovery.value = "";
  });
  async function login(password) {
    const recover = enabled && help.querySelector("details").open;
    const second = recover ? { recovery: recovery.value.trim() } : await assertion("login");
    const result = await api("/api/login", { method: "POST", body: { password, ...second } });
    help.querySelector("details").open = false;
    if (result.recovered) {
      configure(false);
      location.hash = "#security";
      toast(t("Recovery successful. Set up a new passkey.", "Wiederherstellung erfolgreich. Richte einen neuen Passkey ein."));
    }
    recovery.value = "";
  }
  function clear() {
    clearTimeout(expiration);
    root.replaceChildren();
  }
  function mount() {
    if (root.childElementCount) return; // keep the form when returning from an iPad system prompt
    const title = t("Security", "Sicherheit");
    const field = (name, label, fresh = false) => `<label class="field">${label}
      <input type="password" class="input" name="${name}" maxlength="256" required
        autocomplete="${fresh ? "new-password" : "current-password"}" ${fresh ? 'minlength="12"' : ""}></label>`;
    const current = field("password", t("Current admin password", "Aktuelles Admin-Passwort"));
    const change = t("Change password", "Passwort ändern");
    const begin = t("Set up passkey", "Passkey einrichten");
    const disable = t("Disable two-factor login", "Zwei-Faktor-Anmeldung deaktivieren");
    root.innerHTML = `
      <div class="panel-head"><div><h1>${title}</h1>
        <p class="sub">${t("Changes sign you out on all devices.", "Nach einer Änderung wirst du auf allen Geräten abgemeldet.")}</p>
      </div></div>
      <div class="sec-grid">
        <form class="card" data-action="password">
          <h2>${change}</h2>
          <p>${t("Use a unique password with 12 to 256 characters.", "Nutze ein eigenes Passwort mit 12 bis 256 Zeichen.")}</p>
          ${current}
          ${field("newPassword", t("New password","Neues Passwort"), true)}
          ${field("repeat", t("Repeat password","Passwort wiederholen"), true)}
          <button type="submit" class="btn primary">${change}</button>
          <output role="alert"></output>
        </form>
        <form class="card" data-action="${enabled ? "disable" : "begin"}">
          <div class="card-head"><h2>${t("Two-factor login", "Zwei-Faktor-Anmeldung")}</h2>
            <span class="pill ${enabled ? "ok" : ""}"><i></i>${enabled ? t("On","Aktiv") : t("Off","Aus")}</span></div>
          <p>${enabled ? t("You confirm your password with a passkey. Disabling it also invalidates the recovery code.", "Du bestätigst dein Passwort mit einem Passkey. Beim Deaktivieren verfällt auch der Wiederherstellungscode.") :
            t("Confirm sign-in with Face ID, Touch ID or your device PIN. Use the same HTTPS address each time.", "Bestätige die Anmeldung mit Face ID, Touch ID oder deinem Gerätecode. Öffne das Panel dafür immer über dieselbe HTTPS-Adresse.")}</p>
          ${current}
          <button type="submit" class="btn ${enabled ? "danger" : ""}">${enabled ? disable : begin}</button>
          <output role="alert">${!supported() ? unsupported : ""}</output>
        </form>
      </div>`;
  }
  function setup(form, result) {
    form.dataset.action = "enable";
    form.innerHTML = `<h2>${t("Save your recovery code", "Wiederherstellungscode sichern")}</h2>
      <p>${t("Keep this one-time code somewhere safe, separate from your iPad. It works with your password if you lose the passkey.", "Bewahre diesen Einmalcode sicher und getrennt vom iPad auf. Falls du den Passkey verlierst, kannst du dich damit und mit deinem Passwort anmelden.")}</p>
      <code>${esc(result.recovery)}</code>
      <label class="sec-check"><input type="checkbox" required>${t("I saved the code.", "Ich habe den Code gesichert.")}</label>
      <p>${t("Confirm on your device within two minutes.", "Bestätige innerhalb von zwei Minuten auf deinem Gerät.")}</p>
      <button type="submit" class="btn primary">${t("Create passkey", "Passkey erstellen")}</button>
      <button type="button" class="btn ghost">${t("Cancel", "Abbrechen")}</button><output role="alert"></output>`;
    form.optionsForCreation = result.options;
    $("button[type=button]", form).onclick = () => { clear(); mount(); };
    expiration = setTimeout(() => {
      if (!form.isConnected) return;
      clear(); mount();
      toast(t("Setup expired. Please start again.", "Einrichtung abgelaufen. Bitte starte erneut."), true);
    }, 120000);
  }
  root.addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.target, action = form.dataset.action;
    const button = $("button[type=submit]", form), error = $("output", form);
    if (button.disabled) return;
    button.disabled = true;
    error.textContent = "";
    const body = { action };
    try {
      if (action === "enable") {
        body.registration = await promptDevice(form.optionsForCreation, true);
      } else {
        body.password = form.elements.password.value;
        if (action === "password") {
          body.newPassword = form.elements.newPassword.value;
          if (body.newPassword !== form.elements.repeat.value) throw new Error(t("Passwords do not match.", "Die Passwörter stimmen nicht überein."));
          if (body.newPassword === body.password) throw new Error(t("Choose a different password.", "Wähle ein anderes Passwort."));
        }
        if (enabled) Object.assign(body, await assertion(action));
      }
      if (!form.isConnected) return;
      const result = await api("/api/security", { method: "POST", body });
      if (action === "begin") {
        if (form.isConnected) setup(form, result);
        return;
      }
      signedOut();
      configure(result.twoFactor);
      $("#login-note").textContent = t("Saved. All devices signed out. Sign in again.", "Gespeichert. Alle Geräte wurden abgemeldet. Melde dich erneut an.");
    } catch (e) {
      error.textContent = window.tr(e.message);
    } finally { button.disabled = false; }
  });
  return { mount, clear, configure, login };
})();
