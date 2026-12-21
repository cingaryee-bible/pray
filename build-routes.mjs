import {readFile, writeFile, mkdir} from 'node:fs/promises';
const source=await readFile('index.html','utf8');
const languages={hk:'yue-Hant-HK','zh-hant':'zh-Hant','zh-hans':'zh-Hans',en:'en',ko:'ko',jp:'ja',th:'th'};
for (const [dir,lang] of Object.entries(languages)) {
  await mkdir(dir,{recursive:true});
  await writeFile(dir+'/index.html',source.replace('<html lang="yue-Hant-HK"', '<html lang="'+lang+'"'));
}
