"use strict";

const journal = (() => {
  const $ = selector => document.querySelector(selector);
  const { t, ui } = window.amenLanguage;
  const recipient = $("#recipient");
  const guide = $("#guide");
  const moods = $("#moods");
  const suggestion = $("#suggestion");
  const use = $("#use-suggestion");
  const favorites = $("#favorites");
  const list = $("#favorite-list");
  const security = $("#security");
  const panel = $("#password-panel");
  const passwordForm = $("#password-form");
  const current = $("#password");
  const next = $("#new-password");
  const confirm = $("#confirm-password");
  const submit = $("#password-submit");
  const feedback = $("#password-error");
  const reminder = $("#reminder");
  const reminderName = "amen:backup-reminder";
  const month = 30 * 86400000;
  let action, pendingImport;

  for (const button of document.querySelectorAll("[data-dismiss]")) {
    button.addEventListener("click", () => button.closest("dialog").close());
  }

  const starters = [
    ["tired", "tiredPrayer"],
    ["sad", "sadPrayer"],
    ["worried", "worriedPrayer"],
    ["speechless", "speechlessPrayer"],
    [null, "thankfulPrayer", "我想感恩"],
    [null, "quietPrayer", "我想靜一靜"],
  ];
  for (const [mood, sentence, sharedLabel] of starters) {
    const button = document.createElement("button");
    button.className = "dialog-secondary";
    if (mood) button.dataset.i18n = mood;
    const updateLabel = () => { button.textContent = mood ? t(mood) : ui(sharedLabel); };
    updateLabel();
    if (!mood) document.addEventListener("amen-language-change", updateLabel);
    button.addEventListener("click", () => {
      for (const other of moods.children) other.setAttribute("aria-pressed", String(button === other));
      const salutation = window.amenLanguage.isThai() ? window.amenRecipient.greeting() + " " : window.amenLanguage.isJapanese()
        ? window.amenRecipient.greeting()
        : recipient.textContent + (window.amenLanguage.isEnglish() || window.amenLanguage.isKorean() ? ", " : "，");
      suggestion.textContent = salutation + t(sentence);
      use.disabled = false;
    });
    moods.append(button);
  }
  for (const button of document.querySelectorAll("[data-guide]")) {
    button.addEventListener("click", () => {
      settingsDialog.close();
      suggestion.textContent = "";
      use.disabled = true;
      use.textContent = input.value.trim() ? ui("加到草稿後面") : t("useSuggestion");
      for (const item of moods.children) item.setAttribute("aria-pressed", "false");
      guide.showModal();
    });
  }
  use.addEventListener("click", () => {
    guide.close();
    input.value += (input.value.trim() ? "\n" : "") + suggestion.textContent + "\n";
    updateComposer();
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
    input.scrollTop = input.scrollHeight;
  });

  $("#favorites-button").addEventListener("click", () => {
    settingsDialog.close();
    list.replaceChildren();
    for (const entry of readPrayers().reverse()) {
      if (!entry.favorite) continue;
      const item = document.createElement("button");
      item.className = "dialog-secondary";
      const date = new Date(entry.createdAt);
      const time = document.createElement("time");
      time.dateTime = date.toISOString();
      time.textContent = "★ " + dateFormat.format(date) + " · " + timeFormat.format(date);
      const body = document.createElement("span");
      body.textContent = entry.text;
      item.append(time, body);
      item.addEventListener("click", () => {
        favorites.close();
        const target = prayers.querySelector('[data-prayer-id="' + entry.id + '"]');
        target?.closest("li").scrollIntoView({ block: "center" });
        target?.focus({ preventScroll: true });
      });
      list.append(item);
    }
    if (!list.childElementCount) {
      const empty = document.createElement("p");
      empty.textContent = t("noFavorites");
      list.append(empty);
    }
    favorites.showModal();
    list.scrollTop = 0;
  });
  favorites.addEventListener("close", () => list.replaceChildren());
  $("#appearance-dialog").addEventListener("close", updateComposer);

  function backedUp() {
    if (localStorage.getItem(reminderName)) localStorage.setItem(reminderName, String(Date.now() + month));
  }
  function remind() {
    const due = Number(localStorage.getItem(reminderName));
    if (due && due <= Date.now() && readPrayers().length) {
      $("#backup-reminder").showModal();
      localStorage.setItem(reminderName, String(Date.now() + 86400000));
    }
  }
  $("#go-backup").addEventListener("click", () => {
    $("#backup-reminder").close();
    $("#backup-button").click();
  });
  reminder.addEventListener("change", () => {
    try {
      if (reminder.checked) localStorage.setItem(reminderName, String(Date.now() + month));
      else localStorage.removeItem(reminderName);
    } catch {
      reminder.checked = !reminder.checked;
      setFeedback($("#security-message"), "未能儲存提醒設定。", true);
    }
  });

  function status() {
    const enabled = vault.protectedMode();
    $("#enable-lock").hidden = enabled;
    $("#change-lock").hidden = $("#disable-lock").hidden = !enabled;
    for (const button of document.querySelectorAll("[data-lock]")) button.hidden = !enabled;
    $("#protection-status").textContent = ui(enabled ? "已開啟密碼保護" : "未開啟密碼保護");
    reminder.checked = !!localStorage.getItem(reminderName);
    note.lastChild.textContent = ui(enabled ? "禱告已加密 · 只保存在此瀏覽器" : "禱告只保存在此瀏覽器");
    if (!window.crypto?.subtle) {
      $("#enable-lock").disabled = true;
      setFeedback($("#security-message"), t("secureBrowser"), true);
    }
  }

  document.addEventListener("amen-language-change", status);
  for (const button of document.querySelectorAll("[data-security]")) {
    button.addEventListener("click", () => {
      button.closest("dialog").close();
      setFeedback($("#security-message"));
      status();
      security.showModal();
    });
  }
  const instructions = {
    enable: ["設定密碼", "開啟保護"],
    change: ["更改密碼", "儲存新密碼"],
    disable: ["關閉密碼保護", "確認關閉"],
    unlock: ["禱告信箱", "解鎖"],
    import: ["加密備份", "讀取備份"],
  };
  function ask(mode) {
    action = mode;
    passwordForm.reset();
    const [title, label] = instructions[mode];
    $("#password-title").textContent = ui(title);
    $("#password-description").textContent = t(mode) + (mode === "import" && !vault.protectedMode()
      ? " " + t("unprotected") : "");
    submit.textContent = ui(label);
    submit.disabled = false;
    panel.querySelector("[data-dismiss]").disabled = false;
    panel.querySelector("[data-dismiss]").hidden = mode === "unlock";
    current.disabled = current.parentElement.hidden = mode === "enable";
    next.disabled = confirm.disabled = next.parentElement.hidden = confirm.parentElement.hidden =
      mode !== "enable" && mode !== "change";
    setFeedback(feedback);
    if (!panel.open) panel.showModal();
    if (mode !== "unlock") (current.disabled ? next : current).focus();
  }
  for (const mode of ["enable", "disable", "change"]) {
    $("#" + mode + "-lock").addEventListener("click", () => ask(mode));
  }
  function openBackup(box) {
    return new Promise(resolve => {
      pendingImport = { box, resolve };
      ask("import");
    });
  }
  function cancelImport() {
    pendingImport?.resolve(null);
    pendingImport = null;
  }
  panel.addEventListener("cancel", event => {
    if (action === "unlock" || submit.disabled) event.preventDefault();
  });
  panel.addEventListener("close", () => {
    if (panel.open) return;
    passwordForm.reset();
    cancelImport();
    action = null;
    if (vault.locked()) ask("unlock");
  });

  function lock() {
    if (!vault.protectedMode()) return;
    document.documentElement.dataset.locked = "";
    vault.lock({ text: input.value, replyTo: pendingReply, edit: editForm.hidden || !prayerDialog.open ? null : { id: activePrayer?.id, text: editText.value } });
    setReply();
    cancelImport();
    input.value = editText.value = "";
    activePrayer = undefined;
    prayerPreview.textContent = "";
    list.replaceChildren();
    prayers.replaceChildren();
    for (const dialog of document.querySelectorAll("dialog[open]")) {
      if (dialog !== panel) dialog.close();
    }
    ask("unlock");
  }
  function sync(restored) {
    if (vault.locked()) return lock();
    if (document.documentElement.hasAttribute("data-locked")) {
      panel.close();
      document.documentElement.removeAttribute("data-locked");
      input.value = restored?.text || "";
      setReply(restored?.replyTo);
      updateComposer();
    }
    status();
    refreshPrayers(true);
    if (restored?.edit) {
      const entry = readPrayers().find(item => item.id === restored.edit.id);
      if (entry) {
        openPrayerOptions(entry);
        $("#edit-button").click();
        editText.value = restored.edit.text;
        saveEdit.disabled = !editText.value.trim();
      }
    }
  }
  for (const button of document.querySelectorAll("[data-lock]")) button.addEventListener("click", lock);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && vault.protectedMode()) lock();
    else if (!document.hidden && vault.locked() && !panel.open) lock();
  });
  window.addEventListener("pagehide", lock);
  window.addEventListener("pageshow", () => {
    if (vault.locked() && !panel.open) lock();
  });

  passwordForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const mode = action;
    let restored;
    const cancel = panel.querySelector("[data-dismiss]");
    if (!next.disabled && (next.value.trim().length < 8 || next.value !== confirm.value)) {
      setFeedback(feedback, "請輸入至少 8 個字元，兩次新密碼要相同。", true);
      return;
    }
    submit.disabled = cancel.disabled = true;
    setFeedback(feedback, t("working"));
    try {
      if (mode === "import") {
        const pending = pendingImport;
        const payload = await vault.importData(pending.box, current.value);
        if (pending !== pendingImport) return;
        pending.resolve(payload);
        pendingImport = null;
      } else if (mode === "unlock") {
        restored = await vault.unlock(current.value);
      } else {
        await vault.configure(current.value, next.disabled ? "" : next.value);
        if (mode === "enable" && document.hidden) return lock();
        setFeedback($("#security-message"), mode === "change" ? "密碼已更新。" : "已更新私隱設定。");
      }
      if (mode !== action) return;
      passwordForm.reset();
      panel.close();
      if (mode === "unlock") {
        sync(restored);
        document.dispatchEvent(new Event("amen-unlocked"));
        if (!restored?.edit) remind();
      } else status();
    } catch (problem) {
      if (mode !== action) return;
      const message = problem.name === "QuotaExceededError" ? "儲存空間不足，請先匯出備份並騰出空間。"
        : mode === "enable" ? "未能加密，原有禱告維持不變。請先備份再試。"
        : mode === "import" ? "密碼不正確或備份已損壞。"
        : "未能完成，請檢查密碼再試。";
      setFeedback(feedback, message, true);
      current.value = "";
      current.focus();
    } finally {
      submit.disabled = cancel.disabled = false;
    }
  });

  try {
    if (vault.locked()) lock();
    else { status(); remind(); }
  } catch {
    showStorageError();
  }
  return { openBackup, sync, backedUp };
})();
