import { thaiPassages, thaiLetters } from "./mailbox-th.js?v=personal-2";
import { kougoPassages, japaneseLetters } from "./mailbox-ja.js?v=personal-2";
import { krvPassages, koreanLetters } from "./mailbox-ko.js?v=personal-2";
import { netPassages } from "./mailbox-net.js?v=1";
import { passages } from "./mailbox-passages.js?v=matthew-6-1-4";

(() => {
  const { ui, scripture, isEnglish, isKorean, isJapanese, isThai } = window.amenLanguage;
  const books = {
    MAT: "馬太福音",
    MRK: "馬可福音",
    LUK: "路加福音",
    JHN: "約翰福音",
  };
  // Keep each letter a personal note from Jesus to the reader. Check the
  // thought against the whole passage, but let the reader expand it for the
  // story and context. Preserve the author's voice when reviewing accuracy.
  const groups = [
    {
      title: "同在與安慰",
      letters: [
        ["JHN", "14:15-21", "我依然陪伴著你，不會丟下你！", "我依然陪住你，唔會丟低你㗎！", "I’m still here with you. I won’t leave you on your own!"],
        ["MAT", "11:25-30", "累了嗎？來我這裏歇一歇，跟著我慢慢學吧。", "攰喇？嚟我呢度休息啦，跟住我慢慢學。", "Worn out? Come rest with me and learn from me."],
        ["JHN", "16:25-33", "即使遇到許多困難，也不要失去勇氣。💪🏼我已經勝過這個世界。", "即使遇到好多困難，都唔好失去勇氣💪🏼我已經勝過呢個世界。", "When life is hard, take heart. I’ve already overcome the world. 💪🏼"],
        ["JHN", "14:25-31", "我願你心裏有平安，即使周遭的環境並不平靜。", "我願你心裏有平安，就算身邊嘅環境並唔平靜。", "Even when everything around you feels unsettled, you can find peace in me."],
        ["MAT", "6:25-34", "不必急著為明天擔憂，天父知道你需要甚麼。", "唔使急住為聽日擔憂，天父知道你需要啲乜。", "You can leave tomorrow’s worries for tomorrow. Your Father knows what you need."],
        ["LUK", "12:4-12", "你在天父眼中很寶貴，別怕讓人知道你信我。✨", "你喺天父眼中好寶貴，唔使怕畀人知道你信我㗎！✨", "You mean so much to your Father. Don’t be afraid to tell people you belong to me. ✨"],
      ],
    },
    {
      title: "愛與接納",
      letters: [
        ["JHN", "6:35-40", "只要你願意來到我面前，我就不會拒絕你。", "只要你願意嚟到我面前，我就唔會拒絕你。", "Come to me. I won’t turn you away."],
        ["LUK", "19:1-10", "我來，就是為了找回迷失的人。", "我嚟，就係為咗搵返迷失咗嘅人。", "I came to find and save those who’ve lost their way."],
        ["LUK", "15:1-10", "你願意回轉，天上就會為你歡喜！🎉", "你願意回轉，天上會為你而歡喜㗎！🎉", "When you turn back to God, heaven celebrates! 🎉"],
        ["JHN", "10:11-18", "我想讓你知道，我甘心情願為你們捨棄生命。", "我想你知道，我係甘心情願為你哋捨棄生命嘅。", "I want you to know I chose to give my life for you."],
        ["JHN", "15:9-17", "我希望你們一直活在我的愛裏，也用這份愛彼此相愛。", "我希望你哋一直活喺我嘅愛裏面，亦用呢份愛去愛大家。", "Let the love I’ve shown you shape the way you love each other."],
      ],
    },
    {
      title: "禱告與信靠",
      letters: [
        ["MAT", "6:5-15", "其實，你還沒開口，天父已經知道你需要甚麼。", "其實你未開口，天父已經知道你需要啲乜。", "Even before you say a word, your Father knows what you need."],
        ["LUK", "18:1-8", "繼續禱告，不要灰心。🙏🏻💪🏼", "繼續禱告啦，唔好灰心🙏🏻💪🏼", "Keep praying, even when you feel like giving up. 🙏🏻💪🏼"],
        ["MAT", "14:22-33", "你不用等到信心十足，才開口向我求救。", "唔使等到有十足信心，先至開口叫我救你㗎。", "You don’t need perfect faith to call out to me for help."],
        ["LUK", "11:5-13", "放心向天父祈求吧，祂樂意將聖靈賜給你。✨🕊️", "放心向天父祈求啦，佢樂意將聖靈賜畀你。✨🕊️", "Ask your Father with confidence. He delights in giving you the Holy Spirit. ✨🕊️"],
        ["LUK", "18:9-14", "你不必在神面前證明自己有多好，只管謙卑地來到祂面前。", "唔需要喺神面前證明自己有幾好，謙卑咁嚟到佢面前啦。", "You don’t have to prove yourself to God. You can simply ask him for mercy."],
        ["JHN", "15:1-8", "你的生命要與我相連，才能結出果實。🍊", "你嘅生命要連繫住我，先可以結出果實🍊", "Stay close to me. That’s how your life bears fruit. 🍊"],
      ],
    },
    {
      title: "跟從與成長",
      letters: [
        ["MAT", "7:24-27", "我希望你不但聽我的話，也把我的話活出來。🌱", "我想你唔單止聽我講，仲將我講嘅說話活出嚟🌱", "I want you to live out the words you hear from me. 🌱"],
        ["LUK", "10:38-42", "你為許多事掛心，但有一件事最重要，就是坐下來聽我說話。", "你為好多事掛心，但有一件事最重要，就係坐低聽我講。", "You’ve got so much on your mind. Come sit with me and listen for a while."],
        ["MRK", "8:34-38", "即使能擁有全世界，也不值得你為此失去自己的生命。", "就算擁有全世界，都唔值得你失去自己嘅生命。", "Even the whole world isn’t worth losing your life for."],
        ["LUK", "12:13-21", "不要以你所擁有的多寡來衡量自己的生命。", "唔好用你擁有幾多嘢，去衡量自己嘅生命。", "Don’t measure your life by how much you own."],
        ["MAT", "6:1-4", "請記住，當你默默幫助別人時，天父都看得見。", "我想你記住，你默默幫人嗰陣，天父睇得見。", "Your Father sees the quiet ways you help people, even when no one else does."],
      ],
    },
    {
      title: "愛人與同行",
      letters: [
        ["JHN", "13:31-35", "還記得我怎樣愛你們嗎？你們也這樣彼此相愛吧。💞", "記唔記得我點樣愛你？用呢份愛去愛大家啦💞", "Think of how I’ve loved you. That’s how I want you to love one another. 💞"],
        ["MAT", "5:43-48", "別只愛那些對你好的人。❤️‍🩹 也要為傷害你的人禱告。🙏🏻", "唔好只係愛對你好嘅人❤️‍🩹 亦要為傷害你嘅人祈禱🙏🏻", "When someone hurts you, remember to pray for them, too. ❤️‍🩹🙏🏻"],
        ["MAT", "7:1-5", "當你想責怪別人時，先檢視自己。🔍", "當你想責怪人哋嘅時候，先檢視自己🔍", "Before you point out someone else’s faults, take an honest look at yourself. 🔍"],
        ["MAT", "18:21-35", "你是蒙赦免的人，別忘了也以這份憐憫待人。🤲🏼", "你係一個蒙赦免嘅人，唔好忘記將呢份憐憫畀其他人。🤲🏼", "Remember the mercy you’ve been shown, and forgive from the heart. 🤲🏼"],
        ["LUK", "10:25-37", "看見有人受苦，就走近一點，做他的鄰舍吧。🫂", "見到有人受苦，行近一步，做佢嘅鄰舍啦🫂", "When you see someone hurting, stop and see how you can help. 🫂"],
        ["MRK", "10:35-45", "真正的偉大，不在於有多少人服侍你，而在於你願意怎樣服侍人。", "真正嘅偉大，唔係有幾多人服侍你，而係你願意點樣服侍人。", "If you want to be great, look for ways to serve others."],
      ],
    },
    {
      title: "永恆的盼望",
      letters: [
        ["JHN", "8:12-20", "跟著我走吧，你不用再摸黑前行了。💡", "跟住我行啦，你唔使再摸黑行㗎！💡", "Walk with me. You don’t have to find your way in the dark. 💡"],
        ["JHN", "14:1-7", "我去是為你們預備地方。終有一天，我們會再相聚。🙌🏻🏡", "我去係為你哋預備地方，終有一日，我哋會再喺埋一齊。🙌🏻🏡", "I’m getting a place ready for you, and I’ll come back for you. 🙌🏻🏡"],
      ],
    },
  ];
  function letterText([book, range, written, cantonese, english]) {
    if (isThai()) return thaiLetters[book + "/" + range];
    if (isJapanese()) return japaneseLetters[book + "/" + range];
    if (isKorean()) return koreanLetters[book + "/" + range];
    return window.amenLanguage.choose(written, cantonese, english);
  }
  const letters = groups.flatMap(group => group.letters);
  const opener = document.querySelector("#mailbox-button");
  const dialog = document.querySelector("#mailbox-dialog");
  const body = document.querySelector("#mailbox-body");
  const envelope = document.querySelector("#mailbox-envelope");
  const draw = document.querySelector("#mailbox-draw");
  const result = document.querySelector("#mailbox-result");
  const message = document.querySelector("#mailbox-message");
  const drawnScripture = document.querySelector("#mailbox-drawn-scripture");
  const announcement = document.querySelector("#mailbox-announcement");
  const list = document.querySelector("#mailbox-letters");
  const copyright = document.querySelector("#copyright-dialog");
  const sourceLinks = document.querySelector("#copyright-passage-links");
  let previousIndex = -1;
  let opening = null;

  function referenceFor([book, range]) {
    if (isJapanese()) {
      const [chapter, verses] = range.split(":");
      return `${ui(books[book])} ${chapter}章${verses.replace("-", "〜")}節`;
    }
    return `${ui(books[book])} ${range.replace("-", "–")}`;
  }

  function passageUrl([book, range]) {
    if (isThai()) {
      const [chapter, first] = range.split(/[:-]/);
      return `https://ebible.org/thaKJV/${book}${chapter.padStart(2, "0")}.htm#V${first}`;
    }
    if (isJapanese()) return `https://www.bible.com/ja/bible/81/${book}.${range.replace(":", ".")}.JA1955`;
    if (isKorean()) {
      const query = new URLSearchParams({ version: "HAN", book: book.toLowerCase(), chap: range.split(":")[0] });
      return "https://www.bskorea.or.kr/bible/korbibReadpage.php?" + query;
    }
    if (isEnglish()) {
      const query = new URLSearchParams({ search: ui(books[book]) + " " + range, version: "NET" });
      return "https://www.biblegateway.com/passage/?" + query;
    }
    return `https://rcuv.hkbs.org.hk/RCUV1/${book}/${range}/`;
  }

  function buildReply(letter) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dialog-close mailbox-reply";
    button.innerHTML = '<svg aria-hidden="true"><use href="#icon-edit"/></svg>' + ui("回覆");
    button.setAttribute("aria-label", isThai() ? `ตอบกลับจดหมายจาก${referenceFor(letter)}` : isJapanese() ? `${referenceFor(letter)}の手紙に返信` : isKorean() ? `${referenceFor(letter)} 말씀에 답장하기` : isEnglish() ? `Reply to ${referenceFor(letter)}` : ui("回覆「") + referenceFor(letter) + "」");
    button.addEventListener("click", () => {
      dialog.close();
      // Focus during the tap so mobile browsers can show the keyboard.
      composeReply({ reference: referenceFor(letter), message: letterText(letter) });
    });
    return button;
  }

  function buildScripture(letter) {
    const reader = document.createElement("details");
    reader.className = "mailbox-scripture";
    const caption = document.createElement("summary");
    caption.className = "mailbox-scripture-caption";
    caption.textContent = `${referenceFor(letter)} · ${ui("閱讀經文")}`;

    const quote = document.createElement("blockquote");
    quote.className = "mailbox-passage";
    quote.cite = passageUrl(letter);
    const [book, range] = letter;
    const key = `${book}/${range}`;
    const english = isEnglish();
    const korean = isKorean();
    const japanese = isJapanese();
    const thai = isThai();
    const verses = thai ? new Map(thaiPassages[key]) : japanese ? new Map(kougoPassages[key]) : korean ? new Map(krvPassages[key]) : english ? new Map(netPassages[key]) : null;
    // Use the same verse boundaries as the other languages.
    for (const paragraph of passages[key]) {
      const line = document.createElement("p");
      for (const [verse, wording] of paragraph) {
        const number = document.createElement("sup");
        number.className = "mailbox-verse-number";
        number.textContent = verse;
        if (verses && line.childNodes.length) line.append(" ");
        line.append(number, document.createTextNode(verses ? verses.get(verse) : scripture(wording)));
      }
      quote.append(line);
    }
    if (thai) {
      const credit = document.createElement("footer");
      credit.className = "thai-origin";
      const source = document.createElement("a");
      source.href = quote.cite;
      source.textContent = "พระคัมภีร์ภาษาไทยฉบับ KJV";
      const license = document.createElement("a");
      license.href = "https://creativecommons.org/licenses/by-nc-nd/4.0/";
      license.textContent = "CC BY-NC-ND 4.0";
      for (const link of [source, license]) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.setAttribute("aria-label", link.textContent + " (เปิดในแท็บใหม่)");
      }
      credit.append(source, " © 2003 Philip Pope · eBible.org · ", license);
      quote.append(credit);
    } else if (english || korean || japanese) {
      const credit = document.createElement("a");
      credit.href = korean || japanese ? quote.cite : "https://netbible.org/";
      credit.target = "_blank";
      credit.rel = "noopener noreferrer";
      credit.className = "net-origin";
      credit.textContent = japanese ? "日本聖書協会『口語訳聖書』（1955年）" : korean ? "성경전서 개역한글판 © 대한성서공회 1961" : "(NET)";
      credit.setAttribute("aria-label", japanese ? "口語訳聖書でこの箇所を読む（新しいタブで開く）" : korean ? "대한성서공회에서 개역한글판 해당 장 읽기 (새 탭에서 열림)" : "NET Bible (opens in a new tab)");
      quote.lastElementChild.append(" ", credit);
    }
    reader.append(caption, quote);
    return reader;
  }

  function buildSourceLink(letter) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.className = "scripture-source-link";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const updateLink = () => {
      link.textContent = referenceFor(letter);
      link.href = passageUrl(letter);
    };
    updateLink();
    document.addEventListener("amen-language-change", updateLink);
    item.append(link);
    return item;
  }

  function buildLetter(letter) {
    const item = document.createElement("details");
    item.className = "mailbox-letter";
    const summary = document.createElement("summary");
    const label = document.createElement("span");
    const updateLabel = () => { label.textContent = letterText(letter); };
    updateLabel();
    document.addEventListener("amen-language-change", updateLabel);
    summary.append(label);

    const contents = document.createElement("div");
    item.append(summary, contents);
    item.addEventListener("toggle", () => {
      if (item.open) {
        if (!contents.childElementCount) contents.append(buildScripture(letter), buildReply(letter));
      } else {
        contents.replaceChildren();
      }
    });
    return item;
  }

  for (const group of groups) {
    const section = document.createElement("section");
    section.className = "mailbox-group";
    const heading = document.createElement("h4");
    const updateHeading = () => { heading.textContent = ui(group.title); };
    updateHeading();
    document.addEventListener("amen-language-change", updateHeading);
    section.append(heading, ...group.letters.map(buildLetter));
    list.append(section);
  }
  sourceLinks.append(...letters.map(buildSourceLink));

  document.querySelector("#copyright-button").addEventListener("click", () => {
    document.querySelector("#settings-dialog").close();
    copyright.showModal();
    copyright.querySelector(".preferences-dialog-body").scrollTop = 0;
  });
  copyright.addEventListener("close", () => {
    for (const item of copyright.querySelectorAll("details[open]")) item.open = false;
    document.querySelector("#menu-button").focus({ preventScroll: true });
  });

  opener.addEventListener("click", () => {
    dialog.showModal();
    body.scrollTop = 0;
  });

  function resetDrawLabel() {
    draw.textContent = ui("隨機打開一封信");
  }
  document.addEventListener("amen-language-change", resetDrawLabel);
  dialog.addEventListener("close", () => {
    opening = null;
    envelope.classList.remove("is-opening");
    draw.removeAttribute("aria-disabled");
    resetDrawLabel();
    result.hidden = true;
    drawnScripture.replaceChildren();
    announcement.textContent = "";
    for (const item of list.querySelectorAll("details[open]")) item.open = false;
    if (document.activeElement === document.body) opener.focus({ preventScroll: true });
  });

  draw.addEventListener("click", async () => {
    if (opening) return;

    result.hidden = true;
    drawnScripture.replaceChildren();
    announcement.textContent = "";
    draw.setAttribute("aria-disabled", "true");
    envelope.classList.remove("is-opening");
    // Apply the closed state before replaying the animation on a subsequent draw.
    envelope.getBoundingClientRect();
    envelope.classList.add("is-opening");
    const animation = Promise.allSettled(
      envelope.getAnimations({ subtree: true }).map(phase => phase.finished),
    );
    opening = animation;
    await animation;
    if (opening !== animation || !dialog.open) return;

    const choices = previousIndex < 0 ? letters.length : letters.length - 1;
    const selected = Math.floor(Math.random() * choices);
    const index = previousIndex >= 0 && selected >= previousIndex ? selected + 1 : selected;
    previousIndex = index;
    const letter = letters[index];
    message.textContent = letterText(letter);
    drawnScripture.append(buildScripture(letter), buildReply(letter));
    result.hidden = false;
    draw.textContent = ui("再抽一封");
    draw.removeAttribute("aria-disabled");
    opening = null;
    announcement.textContent = `${letterText(letter)} ${referenceFor(letter)}`;
    result.scrollIntoView({ block: "nearest" });
  });
})();
