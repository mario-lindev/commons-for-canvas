/* Connecting a school's Canvas: normalise the address, ask Chrome for access, register scripts.
 * *.instructure.com is granted at install (manifest content_scripts). Any other address,
 * e.g. canvas.myschool.edu, is requested at runtime through optional_host_permissions. */
(function (root) {
  function normalizeHost(input) {
    let s = String(input || "").trim().toLowerCase();
    if (!s) return null;
    if (!/^https?:\/\//.test(s)) s = "https://" + s;
    try {
      const host = new URL(s).hostname;
      return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) ? host : null;
    } catch { return null; }
  }

  const isInstructure = (host) => host === "instructure.com" || host.endsWith(".instructure.com");
  const originFor = (host) => `https://${host}/*`;

  async function hasAccess(host) {
    if (isInstructure(host)) return true;
    return chrome.permissions.contains({ origins: [originFor(host)] });
  }

  /* Must be called straight from a click handler: Chrome only shows the permission prompt
   * during a user gesture, so the request happens before any other await. */
  async function connect(input, { makePrimary = true } = {}) {
    const host = normalizeHost(input);
    if (!host) return { ok: false, error: "Enter your Canvas address, like myschool.instructure.com or canvas.myschool.edu." };
    if (!isInstructure(host)) {
      const granted = await chrome.permissions.request({ origins: [originFor(host)] });
      if (!granted) return { ok: false, error: `Chrome access to ${host} wasn't granted, so Commons can't run there.` };
    }
    const s = await CommonsSettings.getAll();
    const url = `https://${host}/`;
    const patch = {};
    if (makePrimary || !s.canvasUrl) patch.canvasUrl = url;
    if (!isInstructure(host)) patch.customDomains = [...new Set([...(s.customDomains || []), host])];
    await CommonsSettings.set(patch);
    await chrome.runtime.sendMessage({ type: "sync-domains" }).catch(() => {});
    return { ok: true, host, url };
  }

  async function disconnect(host) {
    const s = await CommonsSettings.getAll();
    if (!isInstructure(host)) await chrome.permissions.remove({ origins: [originFor(host)] }).catch(() => {});
    const patch = { customDomains: (s.customDomains || []).filter((d) => d !== host) };
    if (s.canvasUrl && normalizeHost(s.canvasUrl) === host) patch.canvasUrl = "";
    await CommonsSettings.set(patch);
    await chrome.runtime.sendMessage({ type: "sync-domains" }).catch(() => {});
  }

  /* Runs inside a tab (via chrome.scripting, allowed by activeTab) to check whether it is Canvas. */
  function probeIsCanvas() {
    return !!(
      document.querySelector("#application.ic-app, body.ic-app") ||
      (window.ENV && (window.ENV.DOMAIN_ROOT_ACCOUNT_ID || window.ENV.current_user_id)) ||
      document.querySelector('meta[name="apple-itunes-app"][content*="canvas"], link[href*="instructure"], script[src*="instructure"]')
    );
  }

  root.CommonsConnect = { normalizeHost, isInstructure, hasAccess, connect, disconnect, probeIsCanvas };
})(typeof self !== "undefined" ? self : globalThis);
