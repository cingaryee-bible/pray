"use strict";

// One atomic encrypted snapshot. Existing per-prayer records stay in place until
// the user opts in and the new snapshot has been encrypted and verified.
const vault = (() => {
  const name = "amen:journal:v1";
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let key, snapshot, entries, hiddenDraft;
  let revision = 0;
  const random = length => crypto.getRandomValues(new Uint8Array(length));
  function encode(bytes) {
    let s = "";
    for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(s);
  }
  const decode = value => Uint8Array.from(atob(value), ch => ch.charCodeAt(0));
  async function derive(password, salt) {
    const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: decode(salt), hash: "SHA-256", iterations: 600000 },
      material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function seal(value, secret, salt, format) {
    const iv = random(12);
    const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: encoder.encode(format) },
      secret, encoder.encode(JSON.stringify(value)));
    return { format, salt, iv: encode(iv), data: encode(new Uint8Array(encrypted)) };
  }
  async function open(box, secret, format) {
    if (box.format !== format || decode(box.iv).length !== 12 || decode(box.salt).length !== 16) throw Error("Invalid envelope");
    const bytes = await crypto.subtle.decrypt({ name: "AES-GCM", iv: decode(box.iv), additionalData: encoder.encode(format) },
      secret, decode(box.data));
    return JSON.parse(decoder.decode(bytes));
  }

  const get = () => localStorage.getItem(name);
  const check = (raw, version) => {
    if (raw !== get() || version !== revision) throw Error("Journal changed");
  };
  function protectedMode() {
    const raw = get();
    return raw !== null && JSON.parse(raw).format !== "amen-plain-v1";
  }
  function locked() {
    return protectedMode() && (!key || snapshot !== get());
  }
  function lock(draft) {
    // Keep unsent text only for this tab, encrypted under its previous key.
    if (key && draft) {
      hiddenDraft = seal(draft, key, JSON.parse(snapshot).salt, "amen-draft-v1").catch(() => null);
    }
    revision++;
    key = snapshot = entries = undefined;
  }
  function read() {
    const raw = get();
    if (raw === null) return readLegacy();
    if (raw === snapshot && key) return entries.slice();
    const box = JSON.parse(raw);
    if (box.format !== "amen-plain-v1") throw Error("Locked");
    return box.prayers;
  }
  async function unlock(password) {
    const raw = get(), version = revision;
    const box = JSON.parse(raw);
    const secret = await derive(password, box.salt);
    const prayers = await open(box, secret, name);
    const boxDraft = await hiddenDraft;
    const draft = boxDraft ? await open(boxDraft, secret, "amen-draft-v1").catch(() => null) : null;
    check(raw, version);
    hiddenDraft = undefined;
    key = secret;
    snapshot = raw;
    entries = prayers;
    return draft;
  }
  function exclusive(task) {
    return navigator.locks ? navigator.locks.request(name, task) : Promise.resolve().then(task);
  }
  function configure(oldPassword, password) {
    return exclusive(async () => {
      const raw = get(), version = revision;
      if (locked()) throw Error("Locked");
      if (protectedMode()) {
        const box = JSON.parse(raw);
        await open(box, await derive(oldPassword, box.salt), name);
      } else if (!password || oldPassword) throw Error("Unexpected mode");
      check(raw, version);
      const prayers = read();
      const legacy = raw === null ? prayerStorageKeys(localStorage) : [];
      if (legacy.length && legacy.length !== prayers.length) throw Error("Incomplete journal");
      let next, secret;
      if (password) {
        const salt = encode(random(16));
        secret = await derive(password, salt);
        const box = await seal(prayers, secret, salt, name);
        if (JSON.stringify(await open(box, secret, name)) !== JSON.stringify(prayers)) throw Error("Verification failed");
        next = JSON.stringify(box);
      } else {
        next = JSON.stringify({ format: "amen-plain-v1", prayers });
      }
      check(raw, version);
      if (raw === null && JSON.stringify(readLegacy()) !== JSON.stringify(prayers)) throw Error("Journal changed");
      localStorage.setItem(name, next);
      for (const id of legacy) localStorage.removeItem(id);
      key = secret;
      snapshot = next;
      entries = prayers;
      revision++;
    });
  }

  // The callback receives the latest data under a cross-tab write lock.
  function change(edit) {
    return exclusive(async () => {
      const raw = get(), version = revision;
      const records = new Map(read().map(entry => [entry.id, entry]));
      const before = new Map(records);
      const result = edit(records);
      const prayers = Array.from(records.values());
      if (raw === null) {
        const previous = new Map();
        try {
          for (const [id, entry] of records) {
            if (entry === before.get(id)) continue;
            const path = storagePrefix + id;
            previous.set(path, localStorage.getItem(path));
            localStorage.setItem(path, JSON.stringify(entry));
          }
          for (const id of before.keys()) if (!records.has(id)) localStorage.removeItem(storagePrefix + id);
        } catch (error) {
          for (const [path, value] of previous) {
            if (value === null) localStorage.removeItem(path);
            else localStorage.setItem(path, value);
          }
          throw error;
        }
      } else {
        const box = protectedMode() ? await seal(prayers, key, JSON.parse(raw).salt, name) : { format: "amen-plain-v1", prayers };
        check(raw, version);
        const next = JSON.stringify(box);
        localStorage.setItem(name, next);
        entries = prayers;
        snapshot = next;
      }
      return result;
    });
  }
  const backup = "amen-encrypted-backup-v1";
  async function exportData(payload) {
    if (!protectedMode()) return payload;
    const raw = get(), version = revision;
    if (locked()) throw Error("Locked");
    const box = await seal(payload, key, JSON.parse(raw).salt, backup);
    check(raw, version);
    return box;
  }
  async function importData(box, password) {
    return open(box, await derive(password, box.salt), backup);
  }
  return { name, backup, protectedMode, locked, lock, read, unlock, configure, change, exportData, importData,
    get revision() { return revision; } };
})();
