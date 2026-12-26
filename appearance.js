(() => {
  "use strict";

  const key = "amen:appearance";
  const root = document.documentElement;
  const colors = new Set(["iris", "peach", "moss", "sea", "rose"]);
  const photoThemes = new Map([
    ["misty-pasture", "#141321"],
    ["moonlit-lake", "#141321"],
  ]);
  const browserColors = new Map([
    ["glow", "#f7f4fc"],
    ["paper", "#f9f5eb"],
    ["night", "#141321"],
    ["sky", "#e1f2ff"],
    ["maomao", "#fff0e8"],
    ...photoThemes,
  ]);
  const themeColor = document.querySelector('meta[name="theme-color"]');
  let preferences;
  let wallpaperDatabase;

  function currentStyle(style) {
    if (style === "cute" || style === "flower-meadow") return "sky";
    return style === "blocks" ? "maomao" : style;
  }

  function validTransparency(value) {
    return Number.isInteger(value) && value >= 0 && value <= 40;
  }

  function bubbleTransparency() {
    const { style, sceneModes, bubbleTransparency } = preferences;
    if (bubbleTransparency[style] !== undefined) return bubbleTransparency[style];
    if (style === "maomao") return 5;
    return sceneModes[style] === "light" ? 6 : 16;
  }

  function applyTransparency(value) {
    root.style.setProperty("--bubble-opacity", `${100 - value}%`);
  }

  function displaySettings(next) {
    return {
      bubbleTransparency: Object.fromEntries([...browserColors.keys(), "custom"]
        .filter(style => validTransparency(next?.bubbleTransparency?.[style]))
        .map(style => [style, next.bubbleTransparency[style]])),
      fontSize: ["large", "larger"].includes(next?.fontSize) ? next.fontSize : "normal",
      sceneModes: Object.fromEntries(Array.from(photoThemes.keys(), style =>
        [style, next?.sceneModes?.[style] === "light" ? "light" : "dark"])),
      photoMode: next?.photoMode === "dark" ? "dark" : "light",
      photoTone: Number.isFinite(next?.photoTone) ? Math.max(-80, Math.min(80, Math.round(next.photoTone))) : 0,
      photoBlur: Number.isFinite(next?.photoBlur) ? Math.max(0, Math.min(24, Math.round(next.photoBlur))) : 0,
      photoFrame: window.amenWallpaper.normalize(next?.photoFrame),
    };
  }

  function readAppearance() {
    try {
      return JSON.parse(window.localStorage.getItem(key));
    } catch {
      return null;
    }
  }

  function applyAppearance(next) {
    const isCustom = next?.style === "custom";
    const lastBuiltIn = currentStyle(isCustom ? next.builtInStyle : next?.style);
    const builtInStyle = browserColors.has(lastBuiltIn) ? lastBuiltIn : "sky";
    preferences = {
      style: isCustom ? "custom" : builtInStyle,
      color: colors.has(next?.color) ? next.color : "iris",
      builtInStyle,
      photoChangedAt: next?.photoChangedAt,
      ...displaySettings(next),
      recipient: window.amenRecipient.normalize(next?.recipient),
    };
    window.amenRecipient.apply(preferences.recipient);
    root.dataset.fontSize = preferences.fontSize;
    root.dataset.sceneMode = preferences.sceneModes[preferences.style] || "";
    root.dataset.style = preferences.style;
    root.dataset.color = preferences.color;
    root.dataset.photoMode = preferences.photoMode;
    root.toggleAttribute("data-photo-theme", photoThemes.has(preferences.style));
    applyTransparency(bubbleTransparency());
    const darkPhoto = isCustom && preferences.photoMode === "dark";
    themeColor.content = root.dataset.sceneMode === "light" ? "#fffefa" : browserColors.get(darkPhoto ? "night" : preferences.style) ?? browserColors.get("glow");
    root.style.setProperty("--photo-blur", `${preferences.photoBlur}px`);
    const shade = preferences.photoTone < 0 ? "0 0 0" : "255 255 255";
    root.style.setProperty("--photo-overlay", `rgb(${shade} / ${Math.abs(preferences.photoTone) / 100})`);
  }

  function openWallpaperDatabase() {
    wallpaperDatabase ??= new Promise((resolve, reject) => {
      const request = indexedDB.open("amen-wallpaper", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("images");
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          wallpaperDatabase = undefined;
        };
        resolve(db);
      };
      request.onerror = () => reject(request.error);
    }).catch((error) => {
      wallpaperDatabase = undefined;
      throw error;
    });
    return wallpaperDatabase;
  }

  async function usePhotoStore(mode, action, beforeCommit) {
    const db = await openWallpaperDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction("images", mode);
      const request = action(transaction.objectStore("images"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? new Error("Wallpaper storage was interrupted"));
      if (beforeCommit) {
        request.onsuccess = () => {
          try {
            beforeCommit();
          } catch (error) {
            transaction.abort();
            reject(error);
          }
        };
      }
    });
  }

  async function withPhotoImage(file, useImage) {
    const source = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = source;
      await image.decode();
      return await useImage(image);
    } finally {
      URL.revokeObjectURL(source);
    }
  }

  function preparePhoto(file) {
    return withPhotoImage(file, (image) => {
      const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);

      return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Could not prepare wallpaper image"));
        }, "image/webp", 0.86);
      });
    });
  }

  function encodeBackupPhoto(photo) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(photo);
    });
  }

  async function decodeBackupAppearance(appearance) {
    const { color, photo } = appearance ?? {};
    const style = currentStyle(appearance?.style);
    const builtInStyle = currentStyle(appearance?.builtInStyle);
    if (!colors.has(color) || !browserColors.has(builtInStyle) || (style !== "custom" && style !== builtInStyle)) {
      throw new Error("Invalid appearance settings");
    }
    if (appearance.photoMode !== undefined && !["light", "dark"].includes(appearance.photoMode)) {
      throw new Error("Invalid photo mode");
    }
    for (const [name, min, max] of [["photoTone", -80, 80], ["photoBlur", 0, 24]]) {
      if (appearance[name] !== undefined && (!Number.isInteger(appearance[name]) || appearance[name] < min || appearance[name] > max)) {
        throw new Error("Invalid photo adjustments");
      }
    }
    const overrides = appearance.bubbleTransparency;
    if (overrides !== undefined && (!overrides || typeof overrides !== "object" || Array.isArray(overrides)
      || !Object.values(overrides).every(validTransparency))) {
      throw new Error("Invalid bubble transparency");
    }
    const adjustments = displaySettings(appearance);
    const recipient = window.amenRecipient.decode(appearance.recipient);
    if (photo === null && style !== "custom") return { style, color, builtInStyle, photo: null, recipient, ...adjustments };
    if (typeof photo !== "string" || photo.length > 16 * 1024 * 1024) {
      throw new Error("Invalid wallpaper data");
    }
    const match = /^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/]+={0,2})$/.exec(photo);
    if (!match) throw new Error("Invalid wallpaper encoding");
    const bytes = Uint8Array.from(atob(match[2]), (character) => character.charCodeAt(0));
    const blob = new Blob([bytes], { type: match[1] });
    await withPhotoImage(blob, (image) => {
      if (Math.max(image.naturalWidth, image.naturalHeight) > 1600) {
        throw new Error("Invalid wallpaper dimensions");
      }
    });
    return { style, color, builtInStyle, photo: blob, recipient, ...adjustments };
  }

  applyAppearance(readAppearance());

  document.addEventListener("DOMContentLoaded", () => {
    const { ui } = window.amenLanguage;
    const dialog = document.querySelector("#appearance-dialog");
    const feedback = document.querySelector("#appearance-feedback");
    const photoChoice = document.querySelector("#wallpaper-choice");
    const selectPhoto = document.querySelector("#wallpaper-select");
    const removePhoto = document.querySelector("#wallpaper-remove");
    const photoFile = document.querySelector("#wallpaper-file");
    const photoAdjustments = document.querySelector("#photo-adjustments");
    const toneInput = document.querySelector("#photo-tone");
    const blurInput = document.querySelector("#photo-blur");
    const toneValue = document.querySelector("#photo-tone-value");
    const blurValue = document.querySelector("#photo-blur-value");
    const transparency = document.querySelector("#bubble-transparency");
    const transparencyValue = document.querySelector("#bubble-transparency-value");
    const resetTransparency = document.querySelector("#bubble-transparency-reset");
    let photoUrl;
    let photoReadVersion = 0;
    const wallpaper = window.amenWallpaper.mount((photoFrame) => saveAppearance({ photoFrame }));

    function showTransparency(value) {
      transparency.value = value;
      transparencyValue.value = `${value}%`;
      transparency.setAttribute("aria-valuetext", transparencyValue.value);
    }

    function selectCurrentOptions() {
      for (const input of dialog.querySelectorAll('input[type="radio"]')) {
        input.checked = input.value === root.dataset[input.name];
      }
      document.querySelector("#scene-mode").hidden = !photoThemes.has(preferences.style);
      showTransparency(bubbleTransparency());
      resetTransparency.disabled = preferences.bubbleTransparency[preferences.style] === undefined;
      photoAdjustments.hidden = !photoUrl || preferences.style !== "custom";
      toneInput.value = preferences.photoTone;
      blurInput.value = preferences.photoBlur;
      toneValue.value = preferences.photoTone === 0 ? ui("原色") : `${ui(preferences.photoTone < 0 ? "黑" : "白")} ${Math.abs(preferences.photoTone)}%`;
      blurValue.value = preferences.photoBlur;
      toneInput.setAttribute("aria-valuetext", toneValue.value);
      wallpaper.update(preferences.photoFrame);
    }

    function saveAppearance(changes, message = "", target = feedback) {
      applyAppearance({ ...preferences, ...changes });
      selectCurrentOptions();
      target.textContent = ui(message);
      try {
        window.localStorage.setItem(key, JSON.stringify(preferences));
      } catch {
        target.textContent = ui("已套用。此瀏覽器暫時無法保留選擇。");
      }
    }

    window.amenRecipient.onChange = (recipient) => saveAppearance({ recipient }, "已儲存選擇。", document.querySelector("#recipient-feedback"));

    function photoLabel() {
      selectPhoto.textContent = ui(photoUrl ? "更換相片" : "選擇相片");
    }
    document.addEventListener("amen-language-change", () => {
      photoLabel();
      selectCurrentOptions();
    });

    function showPhoto(blob) {
      photoReadVersion++;
      const previousUrl = photoUrl;
      photoUrl = blob ? URL.createObjectURL(blob) : undefined;
      if (photoUrl) root.style.setProperty("--custom-wallpaper", 'url("' + photoUrl + '")');
      else root.style.removeProperty("--custom-wallpaper");
      wallpaper.setPhoto(photoUrl);
      if (previousUrl) URL.revokeObjectURL(previousUrl);

      photoChoice.hidden = removePhoto.hidden = !photoUrl;
      photoLabel();
      if (!photoUrl && preferences.style === "custom") {
        applyAppearance({ ...preferences, style: preferences.builtInStyle });
      }
      selectCurrentOptions();
    }

    async function loadSavedPhoto() {
      const readVersion = ++photoReadVersion;
      try {
        const photo = await usePhotoStore("readonly", (images) => images.get("photo"));
        if (readVersion === photoReadVersion) showPhoto(photo);
      } catch {
        if (readVersion === photoReadVersion && !photoUrl) showPhoto();
      }
    }

    function setPhotoBusy(busy) {
      selectPhoto.disabled = removePhoto.disabled = busy;
    }

    async function captureBackupAppearance() {
      let photo;
      try {
        photo = await usePhotoStore("readonly", (images) => images.get("photo"));
      } catch (error) {
        if (photoUrl || preferences.style === "custom") throw error;
      }
      const { style, color, builtInStyle, recipient } = preferences;
      if (!photo && style === "custom") throw new Error("Custom wallpaper is missing");
      return { style, color, builtInStyle, recipient, ...displaySettings(preferences), photo: photo ? await encodeBackupPhoto(photo) : null };
    }

    async function restoreBackupAppearance({ photo, ...appearance }) {
      const storage = window.localStorage;
      const previous = storage.getItem(key);
      const restored = { ...appearance, photoChangedAt: photo ? Date.now() : preferences.photoChangedAt };
      const next = JSON.stringify(restored);
      const saveSettings = () => storage.setItem(key, next);
      try {
        if (photo) await usePhotoStore("readwrite", (images) => images.put(photo, "photo"), saveSettings);
        else saveSettings();
      } catch (error) {
        // Restore the settings if the photo transaction could not commit after saving them.
        if (storage.getItem(key) === next && previous !== next) {
          if (previous === null) storage.removeItem(key);
          else storage.setItem(key, previous);
        }
        throw error;
      }
      if (photo) showPhoto(photo);
      applyAppearance(restored);
      selectCurrentOptions();
    }

    window.amenAppearanceBackup = {
      capture: captureBackupAppearance,
      decode: decodeBackupAppearance,
      restore: restoreBackupAppearance,
    };

    document.querySelector("#appearance-button").addEventListener("click", () => {
      document.querySelector("#settings-dialog").close();
      selectCurrentOptions();
      dialog.showModal();
    });

    dialog.addEventListener("close", () => {
      document.querySelector("#menu-button").focus({ preventScroll: true });
    });

    dialog.addEventListener("change", (event) => {
      if (!event.target.matches('input[type="radio"]')) return;
      if (event.target.name === "sceneMode") {
        saveAppearance({ sceneModes: { ...preferences.sceneModes, [preferences.style]: event.target.value } });
        return;
      }
      saveAppearance({ [event.target.name]: event.target.value });
    });

    // Preview while dragging without re-rendering the avatar and wallpaper on every step.
    transparency.addEventListener("input", () => {
      applyTransparency(transparency.valueAsNumber);
      showTransparency(transparency.valueAsNumber);
    });
    transparency.addEventListener("change", () => {
      saveAppearance({ bubbleTransparency: {
        ...preferences.bubbleTransparency, [preferences.style]: transparency.valueAsNumber,
      } });
    });
    resetTransparency.addEventListener("click", () => {
      const overrides = { ...preferences.bubbleTransparency };
      delete overrides[preferences.style];
      saveAppearance({ bubbleTransparency: overrides });
      transparency.focus({ preventScroll: true });
    });

    toneInput.addEventListener("input", () => {
      saveAppearance({ photoTone: Number(toneInput.value) });
    });
    blurInput.addEventListener("input", () => {
      saveAppearance({ photoBlur: Number(blurInput.value) });
    });

    selectPhoto.addEventListener("click", () => photoFile.click());

    photoFile.addEventListener("change", async () => {
      const file = photoFile.files[0];
      photoFile.value = "";
      if (!file) return;
      setPhotoBusy(true);
      feedback.textContent = ui("正在處理相片⋯");
      try {
        let photo;
        try {
          photo = await preparePhoto(file);
        } catch {
          feedback.textContent = ui("未能開啟這張相片。請試用 JPG、PNG 或 WebP 檔。");
          return;
        }
        await usePhotoStore("readwrite", (images) => images.put(photo, "photo"));
        showPhoto(photo);
        saveAppearance({ style: "custom", photoFrame: window.amenWallpaper.normalize(), photoChangedAt: Date.now() }, "已套用。相片只保存在此瀏覽器。");
        if (dialog.open) dialog.querySelector(".wallpaper-editor").scrollIntoView({ block: "nearest" });
      } catch {
        feedback.textContent = ui("此瀏覽器暫時無法儲存背景相片。");
      } finally {
        setPhotoBusy(false);
      }
    });

    removePhoto.addEventListener("click", async () => {
      setPhotoBusy(true);
      try {
        await usePhotoStore("readwrite", (images) => images.delete("photo"));
        showPhoto();
        saveAppearance({ photoChangedAt: Date.now() }, "已移除自訂相片。");
      } catch {
        feedback.textContent = ui("暫時無法移除背景相片。");
      } finally {
        setPhotoBusy(false);
        if (dialog.open && removePhoto.hidden) selectPhoto.focus();
      }
    });

    window.addEventListener("storage", (event) => {
      if (event.key !== key && event.key !== null) return;
      const previousChange = preferences.photoChangedAt;
      applyAppearance(readAppearance());
      selectCurrentOptions();
      if (event.key === null || preferences.photoChangedAt !== previousChange) loadSavedPhoto();
    });

    loadSavedPhoto();
  });
})();
