"use strict";

const prayerUI = window.amenLanguage.ui;
const storagePrefix = "jingyu:prayer:";
const backupFormat = "jingyu-prayer-backup";
const chatScroll = document.querySelector("#chat-scroll");
const emptyDate = document.querySelector("#empty-date");
const welcome = document.querySelector("#welcome");
const prayers = document.querySelector("#prayers");
const form = document.querySelector("#composer-form");
const input = document.querySelector("#prayer-text");
const replyBar = document.querySelector("#letter-reply");
const replyPreview = document.querySelector("#reply-preview");
let pendingReply;
const send = document.querySelector("#send");
const note = document.querySelector("#compose-note");
const error = document.querySelector("#compose-error");
const announcement = document.querySelector("#announcement");
const menuButton = document.querySelector("#menu-button");
const settingsDialog = document.querySelector("#settings-dialog");
const homeScreenDialog = document.querySelector("#home-screen-dialog");
const backupDialog = document.querySelector("#backup-dialog");
const backupFile = document.querySelector("#backup-file");
const exportButton = document.querySelector("#export-button");
const importButton = document.querySelector("#import-button");
const backupFeedback = document.querySelector("#backup-feedback");
const clearPrayersButton = document.querySelector("#clear-prayers-button");
const clearPrayersDialog = document.querySelector("#clear-prayers-dialog");
const prayerDialog = document.querySelector("#prayer-dialog");
const prayerTitle = document.querySelector("#prayer-title");
const prayerPreview = document.querySelector("#prayer-preview");
const prayerFeedback = document.querySelector("#prayer-feedback");
const prayerOptions = document.querySelector("#prayer-options");
const editForm = document.querySelector("#edit-form");
const editText = document.querySelector("#edit-text");
const saveEdit = document.querySelector("#save-edit");
const deleteForm = document.querySelector("#delete-form");
const desktopKeyboard = window.matchMedia("(hover: hover) and (pointer: fine)");
const thaiUI = window.amenLanguage.isThai;
const thaiDate = new Intl.DateTimeFormat("th-TH", { dateStyle: "long" });
const japaneseUI = window.amenLanguage.isJapanese;
const japaneseDate = new Intl.DateTimeFormat("ja-JP", { dateStyle: "long" });
const koreanUI = window.amenLanguage.isKorean;
const koreanDate = new Intl.DateTimeFormat("ko-KR", { dateStyle: "long" });
const englishUI = window.amenLanguage.isEnglish;
const dateOptions = { year: "numeric", month: "long", day: "numeric" };
const chineseDate = new Intl.DateTimeFormat("zh-Hant-HK", dateOptions);
const englishDate = new Intl.DateTimeFormat("en-GB", dateOptions);
const dateFormat = { format: date => (thaiUI() ? thaiDate : japaneseUI() ? japaneseDate : koreanUI() ? koreanDate : englishUI() ? englishDate : chineseDate).format(date) };
const timeFormat = new Intl.DateTimeFormat("zh-Hant-HK", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
let activePrayer;

function showStorageError() {
  error.textContent = prayerUI("此瀏覽器暫時無法儲存禱告。你寫下的文字仍在輸入框。");
  error.hidden = false;
  note.hidden = true;
}

function clearStorageError() {
  error.hidden = true;
  note.hidden = false;
}

function validTimestamp(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 8.64e15;
}

function validReply(reply) {
  return typeof reply?.reference === "string" && reply.reference.length <= 60 &&
    typeof reply.message === "string" && reply.message.length <= 500;
}

function validPrayer(entry) {
  return typeof entry?.text === "string" && Boolean(entry.text.trim()) && validTimestamp(entry.createdAt) &&
    (entry.editedAt === undefined || (validTimestamp(entry.editedAt) && entry.editedAt >= entry.createdAt));
}

function validPrayerId(id) {
  return typeof id === "string" && /^[a-z\d-]{1,80}$/i.test(id);
}

function prayerStorageKeys(storage) {
  const keys = [];
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (key?.startsWith(storagePrefix)) keys.push(key);
  }
  return keys;
}

function readLegacy() {
  const storage = window.localStorage;
  const entries = [];
  for (const key of prayerStorageKeys(storage)) {
    try {
      const id = key.slice(storagePrefix.length);
      const entry = JSON.parse(storage.getItem(key));
      if (!validPrayerId(id) || !validPrayer(entry)) continue;
      const { text, createdAt, editedAt } = entry;
      const record = { id, text, createdAt, editedAt, favorite: entry.favorite === true };
      if (validReply(entry.replyTo)) record.replyTo = entry.replyTo;
      entries.push(record);
    } catch {
      // A malformed record should not prevent other prayers from loading.
    }
  }
  return entries.sort((first, second) => first.createdAt - second.createdAt || first.id.localeCompare(second.id));
}

function readPrayers() {
  return vault.read().sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
}

function changePrayer(original, updated) {
  return vault.change(records => {
    const entry = records.get(original.id);
    if (!entry || entry.text !== original.text || entry.createdAt !== original.createdAt ||
        entry.editedAt !== original.editedAt || !!entry.favorite !== !!original.favorite) {
      throw Error("Changed");
    }
    if (updated) records.set(original.id, updated);
    else records.delete(original.id);
  });
}

function displayDate(date, today, yesterday) {
  if (date.toDateString() === today.toDateString()) return prayerUI("今日");
  if (date.toDateString() === yesterday.toDateString()) return prayerUI("昨日");
  return dateFormat.format(date);
}

function letterQuote(reply) {
  const quote = document.createElement("blockquote");
  quote.className = "letter-quote";
  const title = document.createElement("strong");
  title.textContent = prayerUI("回覆 · ") + reply.reference;
  const message = document.createElement("span");
  message.textContent = reply.message;
  quote.append(title, message);
  return quote;
}

function setReply(reply) {
  pendingReply = reply;
  replyBar.hidden = !reply;
  replyPreview.replaceChildren();
  if (reply) {
    replyPreview.append(letterQuote(reply));
    input.setAttribute("aria-describedby", "reply-preview");
  } else {
    input.removeAttribute("aria-describedby");
  }
}

function composeReply(reply) {
  setReply(reply);
  input.focus({ preventScroll: true });
  input.setSelectionRange(input.value.length, input.value.length);
  input.scrollTop = input.scrollHeight;
  scrollToLatest();
}

document.querySelector("#cancel-reply").addEventListener("click", () => {
  setReply();
  input.focus({ preventScroll: true });
});

function prayerBubble(entry, date) {
  const row = document.createElement("li");
  row.className = "prayer-row";
  const options = document.createElement("button");
  options.type = "button";
  options.className = "message-action";
  options.dataset.prayerId = entry.id;
  options.setAttribute("aria-label", prayerUI("禱告選項"));
  options.setAttribute("aria-haspopup", "dialog");
  options.innerHTML = '<svg aria-hidden="true"><use href="#icon-more"/></svg>';
  options.addEventListener("click", () => openPrayerOptions(entry));

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  if (validReply(entry.replyTo)) bubble.append(letterQuote(entry.replyTo));
  const content = document.createElement("p");
  content.className = "bubble-text";
  content.textContent = entry.text;

  const meta = document.createElement("div");
  meta.className = "bubble-meta";
  const time = document.createElement("time");
  time.dateTime = date.toISOString();
  time.textContent = timeFormat.format(date);
  const read = document.createElement("span");
  read.className = "read";
  read.title = prayerUI("已讀 · 禱告已記下");
  read.setAttribute("role", "img");
  read.setAttribute("aria-label", prayerUI("已讀，禱告已記下"));
  read.innerHTML = '<svg aria-hidden="true"><use href="#icon-read"/></svg>';

  if (entry.favorite) {
    const star = document.createElement("span");
    star.className = "favorite-star";
    star.setAttribute("role", "img");
    star.setAttribute("aria-label", prayerUI("已收藏"));
    star.textContent = "★";
    meta.append(star);
  }
  if (entry.editedAt !== undefined) {
    const edited = document.createElement("span");
    edited.textContent = prayerUI("已編輯");
    meta.append(edited);
  }
  meta.append(time, read);
  bubble.append(content, meta);
  row.append(options, bubble);
  return row;
}

function scrollToLatest() {
  chatScroll.scrollTop = chatScroll.scrollHeight;
}

function isNearLatest() {
  return chatScroll.scrollHeight - chatScroll.scrollTop - chatScroll.clientHeight < 24;
}

function renderPrayers(entries, keepLatestInView) {
  const fragment = document.createDocumentFragment();
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  let previousDay = "";

  for (const entry of entries) {
    const date = new Date(entry.createdAt);
    const day = date.toDateString();
    if (day !== previousDay) {
      const divider = document.createElement("li");
      divider.className = "date-divider";
      divider.textContent = displayDate(date, today, yesterday);
      fragment.append(divider);
      previousDay = day;
    }
    fragment.append(prayerBubble(entry, date));
  }

  const hasPrayers = entries.length > 0;
  const scrollTop = chatScroll.scrollTop;
  prayers.replaceChildren(fragment);
  prayers.hidden = !hasPrayers;
  emptyDate.hidden = hasPrayers;
  welcome.hidden = hasPrayers;
  if (keepLatestInView) scrollToLatest();
  else chatScroll.scrollTop = scrollTop;
}

function updateComposer() {
  const nearLatest = isNearLatest();
  input.style.height = "auto";
  input.style.height = `${input.scrollHeight + 2}px`;
  send.disabled = !input.value.trim();
  if (nearLatest) scrollToLatest();
}

function refreshPrayers(keepLatestInView) {
  try {
    renderPrayers(readPrayers(), keepLatestInView);
  } catch {
    // The composer can still be used. A save attempt will explain the error.
  }
}

document.addEventListener("amen-language-change", () => {
  if (!vault.locked()) refreshPrayers(isNearLatest());
  if (pendingReply) setReply(pendingReply);
  if (!error.hidden) showStorageError();
});

function announce(message) {
  announcement.replaceChildren(document.createTextNode(prayerUI(message)));
}

function setFeedback(target, message = "", isError = false) {
  target.textContent = prayerUI(message);
  target.toggleAttribute("data-error", isError);
}

function showPrayerPanel(panel, title) {
  prayerTitle.textContent = prayerUI(title);
  prayerOptions.hidden = panel !== prayerOptions;
  editForm.hidden = panel !== editForm;
  deleteForm.hidden = panel !== deleteForm;
  prayerPreview.hidden = panel === editForm;
  setFeedback(prayerFeedback);
}

function openPrayerOptions(entry) {
  activePrayer = entry;
  document.querySelector("#favorite-toggle").textContent = prayerUI(entry.favorite ? "取消收藏" : "收藏禱告");
  prayerPreview.textContent = entry.text;
  showPrayerPanel(prayerOptions, "禱告選項");
  prayerDialog.showModal();
}

document.querySelector("#favorite-toggle").addEventListener("click", async event => {
  const button = event.currentTarget;
  const entry = activePrayer;
  button.disabled = true;
  try {
    await changePrayer(entry, { ...entry, favorite: !entry.favorite });
    finishPrayerUpdate(entry.favorite ? "已取消收藏。" : "已收藏禱告。", entry.id);
  } catch {
    setFeedback(prayerFeedback, "未能更新收藏，請關閉後再試。", true);
  } finally {
    button.disabled = false;
  }
});

function finishPrayerUpdate(message, focusId) {
  prayerDialog.close();
  refreshPrayers(isNearLatest());
  const nextFocus = focusId && prayers.querySelector(`[data-prayer-id="${focusId}"]`);
  (nextFocus || chatScroll).focus({ preventScroll: true });
  announce(message);
}

document.querySelector("#edit-button").addEventListener("click", () => {
  showPrayerPanel(editForm, "編輯禱告");
  editText.value = activePrayer.text;
  saveEdit.disabled = false;
  editText.focus();
  editText.setSelectionRange(editText.value.length, editText.value.length);
});

document.querySelector("#delete-button").addEventListener("click", () => {
  showPrayerPanel(deleteForm, "刪除禱告");
  deleteForm.querySelector("[data-return-to-options]").focus();
});

for (const cancel of prayerDialog.querySelectorAll("[data-return-to-options]")) {
  cancel.addEventListener("click", () => {
    const previousAction = cancel.form === editForm ? "#edit-button" : "#delete-button";
    showPrayerPanel(prayerOptions, "禱告選項");
    prayerDialog.querySelector(previousAction).focus();
  });
}

editText.addEventListener("input", () => {
  saveEdit.disabled = !editText.value.trim();
});

editForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = editText.value.trim();
  if (!text) return;
  try {
    const entry = activePrayer;
    if (!entry) return;
    if (text === entry.text) {
      prayerDialog.close();
      return;
    }
    const editedAt = Math.max(Date.now(), entry.createdAt, entry.editedAt ?? 0);
    await changePrayer(entry, { ...entry, text, editedAt });
  } catch {
    setFeedback(prayerFeedback, "暫時無法儲存修改。你寫下的文字仍在輸入框。", true);
    return;
  }
  finishPrayerUpdate("禱告已更新。", activePrayer.id);
});

deleteForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const entry = activePrayer;
    if (!entry) return;
    await changePrayer(entry);
  } catch {
    setFeedback(prayerFeedback, "暫時無法刪除這段禱告。", true);
    return;
  }
  finishPrayerUpdate("禱告已刪除。");
});

function readBackup(contents) {
  const backup = JSON.parse(contents);
  if (backup?.format !== backupFormat || ![1, 2].includes(backup.version) || !Array.isArray(backup.prayers)) {
    throw new Error("Unsupported backup format");
  }
  const ids = new Set();
  for (const entry of backup.prayers) {
    if (!validPrayer(entry) || !validPrayerId(entry.id) || ids.has(entry.id)) {
      throw new Error("Invalid prayer record");
    }
    ids.add(entry.id);
  }
  return backup;
}

function mergeBackup(entries) {
  return vault.change(records => {
    const added = new Map();
    for (const { id, text, createdAt, editedAt, favorite, replyTo } of entries) {
      if (records.has(id)) continue;
      const entry = { id, text, createdAt, editedAt, favorite: favorite === true };
      if (validReply(replyTo)) entry.replyTo = { reference: replyTo.reference, message: replyTo.message };
      records.set(id, entry);
      added.set(id, JSON.stringify(entry));
    }
    return added;
  });
}

function undoAddedPrayers(added) {
  return vault.change(records => {
    for (const [id, value] of added) {
      if (JSON.stringify(records.get(id)) === value) records.delete(id);
    }
  });
}

function setBackupBusy(busy) {
  exportButton.disabled = importButton.disabled = clearPrayersButton.disabled = busy;
}

document.querySelector("#backup-button").addEventListener("click", () => {
  settingsDialog.close();
  setFeedback(backupFeedback);
  document.querySelector("#backup-protection").textContent = vault.protectedMode()
    ? window.amenLanguage.t("encryptedBackup") : prayerUI("新備份未加密。想加密備份，請先開啟私隱保護。");
  backupDialog.showModal();
});

menuButton.addEventListener("click", () => {
  settingsDialog.showModal();
});

const shareDialog = document.querySelector("#share-dialog");
const shareLanguage = document.querySelector("#share-language");
const shareUrl = document.querySelector("#share-url");
const shareFeedback = document.querySelector("#share-feedback");
const copyLink = document.querySelector("#copy-link");
for (const option of document.querySelector("#language").options) {
  shareLanguage.append(option.cloneNode(true));
}

function updateShareLink() {
  shareUrl.textContent = window.amenLanguage.shareUrl(shareLanguage.value);
  shareFeedback.textContent = "";
  copyLink.disabled = !shareUrl.textContent;
}

document.querySelector("#share-button").addEventListener("click", () => {
  shareLanguage.value = document.documentElement.lang;
  updateShareLink();
  shareDialog.showModal();
});
shareLanguage.addEventListener("change", updateShareLink);

copyLink.addEventListener("click", async () => {
  const url = shareUrl.textContent;
  try {
    await navigator.clipboard.writeText(url);
    if (shareDialog.open && url === shareUrl.textContent) {
      shareFeedback.textContent = prayerUI("已複製連結");
    }
  } catch {
    if (!shareDialog.open || url !== shareUrl.textContent) return;
    window.getSelection()?.selectAllChildren(shareUrl);
    shareFeedback.textContent = prayerUI("請手動複製上方的連結。");
  }
});

document.querySelector("#home-screen-button").addEventListener("click", () => {
  settingsDialog.close();
  homeScreenDialog.showModal();
});

homeScreenDialog.addEventListener("close", () => {
  menuButton.focus({ preventScroll: true });
});

backupDialog.addEventListener("close", () => {
  menuButton.focus({ preventScroll: true });
});

clearPrayersButton.addEventListener("click", () => {
  setFeedback(backupFeedback);
  clearPrayersDialog.showModal();
});

document.querySelector("#cancel-clear-prayers").addEventListener("click", () => {
  clearPrayersDialog.close();
});

document.querySelector("#clear-prayers-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  clearPrayersDialog.close();
  try {
    await vault.change(records => records.clear());
    setFeedback(backupFeedback, "已清除所有禱告記錄。");
  } catch {
    setFeedback(backupFeedback, "未能清除所有禱告記錄。請再試一次。", true);
  }
  refreshPrayers(true);
});

exportButton.addEventListener("click", async () => {
  setBackupBusy(true);
  setFeedback(backupFeedback, "正在準備備份⋯");
  try {
    const version = vault.revision;
    const prayers = readPrayers();
    const appearance = await window.amenAppearanceBackup.capture();
    const exportedAt = new Date();
    const payload = { format: backupFormat, version: 2, exportedAt: exportedAt.toISOString(), prayers, appearance };
    if (version !== vault.revision) throw Error("Session changed");
    const data = await vault.exportData(payload);
    const file = new Blob([JSON.stringify(data)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    const day = new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit" }).format(exportedAt);
    link.href = url;
    link.download = thaiUI() ? `สำรองคำอธิษฐาน-${day}.json` : japaneseUI() ? `祈りのポスト-バックアップ-${day}.json` : koreanUI() ? `기도우체통-백업-${day}.json` : englishUI() ? `Prayer-Mailbox-backup-${day}.json` : prayerUI(`禱告信箱-備份-${day}.json`);
    document.body.append(link);
    link.click();
    journal.backedUp();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    const contents = thaiUI()
      ? `สำรองข้อมูลแล้ว ทั้งคำอธิษฐาน ${prayers.length} รายการและการตั้งค่าหน้าจอ${appearance.photo ? " รวมถึงรูปพื้นหลัง" : ""} โปรดดูไฟล์ในรายการดาวน์โหลดของเบราว์เซอร์`
      : japaneseUI()
      ? `祈り${prayers.length}件と表示設定${appearance.photo ? "、背景写真" : ""}をバックアップしました。ブラウザのダウンロード一覧をご確認ください。`
      : koreanUI()
      ? `기도 ${prayers.length}건과 화면 설정${appearance.photo ? ", 배경 사진" : ""}을 백업했어요. 브라우저의 다운로드 목록을 확인해 주세요.`
      : englishUI()
      ? `Backed up ${prayers.length} ${prayers.length === 1 ? "prayer" : "prayers"} and your appearance settings${appearance.photo ? ", including your background photo" : ""}. Check your browser’s downloads.`
      : `已備份 ${prayers.length} 段禱告、外觀${appearance.photo ? "及背景相片" : ""}。請查看瀏覽器下載。`;
    setFeedback(backupFeedback, contents);
  } catch {
    setFeedback(backupFeedback, "暫時無法匯出備份。", true);
  } finally {
    setBackupBusy(false);
  }
});

importButton.addEventListener("click", () => backupFile.click());
backupFile.addEventListener("change", async () => {
  const file = backupFile.files[0];
  backupFile.value = "";
  if (!file) return;
  // On mobile the system file picker can hide the tab and trigger auto-lock.
  if (vault.locked()) {
    await new Promise(resolve => document.addEventListener("amen-unlocked", resolve, { once: true }));
    if (vault.locked()) return;
    document.querySelector("#backup-button").click();
  }
  const revision = vault.revision;
  setBackupBusy(true);
  setFeedback(backupFeedback, "正在讀取備份⋯");
  let added;
  try {
    let backup;
    let appearance;
    try {
      const raw = await file.text();
      if (revision !== vault.revision) return;
      const box = JSON.parse(raw);
      if (box?.format === vault.backup) {
        const decoded = await journal.openBackup(box);
        if (!decoded) { setFeedback(backupFeedback, "已取消匯入。"); return; }
        backup = readBackup(JSON.stringify(decoded));
      } else {
        backup = readBackup(raw);
      }
      if (backup.version === 2) appearance = await window.amenAppearanceBackup.decode(backup.appearance);
    } catch {
      setFeedback(backupFeedback, "無法讀取這份禱告備份。請選擇由「禱告信箱」或舊版網站匯出的 JSON 檔。", true);
      return;
    }
    if (revision !== vault.revision) return;
    added = await mergeBackup(backup.prayers);
    if (appearance) await window.amenAppearanceBackup.restore(appearance);
    const skipped = backup.prayers.length - added.size;
    refreshPrayers(true);
    const prayerMessage = thaiUI()
      ? `นำเข้าคำอธิษฐานแล้ว ${added.size} รายการ` + (skipped ? ` ข้ามรายการที่ซ้ำกัน ${skipped} รายการ` : "")
      : japaneseUI()
      ? `祈りを${added.size}件読み込みました。` + (skipped ? `重複する${skipped}件はスキップしました。` : "")
      : koreanUI()
      ? `기도 ${added.size}건을 불러왔어요.` + (skipped ? ` 중복된 기도 ${skipped}건은 건너뛰었어요.` : "")
      : englishUI()
      ? `Imported ${added.size} ${added.size === 1 ? "prayer" : "prayers"}.` + (skipped ? ` Skipped ${skipped} existing ${skipped === 1 ? "entry" : "entries"}.` : "")
      : skipped ? `已匯入 ${added.size} 段禱告，略過 ${skipped} 段已有的記錄。` : `已匯入 ${added.size} 段禱告。`;
    const appearanceMessage = appearance && thaiUI()
      ? ` กู้คืนการตั้งค่าหน้าจอ${appearance.photo ? "และรูปพื้นหลัง" : ""}แล้ว`
      : appearance && japaneseUI()
      ? `表示設定${appearance.photo ? "と背景写真" : ""}を復元しました。`
      : appearance && koreanUI()
      ? ` 화면 설정${appearance.photo ? "과 배경 사진" : ""}을 복원했어요.`
      : appearance && englishUI()
      ? ` Restored your appearance settings${appearance.photo ? " and background photo" : ""}.`
      : appearance ? `已還原外觀${appearance.photo ? "及背景相片" : ""}。` : "";
    setFeedback(backupFeedback, `${prayerMessage}${appearanceMessage}`);
  } catch {
    if (added) {
      try { await undoAddedPrayers(added); }
      catch { setFeedback(backupFeedback, "外觀未能還原，請檢查已匯入的禱告。", true); return; }
    }
    refreshPrayers(true);
    setFeedback(backupFeedback, "暫時無法匯入。請確認瀏覽器仍有可用的儲存空間。", true);
  } finally {
    setBackupBusy(false);
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (input.readOnly) return;
  const text = input.value.trim();
  if (!text) return;

  const createdAt = Date.now();
  const id = window.crypto?.randomUUID?.() ?? `${createdAt}-${Math.random().toString(36).slice(2)}`;
  try {
    input.readOnly = true;
    const entry = { id, text, createdAt, favorite: false };
    if (pendingReply) entry.replyTo = pendingReply;
    await vault.change(records => records.set(id, entry));
  } catch {
    showStorageError();
    return;
  } finally {
    input.readOnly = false;
  }

  refreshPrayers(true);
  clearStorageError();
  // Keep the keyboard active for the next prayer, including when tapping Send.
  input.focus({ preventScroll: true });
  input.value = "";
  setReply();
  updateComposer();
  scrollToLatest();
  announce("禱告已記下，並顯示雙藍剔。");
});

input.addEventListener("input", updateComposer);
input.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.shiftKey || event.isComposing || event.keyCode === 229 || !desktopKeyboard.matches) return;
  event.preventDefault();
  if (!send.disabled) form.requestSubmit();
});

document.querySelector("#starter").addEventListener("click", () => {
  if (!input.value.trim()) {
    const name = document.querySelector("#recipient").textContent;
    input.value = englishUI() || koreanUI() || japaneseUI() || thaiUI() ? window.amenRecipient.greeting() + "\n" : prayerUI(`親愛的${name}，\n`);
  }
  updateComposer();
  input.focus({ preventScroll: true });
  input.setSelectionRange(input.value.length, input.value.length);
});

note.addEventListener("click", () => {
  document.querySelector("#privacy-dialog").showModal();
});

window.addEventListener("storage", (event) => {
  if (event.key === vault.name || event.key === null) {
    journal.sync();
    return;
  }
  if (event.key?.startsWith(storagePrefix)) {
    refreshPrayers(isNearLatest());
  }
});

// A restored tab can reset the timeline after the first render, even when
// the viewport size is unchanged. Follow the bottom until the user takes over.
function trackChatOpening() {
  let following = false;
  let frame = 0;

  function stop() {
    following = false;
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function align() {
    frame = 0;
    if (!following || document.hidden || document.documentElement.hasAttribute("data-locked")) return;
    if (chatScroll.scrollHeight - chatScroll.clientHeight - chatScroll.scrollTop > 1) scrollToLatest();
  }

  function schedule() {
    if (following && !frame) frame = requestAnimationFrame(align);
  }

  function openLatest() {
    stop();
    if (document.hidden || document.documentElement.hasAttribute("data-locked")) return;
    following = true;
    align();
    schedule();
  }

  // Cancel before a gesture, keyboard navigation or a link to a favorite.
  for (const type of ["pointerdown", "touchstart", "wheel", "keydown", "click"]) {
    document.addEventListener(type, stop, { capture: true, passive: true });
  }
  window.addEventListener("pagehide", stop);
  window.addEventListener("pageshow", event => {
    if (event.persisted) openLatest();
    else schedule();
  });
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : openLatest());
  document.addEventListener("amen-unlocked", openLatest);
  chatScroll.addEventListener("scroll", schedule, { passive: true });
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(schedule);
    observer.observe(chatScroll);
    observer.observe(prayers, { box: "border-box" });
  }
  openLatest();
}

function trackChatViewport() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const root = document.documentElement;
  let frame = 0;
  let settleTimers = [];
  let lastHeight = 0;
  let lastTop = 0;
  let restingHeight = 0;
  let lastWidth = 0;
  let pendingJump = false;
  let fullHeightSince = 0;
  let focusWatch;

  function measure() {
    frame = 0;
    // Some touch browsers ignore the viewport tag and fit a desktop canvas
    // (usually 980px) onto a phone. Only compensate at full-page fit.
    // A narrower visual viewport means the user is zooming in or panning.
    const scale = viewport.scale;
    const fullWidth = Math.abs(viewport.width - window.innerWidth) < 2;
    const shortSide = Math.min(viewport.width, viewport.height) * scale;
    const fitPhone = fullWidth && navigator.maxTouchPoints > 0 &&
      window.innerWidth >= 960 && window.innerWidth <= 1024 &&
      scale > 0 && scale < 1 && shortSide <= 600 && CSS.supports("zoom", "2");
    if (!fullWidth && root.hasAttribute("data-fit-phone")) return;
    if (!fitPhone && Math.abs(scale - 1) > 0.02) return;

    // CSS zoom also scales px heights. Keep all keyboard measurements in
    // the same units as the fitted controls, including after rotation.
    const ratio = fitPhone ? scale : 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(viewport.height * ratio);
    const layoutHeight = Math.round(Math.max(window.innerHeight, root.clientHeight) * ratio);
    if (!Number.isFinite(height) || height < 80) return;
    if (fitPhone) {
      root.style.setProperty("--phone-scale", scale);
    } else if (root.hasAttribute("data-fit-phone")) {
      root.style.removeProperty("--phone-scale");
    }
    root.toggleAttribute("data-fit-phone", fitPhone);
    const editing = document.activeElement === input;
    // Keyboard replacement can report the full screen for several frames.
    // Keep the last usable bounds until that reading persists or focus leaves.
    const closing = editing && root.hasAttribute("data-chat-keyboard") &&
      lastWidth === width && height >= restingHeight - 75;
    if (closing) {
      if (!fullHeightSince) fullHeightSince = performance.now();
      if (performance.now() - fullHeightSince < 140) {
        queueMeasure();
        return;
      }
    } else {
      fullHeightSince = 0;
    }

    // WebKit can report one frame of the closed keyboard while changing IMEs.
    // Read both values again before committing a large discontinuity.
    if (editing && lastHeight && !pendingJump && Math.abs(height - lastHeight) > 80) {
      pendingJump = true;
      queueMeasure();
      return;
    }
    pendingJump = false;
    if (lastWidth !== width) {
      restingHeight = layoutHeight;
      lastWidth = width;
    } else if (!editing) {
      restingHeight = Math.max(restingHeight, layoutHeight);
    }
    const keyboard = editing && Math.max(restingHeight, layoutHeight) - height > 75;
    // A standalone WebKit window can report a keyboard-sized pageTop even
    // when the fixed body is still at the screen origin. Measure the parent,
    // independent of the chat offset, so applying it cannot feed back.
    const panRoom = Math.max(0, layoutHeight - height);
    const top = Math.round(Math.min(panRoom, Math.max(0, -document.body.getBoundingClientRect().top * ratio)));
    if (height === lastHeight && top === lastTop && root.hasAttribute("data-chat-keyboard") === keyboard) return;
    const followLatest = isNearLatest();
    root.style.setProperty("--app-height", height + "px");
    root.style.setProperty("--chat-pan", top + "px");
    root.toggleAttribute("data-chat-keyboard", keyboard);
    root.toggleAttribute("data-compact-chat", height < 310);
    lastHeight = height;
    lastTop = top;
    if (followLatest) scrollToLatest();
  }

  function queueMeasure() {
    if (!frame) frame = requestAnimationFrame(measure);
  }

  function reconcile() {
    queueMeasure();
    // The last resize/scroll can precede the final native keyboard geometry.
    settleTimers.forEach(clearTimeout);
    settleTimers = [100, 300, 650].map(delay => setTimeout(queueMeasure, delay));
  }

  for (const target of [viewport, window]) {
    target.addEventListener("resize", reconcile, { passive: true });
    target.addEventListener("scroll", reconcile, { passive: true });
  }
  window.addEventListener("pageshow", reconcile);
  window.addEventListener("orientationchange", reconcile);
  function watchEditing() {
    clearInterval(focusWatch);
    // Some iOS IME changes finish without a final viewport event.
    if (document.activeElement === input) focusWatch = setInterval(queueMeasure, 180);
    reconcile();
  }
  input.addEventListener("focus", watchEditing);
  input.addEventListener("blur", watchEditing);
  reconcile();
}

// Prevent a drag at either end of the timeline from panning the iOS
// document. Leave native text selection, textarea scrolling and zoom alone.
function containChatDrag() {
  const page = document.querySelector(".page");
  let previousY = 0;
  page.addEventListener("touchstart", event => {
    previousY = event.touches[0].clientY;
  }, { passive: true });
  page.addEventListener("touchmove", event => {
    if (event.touches.length !== 1 || document.activeElement !== input || event.target.closest("textarea")) return;
    const y = event.touches[0].clientY;
    const delta = y - previousY;
    previousY = y;
    if (!delta || !event.cancelable || !window.getSelection().isCollapsed) return;
    const atTop = delta > 0 && chatScroll.scrollTop <= 0;
    const atBottom = delta < 0 && chatScroll.scrollTop + chatScroll.clientHeight >= chatScroll.scrollHeight - 1;
    if (!chatScroll.contains(event.target) || atTop || atBottom) event.preventDefault();
  }, { passive: false });
}

containChatDrag();
trackChatViewport();
updateComposer();
refreshPrayers(true);
trackChatOpening();
