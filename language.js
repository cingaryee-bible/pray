"use strict";

window.amenLanguage = (() => {
  const key = "amen:language";
  const written = "zh-Hant";
  const cantonese = "yue-Hant-HK";
  const simplified = "zh-Hans";
  const paths = { th: "/th", ja: "/jp", ko: "/ko", en: "/en", [simplified]: "/zh-hans", [cantonese]: "/hk", [written]: "/zh-hant" };
  const path = location.pathname.replace(/\/(?:index\.html)?$/, "");
  const linkedLanguage = Object.keys(paths).find(id => paths[id] === path);
  const launchLanguage = new URLSearchParams(location.search).get("lang");
  const isLaunch = launchLanguage === written || launchLanguage === cantonese || launchLanguage === simplified || launchLanguage === "en" || launchLanguage === "ko" || launchLanguage === "ja" || launchLanguage === "th";
  let language = linkedLanguage || (isLaunch ? launchLanguage : cantonese);
  const isThai = () => language === "th";
  const isJapanese = () => language === "ja";
  const isKorean = () => language === "ko";
  const isEnglish = () => language === "en";
  try {
    const saved = localStorage.getItem(key);
    if (!linkedLanguage && Object.hasOwn(paths, saved)) language = saved;
  } catch { /* The selector still works for this visit. */ }

  function updatePath() {
    if (!/^https?:$/.test(location.protocol)) return;
    const url = new URL(location.href);
    url.pathname = paths[language];
    if (isLaunch) url.searchParams.delete("lang");
    if (url.href !== location.href) history.replaceState(history.state, "", url);
  }

  // Character pairs for the site's written copy and RCUV excerpts (ICU Traditional-Simplified).
  // Keep this local. Never run it on journal entries, drafts, saved quotes or custom reminders.
  const pairs = [
    "丟丢並并乾干亂乱亞亚併并來来係系倉仓個个們们偉伟備备傳传債债傷伤傾倾僕仆價价償偿儲储兒儿內内兩两別别刪删則则剝剥創创劃划動动務务勝胜勞劳匯汇區区卻却厲厉員员問问啟启喪丧",
    "單单嗎吗嚨咙國国園园圖图場场塊块壞坏壽寿夠够奪夺妝妆姦奸婦妇嬰婴孫孙學学實实審审寫写寬宽寶宝將将尋寻對对導导屬属師师帶带幣币幫帮幾几庫库廣广張张強强後后徑径從从復复恆恒",
    "恥耻惡恶惱恼愛爱態态慮虑憂忧憐怜憤愤憫悯應应懼惧捨舍捲卷掃扫掛挂揀拣換换損损搵揾撳揿撿捡擁拥擇择擊击擔担擾扰敵敌數数斷断於于時时晝昼暫暂曉晓曠旷書书會会東东條条棄弃極极",
    "榮荣構构樂乐標标樣样樹树機机檔档檢检權权歡欢歸归殺杀氣气沒没沖冲況况淨净淺浅測测準准滿满潔洁瀆渎瀏浏為为無无煩烦燈灯燒烧爐炉狀状猶犹獄狱獨独獲获獻献現现瑪玛環环產产畫画",
    "當当發发盜盗盡尽監监眾众確确碼码祕秘禱祷稅税種种稱称穌稣積积窮穷籲吁糧粮糾纠約约納纳紙纸紡纺細细終终結结絕绝絡络給给統统經经綠绿維维網网緊紧緒绪線线編编縮缩總总繫系繼继",
    "續续纏缠羅罗義义習习聖圣聰聪聲声聽听脫脱腳脚膽胆臨临與与舉举舊旧莊庄華华萬万著着蓋盖藉借藍蓝處处號号蠍蝎裏里裝装裡里複复褻亵見见視视親亲覺觉覽览觀观訂订訊讯記记設设許许",
    "訴诉評评試试詩诗話话該该認认語语誠诚說说誰谁課课請请論论謙谦講讲謝谢謹谨證证識识譯译議议護护讀读變变讓让讚赞豈岂豐丰負负財财貪贪責责貴贵費费資资賜赐賞赏賠赔賣卖賬账賺赚",
    "賽赛贖赎趕赶軛轭載载輕轻輯辑輸输轄辖轉转辦办辯辩這这連连週周進进過过遠远適适遲迟選选還还邊边鄰邻釋释銀银銅铜錄录錢钱鎖锁鐘钟長长門门閉闭開开間间閱阅關关陣阵陽阳隨随隱隐",
    "隻只雖虽雙双雞鸡離离難难雲云霧雾靈灵靜静頁页項项順顺須须預预領领頭头額额願愿顛颠顧顾顯显風风飛飞飢饥飯饭飲饮飾饰餅饼養养餓饿餘余饒饶馬马騎骑騰腾驗验驚惊驟骤體体髮发魚鱼",
    "鳥鸟麼么點点齊齐牠它佔占據据計计贏赢較较",
  ].join("");
  const chars = new Map(pairs.match(/../gu).map(pair => [pair[0], pair[1]]));
  function scripture(text) {
    if (language !== simplified) return text;
    return text.replaceAll("甚麼", "什么").replace(/[一-鿿]/gu, c => chars.get(c) || c);
  }

  // UI vocabulary is separate so that it can never rewrite a Bible verse.
  const terms = new Map([
    ["還原預設", "恢复默认"], ["訊息氣泡透明度", "消息气泡透明度"],
    ["複製", "复制"], ["連結", "链接"],
    ["「加至主畫面」（或「加入主畫面」）", "「添加到主屏幕」"],
    ["如何加入主畫面", "如何添加到主屏幕"], ["加到手機主頁", "添加到主屏幕"], ["主畫面", "主屏幕"], ["畫面", "屏幕"],
    ["加入主畫面", "添加到主屏幕"], ["加至主畫面", "添加到主屏幕"], ["加到主畫面", "添加到主屏幕"],
    ["如使用 iPhone 或 iPad", "如果你使用 iPhone 或 iPad"], ["點按", "轻点"],
    ["工具列", "工具栏"], ["網址列", "地址栏"], ["圖示", "图标"], ["捷徑", "快捷方式"],
    ["選單", "菜单"], ["設定", "设置"], ["開啟", "开启"], ["開啟本網站", "打开本网站"],
    ["加入", "添加"], ["新增", "添加"], ["安裝應用程式", "安装应用"], ["建立捷徑", "创建快捷方式"],
    ["安裝並建立捷徑", "安装并创建快捷方式"], ["開啟為網頁 App", "作为网页 App 打开"],
    ["編輯動作", "编辑操作"], ["捲動", "滚动"], ["分享／共享", "分享"], ["支援", "支持"],
    ["訊息", "消息"], ["短訊", "短信"], ["雙藍剔", "两个蓝色对勾"], ["兩個藍剔", "两个蓝色对勾"],
    ["回覆", "回复"], ["已套用", "已应用"], ["自訂", "自定义"], ["裝置", "设备"], ["桌布", "壁纸"],
    ["介面", "界面"], ["相片", "照片"], ["重整位置大小", "重置位置和大小"],
    ["私隱", "隐私"], ["匯出", "导出"], ["匯入", "导入"], ["儲存空間", "存储空间"],
    ["儲存", "保存"], ["檔案", "文件"], ["檔", "文件"], ["復原", "恢复"], ["字元", "字符"],
    ["分頁", "标签页"], ["另開分頁", "在新标签页中打开"], ["資料", "数据"],
    ["網絡連線", "网络连接"], ["連線", "连接"], ["鎖定畫面", "锁屏"], ["傳送", "发送"],
    ["今日", "今天"], ["昨日", "昨天"], ["尚未有收藏", "还没有收藏"], ["按一下", "点击"],
    ["略過", "跳过"],
    ["已還原", "已恢复"], ["每 30 日開啟時提醒我備份", "每 30 天打开时提醒我备份"],
    ["安全連線", "安全连接"], ["未有開啟", "尚未开启"], ["開啟網站", "打开网站"],
    ["開啟這張相片", "打开这张照片"],
  ]);
  const termPattern = new RegExp([...terms.keys()].sort((a,b) => b.length - a.length).join("|"), "g");
  function ui(text) {
    if (isEnglish() || isKorean() || isJapanese() || isThai()) {
      const phrase = text.trim();
      const translation = ({ th: window.amenThai, ja: window.amenJapanese, ko: window.amenKorean, en: window.amenEnglish })[language][phrase];
      return typeof translation === "string" ? text.replace(phrase, translation) : text;
    }
    if (language !== simplified) return text;
    return scripture(text.replace(termPattern, word => terms.get(word)));
  }

  // Capture the original HTML once, before any data from the journal is rendered.
  // Restore from these originals when switching back, never by reverse conversion.
  const staticCopy = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!/[一-鿿]/u.test(node.data) || node.parentElement.closest("option, [data-i18n], .creator-list, #compose-note")) continue;
    const original = node.data;
    staticCopy.push(() => { if (node.isConnected) node.data = ui(original); });
  }
  for (const element of document.querySelectorAll("[aria-label], [title], [placeholder], meta[name=description], meta[name=apple-mobile-web-app-title]")) {
    for (const attr of ["aria-label", "title", "placeholder", "content"]) {
      const original = element.getAttribute(attr);
      if (!original || !/[一-鿿]/u.test(original)) continue;
      staticCopy.push(() => element.setAttribute(attr, element.closest(".creator-list")
        ? original.replace("（另開分頁）", isThai() ? " (เปิดในแท็บใหม่)" : isKorean() ? " (새 탭에서 열림)" : isEnglish() ? " (opens in a new tab)" : ui("（另開分頁）")) : ui(original)));
    }
  }

  for (const link of document.querySelectorAll(".home-screen-sources a")) {
    const original = link.href;
    const english = original.replace("/zh-hk/", "/en-us/").replace("hl=zh-Hant", "hl=en");
    staticCopy.push(() => { link.href = isThai() ? original.replace("/zh-hk/", "/th-th/").replace("hl=zh-Hant", "hl=th") : isJapanese() ? original.replace("/zh-hk/", "/ja-jp/").replace("hl=zh-Hant", "hl=ja") : isKorean() ? original.replace("/zh-hk/", "/ko-kr/").replace("hl=zh-Hant", "hl=ko") : isEnglish() ? english : original; });
  }
  for (const gallery of document.querySelectorAll("#recipient-dialog .appearance-group > legend")) {
    if (gallery.textContent !== "Artist Gallery") continue;
    const original = gallery.textContent;
    const localized = { ko: "작가 갤러리", ja: "イラストギャラリー", th: "แกลเลอรีผลงานนักวาด" };
    staticCopy.push(() => { gallery.textContent = localized[language] || original; });
  }
  const originalTitle = document.title;
  const manifest = document.querySelector("link[rel=manifest]");
  const originalManifest = manifest.getAttribute("href");
  const messages = {
    welcome: ["今天，想跟{name}說甚麼？", "今日，想同{name}講咩？"],
    starter: ["以「親愛的{name}，」開始", "用「親愛的{name}，」開頭"],
    intro: ["一句感恩、一份掛念，都可以寫下來。", "一句感恩、一個掛念，都可以寫低。"],
    guide: ["我不知道怎樣禱告", "我唔知點祈禱"],
    guideIntro: ["你現在心情如何？選一句作為開場白，慢慢說就好。", "而家嘅你，心情點呀？揀一句做開頭，慢慢講就得。"],
    useSuggestion: ["以這句開始", "用呢句開頭"],
    tired: ["我很累", "我好攰"],
    tiredPrayer: ["今天我真的很累。我想在祢面前歇一歇，放下心裏的重擔。", "今日我真係好攰。想喺祢面前抖一抖，放低心入面嘅重擔。"],
    sad: ["我很難過", "我好難過"],
    sadPrayer: ["有件事讓我很難過。求祢陪伴我，聽我慢慢說。", "有件事令我好難過。求祢陪住我，聽我慢慢講。"],
    worried: ["我很擔心", "我好擔心"],
    worriedPrayer: ["我的心無法平靜下來。我想把這份擔心交給祢。", "我個心定唔落嚟。我想將呢份擔心交畀祢。"],
    speechless: ["我說不出口", "我講唔出"],
    speechlessPrayer: ["我也不知道自己現在有甚麼感受，但我想來到祢面前。", "我都唔知自己而家係咩感受，但我想嚟到祢面前。"],
    thankfulPrayer: ["今天有一件事，讓我很想對祢說聲謝謝。", "今日有件事，我好想同祢講聲多謝。"],
    quietPrayer: ["我想在祢身邊靜靜地待一會兒，甚麼也不說。", "我想靜靜哋喺祢身邊，乜都唔講，留喺呢度一陣。"],
    sample: ["感謝祢今天陪伴我。", "多謝祢今日陪住我。"],
    mailboxNote: ["以書面語意譯耶穌的話，附《和合本修訂版》經文。", "以廣東話意譯耶穌嘅說話，附《和合本修訂版》經文。"],
    drawnLetter: ["抽到的信", "抽到嘅信"],
    noFavorites: ["尚未有收藏。按一下禱告旁的「⋯」，再選擇「收藏禱告」，就可以在這裏重讀。", "仲未有收藏。撳禱告旁邊嘅「⋯」，再揀「收藏禱告」，就可以喺呢度重讀。"],
    private: ["你與神之間的對話，只屬於你們。", "你同神之間嘅說話，屬於你哋。"],
    protection: ["開啟後，離開分頁會自動上鎖。禱告、收藏及新匯出的備份會用密碼加密。本機外觀、頭像、背景相片及之前匯出的檔案維持原狀。", "開啟後，離開分頁會自動上鎖。禱告、收藏同新匯出嘅備份會用密碼加密。本機外觀、頭像、背景相片同之前匯出嘅檔案維持原狀。"],
    secureBrowser: ["請使用支援加密的瀏覽器，並以安全連線開啟網站。", "請使用支援加密嘅瀏覽器，並以安全連線開啟網站。"],
    enable: ["最少 8 個字元，建議用長密碼。忘記密碼後，將無法復原禱告及加密備份。", "最少 8 個字元，建議用長密碼。忘記密碼就無法復原禱告同加密備份。"],
    change: ["新密碼最少 8 個字元。舊備份仍然需要原來的密碼。", "新密碼最少 8 個字元。舊備份仍然需要原本嘅密碼。"],
    disable: ["確認後，此瀏覽器內的禱告、收藏及日後匯出的備份將不再加密。", "確認後，呢個瀏覽器嘅禱告、收藏同之後匯出嘅備份將不再加密。"],
    unlock: ["輸入密碼，繼續寫下你的禱告。", "輸入密碼，繼續寫低你嘅禱告。"],
    import: ["請輸入匯出這份備份時使用的密碼。", "請輸入匯出呢份備份時用嘅密碼。"],
    unprotected: ["此瀏覽器未開啟密碼保護，匯入後的禱告會以未加密方式儲存。", "呢個瀏覽器未開啟密碼保護，匯入後嘅禱告會以未加密方式儲存。"],
    working: ["正在處理，請稍候…", "處理緊，請稍候…"],
    encryptedBackup: ["新備份會加密。匯入時須使用匯出當日的密碼。", "新備份會加密。匯入時要用匯出當日嘅密碼。"],
    reminder: ["禱告只保存在此瀏覽器。你可以匯出一份備份，保留珍貴的記錄。", "禱告只保存在呢個瀏覽器。可以匯出一份備份，留低珍貴嘅記錄。"],
    later: ["稍後再說", "遲啲先"],
    backup: ["前往備份", "去備份"],
  };

  function choose(standard, spoken, english) {
    if (isEnglish() && english) return english;
    return language === cantonese ? spoken : ui(standard);
  }
  function t(id) {
    if (id === "mailboxNote") {
      if (language === simplified) return "每封信都根据福音书的经文，以耶稣的口吻写给你。打开信，点「阅读经文」就能读到《和合本修订版》的整段经文（繁体转简体）。";
      if (language === written) return "每封信都根據福音書的經文，以耶穌的口吻寫給你。打開信後，按「閱讀經文」即可讀到《和合本修訂版》的整段經文。";
      if (language === cantonese) return "每封信都係按福音書嘅經文，用耶穌嘅口吻寫畀你嘅。打開封信，再撳「閱讀經文」，就可以睇到《和合本修訂版》成段經文。";
    }
    return choose(...messages[id]);
  }

  const selector = document.querySelector("#language");
  function render() {
    document.documentElement.lang = language;
    document.title = ui(originalTitle);
    const href = {[written]: "/zh-hant.webmanifest", [cantonese]: "/hk.webmanifest", th: "/th.webmanifest", ja: "/ja.webmanifest", ko: "/ko.webmanifest", en: "/en.webmanifest", [simplified]: "/zh-hans.webmanifest"}[language] || originalManifest;
    if (manifest.getAttribute("href") !== href) manifest.setAttribute("href", href);
    for (const update of staticCopy) update();
    selector.value = language;
    for (const element of document.querySelectorAll("[data-i18n]")) {
      element.textContent = t(element.dataset.i18n);
    }
    for (const element of document.querySelectorAll("[data-i18n-label]")) {
      const label = t(element.dataset.i18nLabel);
      element.setAttribute("aria-label", label);
      if (element.hasAttribute("title")) element.title = label;
    }
  }
  selector.addEventListener("change", () => {
    language = selector.value;
    updatePath();
    render();
    document.dispatchEvent(new Event("amen-language-change"));
    const feedback = document.querySelector("#language-feedback");
    try {
      localStorage.setItem(key, language);
      feedback.textContent = "";
    } catch {
      feedback.textContent = ui("已套用。此瀏覽器暫時無法保留選擇。");
    }
  });
  render();
  if (linkedLanguage || !path) updatePath();
  // Share only public language routes, without the current query or fragment.
  function shareUrl(id) {
    return Object.hasOwn(paths, id) ? "https://pray.cingaryee.com" + paths[id] + "/" : "";
  }
  return { t, choose, ui, scripture, shareUrl, isEnglish, isKorean, isJapanese, isThai };
})();
