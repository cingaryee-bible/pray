import {readFile, writeFile, mkdir, readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';

// The HTML and the lightweight update probe must identify the same release.
const template=(await readFile('index.html','utf8')).replace(/(<meta name="app-version" content=")[^"]+"/, '$1build"');
const hash=createHash('sha256').update(template);
for (const path of (await readdir('.')).sort().filter(p=>/\.(js|css|webmanifest)$/.test(p))) {
  hash.update(path).update(await readFile(path));
}
const version=hash.digest('hex').slice(0,16);
const source=template.replace('name="app-version" content="build"', `name="app-version" content="${version}"`);
await writeFile('index.html',source);
await writeFile('version.json',JSON.stringify({version})+'\n');
const languages={hk:'yue-Hant-HK','zh-hant':'zh-Hant','zh-hans':'zh-Hans',en:'en',ko:'ko',jp:'ja',th:'th'};
for (const [dir,lang] of Object.entries(languages)) {
  await mkdir(dir,{recursive:true});
  await writeFile(dir+'/index.html',source.replace('<html lang="yue-Hant-HK"', '<html lang="'+lang+'"'));
}
