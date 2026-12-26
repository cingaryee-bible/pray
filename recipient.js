(() => {
  "use strict";

  const names = ["耶穌", "天父", "阿爸父", "天父爸爸", "天主", "上主", "主耶穌", "穌哥", "耶穌大哥"];
  // Keep the stored Chinese preference intact. Several names share a natural
  // equivalent in another language, and prayers address God differently from reminders.
  const englishNames = {
    "耶穌":   { mention: "Jesus", greeting: "Dear Jesus," },
    "主耶穌": { mention: "the Lord Jesus", greeting: "Lord Jesus," },
    "天父":   { mention: "your heavenly Father", greeting: "Heavenly Father," },
    "阿爸父": { mention: "your Father", greeting: "Father," },
    "上主":   { mention: "the Lord", greeting: "Lord," },
    "天主":   { mention: "God", greeting: "Dear God," },
  };
  const localizedAliases = { "天父爸爸": "阿爸父", "穌哥": "耶穌", "耶穌大哥": "耶穌" };
  const avatars = [
    { id: "cross", label: "十字架", symbols: ["cross"] },
    { id: "fish", label: "魚", image: "fish.png" },
    { id: "staff", label: "牧杖", image: "staff.png" },
    { id: "maomao", label: "毛毛聊", image: "maomao.png", artist: true },
    { id: "ark-paradise", label: "方舟樂園", image: "ark-paradise.jpeg", artist: true },
    { id: "god-walks-with-us", label: "God walks with us", image: "god-walks-with-us.jpeg", artist: true },
    { id: "jack-mithrilrabbit", label: "Jack @mithrilrabbit", image: "jack-mithrilrabbit.webp", artist: true },
    { id: "jlgloriatang", label: "Gloria Tang @jlgloriatang", image: "jlgloriatang.webp", artist: true },
    { id: "boomjesus", label: "元気爆穌", image: "boomjesus.webp", artist: true },
    { id: "jesus-and-me", label: "主與咩", image: "jesus-and-me.webp", artist: true },
    { id: "collins", label: "Collins", image: "collins.webp", artist: true },
    { id: "simon-yip", label: "Simon Yip", image: "simon-yip.webp", artist: true },
  ];
  const retiredAvatars = new Set(["crown", "crown-heart", "tomb", "lamb"]);
  let current;

  function normalize(value) {
    const name = value?.name === "亞爸父" ? "阿爸父" : value?.name;
    return {
      name: names.includes(name) ? name : names[0],
      avatar: avatars.some((avatar) => avatar.id === value?.avatar) ? value.avatar : "cross",
    };
  }

  function decode(value) {
    if (value !== undefined && ((!names.includes(value?.name) && value?.name !== "亞爸父") || (!avatars.some((avatar) => avatar.id === value?.avatar) && !retiredAvatars.has(value?.avatar)))) {
      throw new Error("Invalid recipient preferences");
    }
    return normalize(value);
  }

  function avatarArt(avatar) {
    if (avatar.image && !avatar.artist) {
      const symbol = document.createElement("span");
      symbol.className = "avatar-symbol";
      symbol.setAttribute("aria-hidden", "true");
      symbol.style.setProperty("--avatar-symbol", `url("/assets/avatars/${avatar.image}")`);
      return symbol;
    }
    if (avatar.image) {
      const image = document.createElement("img");
      image.src = `/assets/avatars/${avatar.image}`;
      image.alt = "";
      image.width = image.height = 128;
      return image;
    }
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", avatar.id === "cross" ? "0 0 24 24" : "0 0 48 48");
    svg.setAttribute("aria-hidden", "true");
    for (const symbol of avatar.symbols) {
      const use = document.createElementNS(svg.namespaceURI, "use");
      use.setAttribute("href", `#icon-${symbol}`);
      svg.append(use);
    }
    return svg;
  }

  function displayKey() {
    const { isThai, isEnglish, isKorean, isJapanese } = window.amenLanguage;
    return isThai() || isEnglish() || isKorean() || isJapanese() ? localizedAliases[current.name] || current.name : current.name;
  }

  function mention() {
    return window.amenLanguage.isEnglish() ? englishNames[displayKey()].mention : window.amenLanguage.ui(current.name);
  }

  function greeting() {
    if (window.amenLanguage.isThai()) {
      return displayKey() === "耶穌" ? "ข้าแต่พระเยซูเจ้า" : "ข้าแต่" + mention();
    }
    if (window.amenLanguage.isJapanese()) return displayKey() === "上主" ? "主よ、" : mention() + "、";
    if (window.amenLanguage.isKorean()) return mention() + ",";
    return englishNames[displayKey()].greeting;
  }

  function updateWelcome() {
    const { isThai, isEnglish, isKorean, isJapanese, t, ui } = window.amenLanguage;
    const key = displayKey();
    const name = ui(key);
    document.querySelector("#recipient").textContent = name;
    document.querySelector("#welcome h2").textContent = t("welcome").replace("{name}", mention());
    // Button labels omit the punctuation inserted in the prayer itself.
    let starter = t("starter");
    if (isKorean()) {
      starter = starter.replace("{name}", name).replace("{particle}", name.endsWith("지") ? "로" : "으로");
    } else if (isJapanese()) {
      starter = starter.replace("{address}", greeting().replace(/、$/, ""));
    } else if (isThai() || isEnglish()) {
      starter = starter.replace("{greeting}", greeting());
    } else {
      starter = starter.replace("{name}", name);
    }
    document.querySelector("#starter").textContent = starter;
    for (const input of document.querySelectorAll('#name-choices input')) {
      const hidden = (isThai() || isEnglish() || isKorean() || isJapanese()) && Object.hasOwn(localizedAliases, input.value);
      input.disabled = hidden;
      input.closest("label").hidden = hidden;
      input.checked = input.value === key;
    }
  }
  document.addEventListener("amen-language-change", updateWelcome);

  function apply(value) {
    current = normalize(value);
    if (!document.querySelector("#recipient-avatar")) return;
    const avatar = avatars.find((item) => item.id === current.avatar);
    const headerAvatar = document.querySelector("#recipient-avatar");
    headerAvatar.replaceChildren(avatarArt(avatar));
    headerAvatar.dataset.avatar = current.avatar;
    updateWelcome();
    for (const input of document.querySelectorAll('#recipient-dialog input[name="recipient-avatar"]')) {
      input.checked = input.value === current.avatar;
    }
  }

  window.amenRecipient = { normalize, decode, apply, mention, greeting, onChange: null };

  document.addEventListener("DOMContentLoaded", () => {
    const dialog = document.querySelector("#recipient-dialog");
    let opener;
    function option(group, name, value, label, art) {
      const choice = document.createElement("label");
      choice.className = "appearance-option";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = name;
      input.value = value;
      const caption = document.createElement("span");
      if (group === "#artist-choices") {
        caption.textContent = label;
      } else {
        const updateCaption = () => { caption.textContent = window.amenLanguage.ui(label); };
        updateCaption();
        document.addEventListener("amen-language-change", updateCaption);
      }
      if (group === "#artist-choices" && label.includes(" @")) {
        const split = label.indexOf(" @");
        const artistName = document.createElement("span");
        artistName.className = "artist-credit-name";
        artistName.textContent = label.slice(0, split);
        caption.replaceChildren(artistName, document.createTextNode(label.slice(split)));
      }
      if (group === "#avatar-choices") caption.className = "sr-only";
      choice.append(input);
      if (art) {
        const frame = document.createElement("span");
        frame.className = "avatar-choice-art";
        frame.append(art);
        choice.append(frame);
      }
      choice.append(caption);
      document.querySelector(group).append(choice);
    }
    for (const avatar of avatars) option(avatar.artist ? "#artist-choices" : "#avatar-choices", "recipient-avatar", avatar.id, avatar.label, avatarArt(avatar));
    // Keep Simon last in both lists, including when new artists are appended.
    const simonChoice = document.querySelector('#artist-choices input[value="simon-yip"]')?.closest("label");
    const simonCredit = document.querySelector('.creator-list [data-artist="simon-yip"]');
    for (const row of [simonChoice, simonCredit]) {
      if (row && row.nextElementSibling) row.parentElement.append(row);
    }
    for (const name of names) option("#name-choices", "recipient-name", name, name);
    apply(current);

    for (const button of document.querySelectorAll("[data-edit-recipient]")) {
      button.addEventListener("click", () => {
        opener = button;
        document.querySelector("#recipient-feedback").textContent = "";
        dialog.showModal();
      });
    }
    dialog.addEventListener("change", (event) => {
      const input = event.target;
      if (!input.matches('input[type="radio"]')) return;
      const field = input.name === "recipient-name" ? "name" : "avatar";
      window.amenRecipient.onChange?.({ ...current, [field]: input.value });
    });
    dialog.addEventListener("close", () => opener?.focus({ preventScroll: true }));
  });
})();
