(() => {
  "use strict";

  const limits = { scale: [25, 400], x: [-50, 50], y: [-50, 50] };
  const defaults = { mode: "fill", scale: 100, x: 0, y: 0 };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function normalize(frame) {
    const result = { ...defaults, mode: frame?.mode === "fit" ? "fit" : "fill" };
    for (const key of Object.keys(limits)) {
      if (Number.isFinite(frame?.[key])) result[key] = clamp(frame[key], ...limits[key]);
    }
    return result;
  }

  function mount(onChange) {
    const live = document.querySelector(".page > .custom-wallpaper");
    const preview = document.querySelector("#wallpaper-scene");
    const previewWallpaper = preview.querySelector(".custom-wallpaper");
    const bubbleWallpaper = document.querySelector(".bubble-preview > .custom-wallpaper");
    const controls = Object.keys(limits).map((key) => ({
      key,
      input: document.querySelector("#wallpaper-" + key),
      value: document.querySelector("#wallpaper-" + key + "-value"),
    }));
    let frame = normalize();
    let photoAspect = 0;
    let photoUrl;

    function renderWallpaper(layer, bounds) {
      const widthAtFullHeight = bounds.height * photoAspect;
      const chooseWidth = frame.mode === "fit" ? Math.min : Math.max;
      const width = photoAspect ? chooseWidth(bounds.width, widthAtFullHeight) * frame.scale / 100 : 0;
      layer.style.setProperty("--wallpaper-width", width + "px");
      layer.style.setProperty("--wallpaper-height", (photoAspect ? width / photoAspect : 0) + "px");
      layer.style.setProperty("--wallpaper-x", 50 + frame.x + "%");
      layer.style.setProperty("--wallpaper-y", 50 + frame.y + "%");
    }

    function render() {
      const bounds = live.parentElement.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      renderWallpaper(live, bounds);
      for (const layer of [previewWallpaper, bubbleWallpaper]) {
        layer.parentElement.style.setProperty("--wallpaper-viewport-ratio", bounds.width / bounds.height);
        const previewBounds = layer.getBoundingClientRect();
        if (previewBounds.width) {
          layer.style.setProperty("--wallpaper-preview-scale", previewBounds.width / bounds.width);
          renderWallpaper(layer, previewBounds);
        }
      }
      for (const { key, input, value } of controls) {
        input.value = frame[key];
        value.value = Math.round(frame[key]) + "%";
        input.setAttribute("aria-valuetext", value.value);
      }
    }

    function update(nextFrame) {
      frame = normalize(nextFrame);
      render();
    }

    async function setPhoto(url) {
      photoAspect = 0;
      photoUrl = url;
      render();
      if (!url) return;
      const image = new Image();
      image.src = url;
      try {
        await image.decode();
      } catch {
        return;
      }
      if (url !== photoUrl) return;
      photoAspect = image.naturalWidth / image.naturalHeight;
      render();
    }

    for (const { key, input } of controls) {
      input.addEventListener("input", () => onChange({ ...frame, [key]: Number(input.value) }));
    }
    for (const button of document.querySelectorAll("[data-wallpaper-preset]")) {
      button.addEventListener("click", () => {
        const preset = button.dataset.wallpaperPreset;
        const mode = preset === "reset" ? frame.mode : preset;
        onChange({ ...defaults, mode });
      });
    }

    const resize = new ResizeObserver(render);
    resize.observe(live.parentElement);
    resize.observe(preview);
    resize.observe(bubbleWallpaper);
    return { update, setPhoto };
  }

  window.amenWallpaper = { normalize, mount };
})();
