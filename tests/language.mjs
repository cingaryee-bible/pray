import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import { passages } from "../mailbox-passages.js";

const code = readFileSync(new URL("../thai.js", import.meta.url), "utf8") + "\n" + readFileSync(new URL("../japanese.js", import.meta.url), "utf8") + "\n" + readFileSync(new URL("../korean.js", import.meta.url), "utf8") + "\n" + readFileSync(new URL("../english.js", import.meta.url), "utf8") + "\n" + readFileSync(new URL("../language.js", import.meta.url), "utf8");
const prefs = new Map();
function open(path) {
  const location = new URL(path, "https://example.org");
  const selector = { addEventListener(_, handler) { this.change = handler; } };
  const manifest = { getAttribute() { return this.href; }, setAttribute(_, href) { this.href = href; } };
  const copy = { data: "禱告備份", isConnected: true, parentElement: { closest: () => null } };
  const document = {
    title: "禱告信箱", documentElement: {}, dispatchEvent() {},
    createTreeWalker: () => { const nodes = [copy].values(); return { nextNode: () => nodes.next().value }; },
    querySelectorAll: () => [],
    querySelector: q => q === "#language" ? selector : q.includes("manifest") ? manifest : {},
  };
  const window = {};
  runInNewContext(code, {
    document, window, location, URL, URLSearchParams, Event, NodeFilter: { SHOW_TEXT: 4 },
    history: { replaceState(_, __, url) { location.href = url.href; } },
    localStorage: { getItem: k => prefs.get(k), setItem: (k, v) => prefs.set(k, v) },
  });
  return { ...window.amenLanguage, copy, selector, location, document };
}
const page = open("/");
assert.equal(page.selector.value, "yue-Hant-HK");
page.selector.value = "zh-Hans";
page.selector.change();
assert.equal(page.copy.data, "祷告备份");
assert.equal(page.t("welcome"), "今天，想跟{name}说什么？");
assert.equal(page.ui("私隱保護"), "隐私保护");
assert.equal(page.ui("匯出備份"), "导出备份");
assert.equal(page.location.pathname, "/zh-hans");
assert.equal(open("/").document.title, "祷告信箱");
assert.equal(open("/hk").document.title, "禱告信箱");
assert.equal(open("/zh-hant/").t("guide"), "我不知道怎樣禱告");
assert.equal(open("/zh-hans/index.html").t("guide"), "我不知道怎样祷告");
assert.equal(Object.keys(passages).length, 30);
let verseCount = 0;
for (const paragraphs of Object.values(passages)) {
  for (const [, text] of paragraphs.flat()) {
    const converted = page.scripture(text);
    assert.equal(converted.length, text.length);
    assert.equal(converted.replace(/\p{Script=Han}/gu,""), text.replace(/\p{Script=Han}/gu,""));
    assert.doesNotMatch(converted, /[穌們禱聖靈愛說餅聽見給裡裏]/u);
    verseCount++;
  }
}
page.selector.value = "zh-Hant";
page.selector.change();
assert.equal(page.copy.data, "禱告備份");
assert.equal(open("/?lang=zh-Hans").selector.value, "zh-Hant");
prefs.clear();
assert.equal(open("/?lang=zh-Hans").selector.value, "zh-Hans");
console.log("Language checks passed for 30 passages and", verseCount, "verse entries.");

import { netPassages } from "../mailbox-net.js";
assert.deepEqual(Object.keys(netPassages).sort(), Object.keys(passages).sort());
let netCount = 0;
for (const [ref, verses] of Object.entries(netPassages)) {
  const numbers = verses.map(([number]) => number);
  const [first, last] = ref.split(":")[1].split("-").map(Number);
  assert.deepEqual(numbers, Array.from({length: last - first + 1}, (_, i) => first + i));
  assert.deepEqual(numbers, passages[ref].flat().map(([number]) => number));
  for (const [, verse] of verses) {
    assert.match(verse, /[A-Za-z]/);
    assert.doesNotMatch(verse, /[一-鿿<>]|\uFFFD/u);
    netCount++;
  }
}
assert.equal(netCount, 243);
const en = open("/en");
assert.equal(en.document.title, "Prayer Mailbox");
assert.equal(en.copy.data, "Prayer backups");
assert.equal(en.ui("馬太福音"), "Matthew");
assert.match(en.t("mailboxNote"), /NET Bible/);
assert.equal(en.t("welcome"), "What would you like to say to {name} today?");
assert.equal(open("/?lang=en").isEnglish(), true);
en.selector.value = "zh-Hans";
en.selector.change();
assert.equal(en.ui("馬太福音"), "马太福音");
assert.equal(en.copy.data, "祷告备份");
en.selector.value = "en";
en.selector.change();
assert.equal(open("/").selector.value, "en");
assert.equal(open("/en/index.html").document.title, "Prayer Mailbox");
assert.equal(open("/hk").isEnglish(), false);
const mailbox = readFileSync(new URL("../mailbox.js", import.meta.url), "utf8");
const letters = mailbox.split("\n").filter(line => /^\s+\["[A-Z]{3}",/.test(line)).map(line => JSON.parse(line.trim().slice(0,-1)));
assert.equal(letters.length, 30);
assert.equal(new Set(letters.map(([book,range]) => book + "/" + range)).size, 30);
for (const [book, range, standard, spoken, english] of letters) {
  assert.ok(netPassages[book + "/" + range]);
  assert.equal(en.choose(standard, spoken, english), english);
  assert.match(english, /[A-Za-z]/);
  assert.doesNotMatch(english, /[一-鿿]/u);
}
console.log("English letters, all NET verses, language persistence and switching passed.");

import { krvPassages, koreanLetters } from "../mailbox-ko.js";
const ko = open("/ko");
assert.equal(ko.document.title,"기도 우체통");
assert.equal(ko.copy.data,"기도 백업");
assert.equal(ko.ui("馬太福音"),"마태복음");
assert.equal(open("/ko/index.html").isKorean(),true);
assert.match(ko.t("mailboxNote"), /개역한글판/);
assert.deepEqual(Object.keys(krvPassages).sort(),Object.keys(passages).sort());
assert.deepEqual(Object.keys(koreanLetters).sort(),Object.keys(passages).sort());
assert.equal(new Set(Object.values(koreanLetters)).size,30);
let koreanCount = 0;
for (const [ref,verses] of Object.entries(krvPassages)) {
  assert.match(koreanLetters[ref], /[가-힣]/);
  assert.deepEqual(verses.map(v=>v[0]),netPassages[ref].map(v=>v[0]));
  for(const [,v] of verses){
    assert.match(v,/[가-힣]/u);
    assert.doesNotMatch(v,/[<>a-zA-Z\uFFFD]|&nbsp;|\n/u);
    koreanCount++;
  }
}
assert.equal(koreanCount,243);
assert.match(krvPassages["MAT/6:5-15"][8][1],/아멘/);
ko.selector.value="en"; ko.selector.change();
assert.equal(ko.copy.data,"Prayer backups");
ko.selector.value="ko"; ko.selector.change();
assert.equal(ko.location.pathname,"/ko");
assert.equal(open("/").isKorean(),true);
prefs.clear();
assert.equal(open("/?lang=ko").isKorean(),true);
console.log("Korean UI, links, language switching and all 30 KRV passages with 243 verses passed.");

import { kougoPassages, japaneseLetters } from "../mailbox-ja.js";
const ja = open("/jp");
assert.equal(open("/?lang=ja").location.pathname, "/jp");
assert.equal(ja.document.title,"祈りのポスト");
assert.equal(ja.copy.data,"祈りのバックアップ");
assert.equal(ja.ui("馬太福音"),"マタイによる福音書");
assert.equal(open("/jp/index.html").isJapanese(),true);
assert.match(ja.t("mailboxNote"), /口語訳/);
assert.deepEqual(Object.keys(kougoPassages).sort(),Object.keys(passages).sort());
assert.deepEqual(Object.keys(japaneseLetters).sort(),Object.keys(passages).sort());
assert.equal(new Set(Object.values(japaneseLetters)).size,30);
let jaCount = 0;
for (const [ref,verses] of Object.entries(kougoPassages)) {
  assert.match(japaneseLetters[ref], /[ぁ-ん]/);
  assert.deepEqual(verses.map(v=>v[0]),netPassages[ref].map(v=>v[0]));
  for(const [,v] of verses){
    assert.match(v,/[ぁ-んァ-ン]/u);
    assert.doesNotMatch(v,/[<>a-zA-Z가-힣\uFFFD]|&nbsp;|\n/u);
    jaCount++;
  }
}
assert.equal(jaCount,243);
assert.match(kougoPassages["MAT/6:5-15"][8][1],/悪しき者からお救いください/);
ja.selector.value="ko"; ja.selector.change();
assert.equal(ja.copy.data,"기도 백업");
ja.selector.value="ja"; ja.selector.change();
assert.equal(ja.location.pathname,"/jp");
assert.equal(open("/").isJapanese(),true);
prefs.clear();
assert.equal(open("/?lang=ja").isJapanese(),true);
console.log("Japanese UI, switching, links and 30 Kougo passages with 243 verses passed.");

import { thaiPassages, thaiLetters } from "../mailbox-th.js";
const th = open("/th");
assert.equal(th.document.title,"ตู้จดหมายคำอธิษฐาน");
assert.equal(th.copy.data,"สำรองคำอธิษฐาน");
assert.equal(th.ui("馬太福音"),"มัทธิว");
assert.equal(open("/th/index.html").isThai(),true);
assert.match(th.t("mailboxNote"), /Thai KJV/);
assert.deepEqual(Object.keys(thaiPassages).sort(),Object.keys(passages).sort());
assert.deepEqual(Object.keys(thaiLetters).sort(),Object.keys(passages).sort());
assert.equal(new Set(Object.values(thaiLetters)).size,30);
let thaiCount = 0;
for (const [ref,verses] of Object.entries(thaiPassages)) {
  assert.match(thaiLetters[ref], /[ก-ฮ]/);
  assert.deepEqual(verses.map(v=>v[0]),netPassages[ref].map(v=>v[0]));
  for(const [,v] of verses){
    assert.match(v,/[ก-ฮ]/u);
    assert.doesNotMatch(v,/[<>a-zA-Z가-힣\uFFFD]|&nbsp;|\n/u);
    thaiCount++;
  }
}
assert.equal(thaiCount,243);
assert.match(thaiPassages["MAT/6:5-15"][8][1].replaceAll("\u200b",""),/เอเมน/);
th.selector.value="ja"; th.selector.change();
assert.equal(th.copy.data,"祈りのバックアップ");
th.selector.value="th"; th.selector.change();
assert.equal(th.location.pathname,"/th");
assert.equal(open("/").isThai(),true);
prefs.clear();
assert.equal(open("/?lang=th").isThai(),true);
console.log("Thai UI, switching, launch and all 30 passages with 243 verses passed.");

for (const [path, letters, unexpected] of [
  ["/ko", koreanLetters, /[ก-ฮぁ-んァ-ン一-龥]/u],
  ["/jp", japaneseLetters, /[ก-ฮ가-힣]/u],
  ["/th", thaiLetters, /[가-힣ぁ-んァ-ン一-龥]/u],
]) {
  const locale = open(path);
  assert.ok(locale.t("mailboxNote").includes(locale.ui("閱讀經文")), path);
  for (const [ref, letter] of Object.entries(letters)) {
    assert.doesNotMatch(letter, unexpected, path + " " + ref);
    assert.doesNotMatch(letter, /\uFFFD|\{\w+\}|<[^>]+>/u);
  }
}

const writtenUI = open("/zh-hant");
const spokenUI = open("/hk");
const simpleUI = open("/zh-hans");
for (const locale of [writtenUI, spokenUI, simpleUI, open("/en")]) {
  assert.ok(locale.t("mailboxNote").includes(locale.ui("閱讀經文")));
}
for (const [book, range, written, spoken, english] of letters) {
  const text = [written, spoken, english];
  assert.equal(writtenUI.choose(...text), written);
  assert.equal(spokenUI.choose(...text), spoken);
  const simple = simpleUI.choose(...text);
  assert.equal(simple, simpleUI.scripture(written), book + "/" + range);
  assert.doesNotMatch(simple, /[佔據計贏較聽稅擔們禱說裏]/u);
}

// The author's sample and approved wording anchor the voice of the notes.
const noteFor = ref => letters.find(([book, range]) => book + "/" + range === ref);
assert.equal(noteFor("JHN/14:15-21")[3], "我依然陪住你，唔會丟低你㗎！");
assert.equal(noteFor("MAT/7:1-5")[3], "當你想責怪人哋嘅時候，先檢視自己🔍");
assert.equal(koreanLetters["JHN/14:15-21"], "내가 네 곁에 있어. 널 혼자 두지 않을게.");
assert.equal(japaneseLetters["JHN/14:15-21"], "わたしは今もそばにいるよ。あなたをひとりにはしない。");
assert.equal(thaiLetters["JHN/14:15-21"], "เรายังอยู่ข้าง ๆ ท่านนะ เราจะไม่ทิ้งท่านไว้ลำพัง");
for (const [slug,language] of Object.entries({hk:'yue-Hant-HK','zh-hant':'zh-Hant','zh-hans':'zh-Hans',en:'en',ko:'ko',jp:'ja',th:'th'})){
  for(const suffix of ['', '/', '/index.html']){
    const selected=open('/'+slug+suffix);
    assert.equal(selected.document.documentElement.lang,language);
    assert.equal(selected.location.pathname,'/'+slug);
  }
  const source = open('/hk/?from=private#draft');
  const before = source.location.href;
  const link = source.shareUrl(language);
  assert.equal(link, 'https://pray.cingaryee.com/'+slug+'/');
  assert.equal(open(link).selector.value, language);
  assert.equal(source.location.href, before);
  assert.equal(source.selector.value, 'yue-Hant-HK');
  prefs.clear();
  assert.equal(open('/?lang='+language).selector.value,language);
}
console.log('Seven direct routes, directory indexes and app launch variants passed.');
assert.equal(simpleUI.ui("已複製連結"), "已复制链接");
assert.equal(simpleUI.ui("請手動複製上方的連結。"), "请手动复制上方的链接。");
assert.equal(spokenUI.shareUrl("unknown"), "");
