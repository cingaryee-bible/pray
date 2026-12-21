(() => {
  for (const body of document.querySelectorAll(".menu-scroll, .preferences-dialog-body, .mailbox-body")) {
    const dialog = body.closest("dialog");
    const update = () => {
      const remaining = body.scrollHeight - body.clientHeight - Math.max(0, body.scrollTop);
      dialog.classList.toggle("has-more-below", dialog.open && remaining > 2);
    };
    const sizes = new ResizeObserver(update);
    const watchContent = () => {
      sizes.disconnect();
      sizes.observe(body);
      for (const child of body.children) sizes.observe(child);
      update();
    };
    const changes = new MutationObserver(watchContent);
    const sync = () => {
      if (dialog.open) {
        changes.observe(body, { childList: true });
        watchContent();
      } else {
        sizes.disconnect();
        changes.disconnect();
        dialog.classList.remove("has-more-below");
      }
    };
    body.addEventListener("scroll", update, { passive: true });
    new MutationObserver(sync).observe(dialog, { attributes: true, attributeFilter: ["open"] });
    sync();
  }
})();
