/* Configurable fakes for popup/options testing. Set localStorage flags before load:
 * shim-tab-url, shim-probe ("1" = tab is Canvas), shim-grant ("0" = user denies prompt). */
window.__calls = [];
const log = (...a) => window.__calls.push(a.map((x) => (typeof x === "object" ? JSON.stringify(x) : String(x))).join(" "));
const granted = new Set(JSON.parse(localStorage.getItem("shim-granted") || "[]"));
chrome.permissions = {
  request: async ({ origins }) => { log("permissions.request", origins); if (localStorage.getItem("shim-grant") === "0") return false; origins.forEach((o) => granted.add(o)); localStorage.setItem("shim-granted", JSON.stringify([...granted])); return true; },
  remove: async ({ origins }) => { log("permissions.remove", origins); origins.forEach((o) => granted.delete(o)); localStorage.setItem("shim-granted", JSON.stringify([...granted])); return true; },
  contains: async ({ origins }) => origins.every((o) => granted.has(o)),
};
chrome.tabs = {
  query: async () => [{ id: 1, url: localStorage.getItem("shim-tab-url") || "https://www.google.com/" }],
  sendMessage: async () => { throw new Error("no content script"); },
  reload: (id) => log("tabs.reload", id),
  create: ({ url }) => log("tabs.create", url),
};
chrome.scripting = { executeScript: async () => { log("scripting.executeScript"); return [{ result: localStorage.getItem("shim-probe") === "1" }]; } };
chrome.runtime.openOptionsPage = () => log("openOptionsPage");
const _send = chrome.runtime.sendMessage;
chrome.runtime.sendMessage = async (m) => { log("runtime.sendMessage", m); return _send(m); };
window.close = () => log("window.close");
