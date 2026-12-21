import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import worker from '../worker/index.mjs';
const db=new DatabaseSync(':memory:');
const env={DB:{
  prepare(query){
    const stmt=db.prepare(query);
    return {bind(...args){return {run:()=>({meta:stmt.run(...args)}),first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)})};},first:()=>stmt.get(),run:()=>stmt.run()};
  },batch:async ops=>ops.map(op=>op.run())
}};
const origin='https://pray.cingaryee.com';
const req=(action,body,from=origin,method=body?'POST':'GET')=>worker.fetch(new Request('https://pray-reminders.cingaryee.workers.dev/api/reminders/'+action,{method,headers:{Origin:from,'Content-Type':'application/json'},body:JSON.stringify(body)}),env);
const value={endpoint:'https://web.push.apple.com/'+'a'.repeat(90),token:'a'.repeat(64),clock:'23:47',zone:'Asia/Hong_Kong'};
assert.equal((await req('tick',{})).status,404);
assert.equal((await req('config')).status,503);
assert.equal((await req('save',value,'https://example.com')).status,403);
assert.equal((await req('save',undefined,origin,'OPTIONS')).status,204);
await worker.scheduled({},env);
const cfg=await req('config');
assert.equal(cfg.headers.get('Access-Control-Allow-Origin'),origin);
const pub=await cfg.json();
assert(pub.running && pub.publicKey.length===87);
assert.equal((await req('save',{...value,clock:'25:60'})).status,400);
assert.equal((await req('save',{...value,zone:'invalid'})).status,400);
const {due}=await (await req('save',value)).json();
assert(due>Date.now());
assert.equal((await req('save',{...value,token:'1'.repeat(64)})).status,403);
let sent=0;
global.fetch=async(url,options)=>{
  assert.equal(url,value.endpoint);
  assert.equal(options.headers.TTL,sent===0?'60':'900');
  assert(!options.body);
  assert(options.headers.Authorization.startsWith('vapid t='));
  sent++;
  return new Response(null,{status:201});
};
assert.equal((await req('test',value)).status,200);
assert.equal((await req('test',value)).status,429);
const now=Date.now;
Date.now=()=>due;
try{await Promise.all([worker.scheduled({},env),worker.scheduled({},env)]);}
finally{Date.now=now;}
assert.equal(sent,2);
assert.equal((await req('remove',value)).status,200);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM daily_reminders').get().n,0);
console.log('Reminder API, CORS, scheduled delivery, duplicate prevention, test and removal passed.');
