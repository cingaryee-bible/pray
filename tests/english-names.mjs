import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";

const names = ["耶穌", "天父", "阿爸父", "天父爸爸", "天主", "上主", "主耶穌", "穌哥", "耶穌大哥"];
const choices = names.map(value => ({value, closest() { return this.label; }, label:{}}));
const elements = Object.fromEntries(["#recipient-avatar", "#recipient", "#welcome h2", "#starter"]
  .map(id => [id, { dataset:{}, replaceChildren(){} }]));
let changeLanguage;
const document = {
  addEventListener(event, fn) { if(event === "amen-language-change") changeLanguage = fn; },
  querySelector(sel) { return elements[sel]; },
  querySelectorAll(sel) { return sel === "#name-choices input" ? choices : []; },
  createElementNS() { return { setAttribute(){}, append(){} }; }
};
const window = {};
for(const file of ["english", "korean", "japanese", "thai", "recipient"]) {
  runInNewContext(readFileSync(new URL("../"+file+".js", import.meta.url), "utf8"), {window, document});
}
let english = true, korean = false, japanese = false, thai = false;
const ui = s => thai ? window.amenThai[s] : japanese ? window.amenJapanese[s] : korean ? window.amenKorean[s] : english ? window.amenEnglish[s] : s;
window.amenLanguage = { isEnglish: () => english, isKorean: () => korean, isJapanese: () => japanese, isThai: () => thai, ui, t: id => ui(id === "welcome" ? "今天，想跟{name}說甚麼？" : "以「親愛的{name}，」開始") };
const recipient = window.amenRecipient;
const cases = [
  ["Jesus", "Jesus", "Dear Jesus,"],
  ["Heavenly Father", "your heavenly Father", "Heavenly Father,"],
  ["Father", "your Father", "Father,"],
  ["Father", "your Father", "Father,"],
  ["God", "God", "Dear God,"],
  ["Lord", "the Lord", "Lord,"],
  ["Lord Jesus", "the Lord Jesus", "Lord Jesus,"],
  ["Jesus", "Jesus", "Dear Jesus,"],
  ["Jesus", "Jesus", "Dear Jesus,"],
];
for (const [i, name] of names.entries()) {
  const [display, mention, greeting] = cases[i];
  const stored = recipient.decode({ name, avatar: "cross" });
  english = true;
  recipient.apply(stored);
  assert.equal(elements["#recipient"].textContent, display);
  assert.equal(recipient.mention(), mention);
  assert.equal(recipient.greeting(), greeting);
  assert.equal(elements["#welcome h2"].textContent, "What would you like to say to "+mention+" today?");
  assert.equal(elements["#starter"].textContent, "Start with “"+greeting+"”");
  const visible = choices.filter(c => !c.disabled && !c.label.hidden);
  assert.equal(visible.length, 6);
  assert.deepEqual(visible.filter(c => c.checked).map(c => ui(c.value)), [display]);
  english = false;
  changeLanguage();
  assert.equal(elements["#recipient"].textContent, name);
  assert.ok(choices.every(c => !c.disabled && !c.label.hidden));
  assert.deepEqual(choices.filter(c => c.checked).map(c => c.value), [name]);
}
console.log("English greetings, reminders and round trips for all nine saved names passed.");
assert.deepEqual(Object.keys(window.amenKorean), Object.keys(window.amenEnglish));
const localized = ["예수님","하나님 아버지","아바 아버지","아바 아버지","하나님","주님","주 예수님","예수님","예수님"];
for (const [i,name] of names.entries()) {
  const label = localized[i];
  korean = true;
  recipient.apply(recipient.decode({name,avatar:"cross"}));
  assert.equal(elements["#recipient"].textContent,label);
  assert.equal(recipient.mention(),label);
  assert.equal(recipient.greeting(),label+",");
  assert.equal(elements["#welcome h2"].textContent, "오늘은 "+label+"께 어떤 이야기를 하고 싶으세요?");
  assert.equal(elements["#starter"].textContent, "‘"+label+"’"+(label.endsWith("지")?"로":"으로")+" 기도 시작하기");
  const visible = choices.filter(c => !c.disabled && !c.label.hidden);
  assert.equal(visible.length,6);
  assert.deepEqual(visible.filter(c => c.checked).map(c => ui(c.value)),[label]);
  korean=false;
  changeLanguage();
  assert.equal(elements["#recipient"].textContent,name);
}
console.log("All six Korean names, endings and nine saved preferences passed.");
assert.deepEqual(Object.keys(window.amenJapanese), Object.keys(window.amenEnglish));
const jaLabels = ["イエス様","天のお父様","父なる神様","父なる神様","神様","主","主イエス様","イエス様","イエス様"];
for (const [i,name] of names.entries()) {
  const label = jaLabels[i], greeting = label === "主" ? "主よ、" : label+"、";
  japanese = true;
  recipient.apply(recipient.decode({name,avatar:"cross"}));
  assert.equal(elements["#recipient"].textContent,label);
  assert.equal(recipient.mention(),label);
  assert.equal(recipient.greeting(),greeting);
  assert.equal(elements["#welcome h2"].textContent, "今日は"+label+"に何をお話ししたいですか？");
  assert.equal(elements["#starter"].textContent,"「"+greeting.slice(0,-1)+"」で祈り始める");
  const visible = choices.filter(c => !c.disabled && !c.label.hidden);
  assert.equal(visible.length,6);
  assert.deepEqual(visible.filter(c => c.checked).map(c => ui(c.value)),[label]);
  japanese=false;
  changeLanguage();
  assert.equal(elements["#recipient"].textContent,name);
}
console.log("Japanese forms of address, greetings and all nine round trips passed.");
assert.deepEqual(Object.keys(window.amenThai), Object.keys(window.amenEnglish));
const thaiLabels = ["พระเยซู","พระบิดาในสวรรค์","พระบิดา","พระบิดา","พระเจ้า","องค์พระผู้เป็นเจ้า","พระเยซูคริสต์","พระเยซู","พระเยซู"];
for (const [i,name] of names.entries()) {
  const label = thaiLabels[i], greeting = label === "พระเยซู" ? "ข้าแต่พระเยซูเจ้า" : "ข้าแต่"+label;
  thai = true;
  recipient.apply(recipient.decode({name,avatar:"cross"}));
  assert.equal(elements["#recipient"].textContent,label);
  assert.equal(recipient.mention(),label);
  assert.equal(recipient.greeting(),greeting);
  assert.equal(elements["#welcome h2"].textContent, "วันนี้อยากทูลเรื่องอะไรกับ"+label+"บ้าง");
  assert.equal(elements["#starter"].textContent,"เริ่มด้วย “"+greeting+"”");
  const visible = choices.filter(c => !c.disabled && !c.label.hidden);
  assert.equal(visible.length,6);
  assert.deepEqual(visible.filter(c => c.checked).map(c => ui(c.value)),[label]);
  thai=false;
  changeLanguage();
  assert.equal(elements["#recipient"].textContent,name);
}
console.log("Thai names, greetings and round trips passed.");
