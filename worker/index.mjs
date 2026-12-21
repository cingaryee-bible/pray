const minute = 60000;
const json = (data, status=200) => Response.json(data, {status, headers:{'Cache-Control':'private, no-store'}});
const enc = new TextEncoder();
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const pack = data => b64(enc.encode(JSON.stringify(data)));
const digest = async str => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(str))), x=>x.toString(16).padStart(2,'0')).join('');
const clockPattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const hex = /^[a-f0-9]{64}$/;

function local(t, fmt) {
  const p = Object.fromEntries(fmt.formatToParts(t).map(part=>[part.type,part.value]));
  return { day:p.year+'-'+p.month+'-'+p.day, time:p.hour+':'+p.minute };
}
function formatter(zone) {
  if (typeof zone !== 'string' || !zone || zone.length>64) throw Error('zone');
  return new Intl.DateTimeFormat('en-GB', {timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
}
// Re-evaluate the next local date after each reminder, including offset changes.
function nextDue(now, clock, zone, lastDay='') {
  const fmt=formatter(zone);
  const start=Math.floor(now/minute)*minute;
  const current=local(start,fmt);
  let target=Date.parse(current.day+'T'+clock+':00Z');
  if (clock<=current.time || lastDay===current.day) target+=86400000;
  let guess=start+(target-Date.parse(current.day+'T'+current.time+':00Z'));
  const seen = new Set();
  for(let i=0;i<5;i++){
    const here=local(guess,fmt);
    const correction=target-Date.parse(here.day+'T'+here.time+':00Z');
    if (!correction) return guess;
    // A non-existent local time during a spring clock change moves forward.
    if (seen.has(guess+correction)) return Math.max(guess,guess+correction);
    seen.add(guess);
    guess+=correction;
  }
  throw Error('invalid clock');
}
function validEndpoint(raw) {
  if (typeof raw!=='string'||raw.length>1800) return false;
  try {
    const u=new URL(raw);
    if (u.protocol!=='https:' || u.username || u.password || u.port || u.search || u.hash || u.href!==raw) return false;
    if (u.hostname==='web.push.apple.com') return /^\/[\w.~-]{12,}$/.test(u.pathname);
    if (u.hostname==='fcm.googleapis.com') return /^\/(fcm\/send|wp\/[\w-]+)\/[\w:.-]{12,}$/.test(u.pathname);
    if (u.hostname==='updates.push.services.mozilla.com') return /^\/wpush\/v[12]\/[\w.~-]{12,}$/.test(u.pathname);
  } catch {}
  return false;
}
const publicKey = jwk => b64([4,...[jwk.x,jwk.y].flatMap(s=>Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0)))]);
const auths=new Map();
async function vapid(key, origin) {
  const now=Math.floor(Date.now()/1000);
  const k=publicKey(key);
  const cached=auths.get(origin);
  if(cached?.key===k && cached.until>now) return cached.auth;
  const data=pack({typ:'JWT',alg:'ES256'})+'.'+pack({aud:origin,exp:now+12*3600,sub:'https://pray.cingaryee.com/'});
  const signer=await crypto.subtle.importKey('jwk',key,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},signer,enc.encode(data));
  const auth='vapid t='+data+'.'+b64(sig)+', k='+k;
  auths.set(origin,{key:k,auth,until:now+11*3600});
  return auth;
}
// Empty Web Push: the service worker alone looks up the text on this device.
async function ping(endpoint,key,test=false) {
  if(!validEndpoint(endpoint)) return 410;
  let phase="sign";
  try {
    const authorization=await vapid(key,new URL(endpoint).origin);
    phase="send";
    const res=await fetch(endpoint,{method:'POST',redirect:'manual',headers:{
      Authorization:authorization,TTL:test?'60':'900',Urgency:'high',
      // Tests are independent, so omit the optional coalescing topic (Apple rejected amen-test).
      ...(test ? {} : {Topic:'amen-daily'})
    }});
    if(!res.ok){
      const reason=await res.json().then(obj=>obj.reason).catch(()=>null);
      console.error('Push status',res.status,/^[A-Za-z]{3,48}$/.test(reason||'')?reason:'unknown');
    } else console.info('Push accepted',res.status);
    return res.status;
  } catch (e) {
    console.error('Push failure',phase,e.name,String(e.message).replace(/https?:\/\/\S+/g,'[url]').replace(/[A-Za-z0-9_-]{30,}/g,'[redacted]').slice(0,160));
    return 503;
  }
}
const reached = code => code>=200 && code<300;
const gone = code=>code===404 || code===410;
async function dispatch(db,key,now,send=ping) {
  const {results}=await db.prepare('SELECT * FROM daily_reminders WHERE due<=? ORDER BY due LIMIT 30').bind(now).all();
  const totals={processed:results.length,sent:0,expired:0,failed:0,skipped:0};
  async function deliver(row) {
    const {endpoint,owner,due,clock,zone,last_day}=row;
    const fmt=formatter(zone);
    const day=local(due,fmt).day;
    const skip=day===last_day || now-due>30*minute || (day!==local(now,fmt).day && now-due>2*minute);
    const next=nextDue(now,clock,zone,day);
    const claim=await db.prepare('UPDATE daily_reminders SET due=?,last_day=?,failures=0 WHERE endpoint=? AND owner=? AND due=?')
      .bind(next,day,endpoint,owner,due).run();
    if(!claim.meta.changes || skip){totals.skipped++;return;}
    const code=await send(endpoint,key);
    if(reached(code)){totals.sent++;return;}
    if(gone(code)){
      await db.prepare('DELETE FROM daily_reminders WHERE endpoint=? AND owner=? AND due=?').bind(endpoint,owner,next).run();
      totals.expired++;
    } else {
      totals.failed++;
      if ((code===429 || code>=500) && row.failures<2) {
        const retry=Math.floor(now/minute)*minute+(row.failures+1)*minute;
        if(local(retry,fmt).day===day) await db.prepare('UPDATE daily_reminders SET due=?,last_day=?,failures=? WHERE endpoint=? AND owner=? AND due=?')
          .bind(retry,last_day,row.failures+1,endpoint,owner,next).run();
      }
    }
  }
  for (let i=0;i<results.length;i+=5) await Promise.all(results.slice(i,i+5).map(deliver));
  return totals;
}
async function reminders(req,db,key,action) {
  const now=Date.now();
  const deny=()=>json({error:'denied'},403);
  const bad=()=>json({error:'invalid'},400);
  if(action==='config' && req.method==='GET'){
    const state=await db.prepare('SELECT MAX(checked) AS checked FROM clock_status WHERE id=2').first();
    return json({publicKey:publicKey(key),running:!!state && now-state.checked<5*minute});
  }
  if (req.method!=='POST') return json({},405);
  if(!req.headers.get('Content-Type')?.startsWith('application/json') || Number(req.headers.get('Content-Length'))>3500) return bad();
  const raw=await req.text();
  if(raw.length>3500) return bad();
  let body;
  try{body=JSON.parse(raw);}catch{return bad();}
  if(!body || typeof body!=='object') return bad();
  const {endpoint,token,clock,zone}=body;
  if(!validEndpoint(endpoint)||typeof token!=='string'||!hex.test(token)) return bad();
  const owner=await digest(token);
  if(action==='remove'){
    await db.prepare('DELETE FROM daily_reminders WHERE endpoint=? AND owner=?').bind(endpoint,owner).run();
    return json({ok:true});
  }
  if(action==='save'){
    if(typeof clock!=='string'||!clockPattern.test(clock)) return bad();
    const state=await db.prepare('SELECT MAX(checked) AS checked FROM clock_status WHERE id=2').first();
    if(!state || now-state.checked>=5*minute) return json({error:'offline'},503);
    const prior=await db.prepare('SELECT last_day FROM daily_reminders WHERE endpoint=? AND owner=?').bind(endpoint,owner).first();
    let due;
    try{due=nextDue(now,clock,zone,prior?.last_day);}catch{return bad();}
    const result=await db.prepare(`INSERT INTO daily_reminders(endpoint,owner,clock,zone,due) VALUES(?,?,?,?,?)
      ON CONFLICT(endpoint) DO UPDATE SET clock=excluded.clock,zone=excluded.zone,due=excluded.due,failures=0
      WHERE daily_reminders.owner=excluded.owner`).bind(endpoint,owner,clock,zone,due).run();
    return result.meta.changes ? json({ok:true,due}) : deny();
  }
  if(action==='test'){
    const cooldown=10000;
    const claim=await db.prepare('UPDATE daily_reminders SET tested=? WHERE endpoint=? AND owner=? AND tested<=?')
      .bind(now,endpoint,owner,now-cooldown).run();
    if(!claim.meta.changes){
      const row=await db.prepare('SELECT tested FROM daily_reminders WHERE endpoint=? AND owner=?').bind(endpoint,owner).first();
      if(!row) return json({error:'expired'},410);
      return json({error:'wait',retryMs:Math.max(0,row.tested+cooldown-now)},429);
    }
    const code=await ping(endpoint,key,true);
    if(gone(code)) await db.prepare('DELETE FROM daily_reminders WHERE endpoint=? AND owner=?').bind(endpoint,owner).run();
    return reached(code)?json({ok:true}):json({error:gone(code)?'expired':'failed'},gone(code)?410:502);
  }
  return bad();
}

// The Worker owns its own schedule. HTTP clients cannot run the clock or change keys.
const site='https://pray.cingaryee.com';
const cors={
  'Access-Control-Allow-Origin':site,'Vary':'Origin',
  'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'
};
let signingKey;
async function readKey(db){
  if(signingKey) return signingKey;
  const row=await db.prepare('SELECT jwk FROM push_identity WHERE id=1').first();
  if(!row) throw Error('Not initialized');
  return signingKey=JSON.parse(row.jwk);
}
async function initialize(db){
  const schema=[
    'CREATE TABLE IF NOT EXISTS clock_status (id INTEGER PRIMARY KEY, checked INTEGER NOT NULL)',
    "CREATE TABLE IF NOT EXISTS daily_reminders (endpoint TEXT PRIMARY KEY NOT NULL, owner TEXT NOT NULL, clock TEXT NOT NULL, zone TEXT NOT NULL, due INTEGER NOT NULL, last_day TEXT DEFAULT '' NOT NULL, tested INTEGER DEFAULT 0 NOT NULL, failures INTEGER DEFAULT 0 NOT NULL)",
    'CREATE INDEX IF NOT EXISTS reminder_due ON daily_reminders(due)',
    'CREATE TABLE IF NOT EXISTS push_identity (id INTEGER PRIMARY KEY, jwk TEXT NOT NULL)'
  ];
  for(const sql of schema) await db.prepare(sql).run();
  if(!(await db.prepare('SELECT id FROM push_identity WHERE id=1').first())){
    const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
    if (!('privateKey' in pair)) throw Error('Expected signing key pair');
    const key=JSON.stringify(await crypto.subtle.exportKey('jwk',pair.privateKey));
    await db.prepare('INSERT OR IGNORE INTO push_identity(id,jwk) VALUES(1,?)').bind(key).run();
  }
  return readKey(db);
}
export default {
  async scheduled(event,{DB}){
    const key=await readKey(DB).catch(()=>initialize(DB));
    const now=Date.now();
    for(let batch=0;batch<6;batch++){
      const result=await dispatch(DB,key,now);
      if(result.processed<30) break;
    }
    await DB.prepare('INSERT INTO clock_status (id,checked) VALUES (2,?) ON CONFLICT(id) DO UPDATE SET checked=MAX(checked,excluded.checked)').bind(now).run();
  },
  async fetch(req,{DB}){
    const action=new URL(req.url).pathname.match(/^\/api\/reminders\/(config|test|save|remove)$/)?.[1];
    if(!action) return new Response(null,{status:404});
    const origin=req.headers.get('Origin');
    if(origin!==site && !(origin===null && action==='config' && req.method==='GET')) return new Response(null,{status:403});
    if(req.method==='OPTIONS') return new Response(null,{status:204,headers:cors});
    if(req.method!==(action==='config'?'GET':'POST')) return new Response(null,{status:405,headers:cors});
    let response;
    try {response=await reminders(req,DB,await readKey(DB),action);}
    catch {response=json({error:'unavailable'},503);}
    for(const [name,value] of Object.entries(cors)) response.headers.set(name,value);
    return response;
  }
};
