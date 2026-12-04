// Browser side of the AI credits (see lib/ai-budget.js): a random id kept on
// this device is sent with every AI request, so the server can count usage.
const KEY = "ahayo-device-id";

export function getDeviceId() {
  try {
    let id = localStorage.getItem(KEY);
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(id || "")) {
      const bytes = new Uint8Array(18);
      crypto.getRandomValues(bytes);
      id = Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 32);
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return ""; // storage blocked: the server falls back to counting by network address
  }
}

// fetch() for the app's own AI routes, with the device id attached.
export function aiFetch(url, init = {}) {
  const id = getDeviceId();
  return fetch(url, {
    ...init,
    headers: { ...(init.headers || {}), ...(id ? { "x-device-id": id } : {}) },
  });
}
