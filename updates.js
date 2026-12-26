(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const current = $('meta[name="app-version"]').content;
  const banner = $("#update-banner");
  const menu = $("#settings-dialog");
  const status = $("#update-status");
  const now = $("#update-now");
  const later = $("#update-later");
  const composer = $("#prayer-text");
  const reply = $("#letter-reply");
  const root = document.documentElement;
  const traditional = {
    title: "禱告信箱有新版本！", now: "立即更新", later: "稍後",
    checking: "正在檢查更新…", current: "已是最新版本", available: "有新版本，按此更新",
    error: "未能檢查更新，按此重試", draft: "有新版本，請先完成目前的禱告", busy: "正在更新…",
  };
  const copy = {
    "zh-Hant": traditional,
    "yue-Hant-HK": { ...traditional, draft: "有新版本，請先寫完呢段禱告" },
    "zh-Hans": {
      title: "祷告信箱有新版本！", now: "立即更新", later: "稍后",
      checking: "正在检查更新…", current: "已是最新版本", available: "有新版本，点击更新",
      error: "无法检查更新，点击重试", draft: "有新版本，请先完成当前的祷告", busy: "正在更新…",
    },
    en: {
      title: "A new version is available", now: "Update now", later: "Later",
      checking: "Checking for updates…", current: "You’re up to date", available: "New version available · Tap to update",
      error: "Couldn’t check for updates · Tap to retry", draft: "Update available. Finish your prayer first.", busy: "Updating…",
    },
    ko: {
      title: "새 버전이 있어요", now: "지금 업데이트", later: "나중에",
      checking: "업데이트 확인 중…", current: "최신 버전이에요", available: "새 버전이 있어요. 눌러서 업데이트하세요.",
      error: "업데이트를 확인할 수 없어요. 눌러서 다시 시도하세요.", draft: "새 버전이 있어요. 먼저 기도 작성을 마쳐 주세요.", busy: "업데이트 중…",
    },
    ja: {
      title: "新しいバージョンがあります", now: "今すぐ更新", later: "あとで",
      checking: "更新を確認中…", current: "最新バージョンです", available: "新しいバージョンがあります。タップして更新",
      error: "更新を確認できません。タップして再試行", draft: "更新できます。先に祈りを書き終えてください。", busy: "更新中…",
    },
    th: {
      title: "มีเวอร์ชันใหม่แล้ว", now: "อัปเดตเลย", later: "ภายหลัง",
      checking: "กำลังตรวจสอบการอัปเดต…", current: "เป็นเวอร์ชันล่าสุดแล้ว", available: "มีเวอร์ชันใหม่ แตะเพื่ออัปเดต",
      error: "ตรวจสอบการอัปเดตไม่ได้ แตะเพื่อลองอีกครั้ง", draft: "มีเวอร์ชันใหม่ กรุณาเขียนคำอธิษฐานให้เสร็จก่อน", busy: "กำลังอัปเดต…",
    },
  };
  const url = new URL(location.href);
  if (url.searchParams.has("_update")) {
    url.searchParams.delete("_update");
    history.replaceState(history.state, "", url);
  }
  let latest, dismissed, flight;
  let busy = false;
  let failed = false;

  function blocked() {
    return root.hasAttribute("data-locked") || composer.readOnly || composer.value.length > 0
      || !reply.hidden || !!$('dialog[open]:not(#settings-dialog)');
  }

  function render() {
    const words = copy[root.lang] || traditional;
    const available = latest && latest !== current;
    const pending = available && blocked();
    const state = busy ? "busy" : pending ? "draft" : failed ? "error"
      : available ? "available" : latest ? "current" : "checking";
    status.dataset.state = state;
    status.textContent = words[state];
    status.disabled = busy || !!pending || state === "checking";
    $("#update-title").textContent = words[failed ? "error" : "title"];
    now.textContent = busy ? words.busy : words.now;
    later.textContent = words.later;
    now.disabled = later.disabled = busy;
    const show = available && latest !== dismissed && !pending && document.activeElement !== composer;
    if (banner.hidden !== !show) {
      const follow = isNearLatest();
      banner.hidden = !show;
      if (follow) scrollToLatest();
    }
  }

  async function probe() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch("/version.json?t=" + Date.now(), {
        cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal: controller.signal,
      });
      if (!response.ok) throw Error();
      const { version } = await response.json();
      if (!/^[a-f0-9]{16}$/.test(version)) throw Error();
      latest = version;
      failed = false;
    } catch {
      failed = true;
    } finally {
      clearTimeout(timer);
      flight = null;
      render();
    }
  }
  function check() {
    if (!document.hidden && !busy) flight ??= probe();
  }

  async function update() {
    if (busy || blocked() || document.hidden) return;
    const fromMenu = menu.open;
    busy = true;
    render();
    // Recheck connectivity and unsaved work before leaving this document.
    await (flight ??= probe());
    if (!failed && latest !== current && !document.hidden && !blocked() && menu.open === fromMenu) {
      const target = new URL(location.href);
      if (!target.pathname.endsWith("/")) target.pathname += "/";
      target.searchParams.set("_update", latest);
      location.replace(target);
      return;
    }
    busy = false;
    render();
  }

  now.addEventListener("click", update);
  status.addEventListener("click", () => latest && latest !== current ? update() : check());
  later.addEventListener("click", () => {
    dismissed = latest;
    render();
    $("#menu-button").focus({ preventScroll: true });
  });
  for (const event of ["input", "blur", "focus"]) composer.addEventListener(event, render);
  document.addEventListener("amen-language-change", render);
  const observer = new MutationObserver(render);
  for (const dialog of document.querySelectorAll("dialog")) observer.observe(dialog, { attributes: true, attributeFilter: ["open"] });
  observer.observe(root, { attributes: true, attributeFilter: ["data-locked"] });
  observer.observe(reply, { attributes: true, attributeFilter: ["hidden"] });
  observer.observe(composer, { attributes: true, attributeFilter: ["readonly"] });
  window.addEventListener("online", check);
  window.addEventListener("pageshow", event => { if (event.persisted) check(); });
  document.addEventListener("visibilitychange", check);
  setInterval(check, 10 * 60 * 1000);
  render();
  check();
})();
