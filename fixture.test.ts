import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { assetFor, createFixture } from './serve.ts';
import { recoveryDecision, restore, stash } from './recovery.mjs';

test('HTTP: an open V1 reference really returns 404 after V2 deploy; fresh V2 asset loads', async t=>{
  const server=createFixture().listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await once(server,'listening');
  const base='http://127.0.0.1:'+(server.address() as AddressInfo).port;
  const old=await fetch(base);
  assert.equal(old.headers.get('cache-control'),'no-cache');
  assert.match(await old.text(),new RegExp(assetFor('v1').replace('.','\\.')));
  assert.equal((await fetch(base+assetFor('v1'))).status,200);
  assert.equal(await (await fetch(base+'/fixture',{method:'POST'})).json().then(o=>o.version),'v2');
  assert.equal((await fetch(base+assetFor('v1'))).status,404);
  assert.notEqual(assetFor('v1'),assetFor('v2'));
  assert.match(await (await fetch(base)).text(),new RegExp(assetFor('v2').replace('.','\\.')));
  const active=await fetch(base+assetFor('v2'));
  assert.equal(active.status,200);
  assert.match(await active.text(),/Version 2/);
});
test('draft state survives serialization/reload, including Persian digits',()=>{
  const map=new Map();
  const storage={getItem:(k:string)=>map.get(k),setItem:(k:string,v:string)=>map.set(k,v)};
  const draft='یادداشت فرم ۱۴۰۵';
  stash(storage,draft,'v2');
  assert.deepEqual(restore(storage),{draft,attempted:'v2'});
});
test('recovery reloads at most once per target and not on unrelated failures',()=>{
  assert.equal(recoveryDecision('v1','v2',true,''),'reload');
  assert.equal(recoveryDecision('v1','v2',true,'v2'),'already-tried');
  assert.equal(recoveryDecision('v1','v1',true,''),'not-version-skew');
  assert.equal(recoveryDecision('v1',null,true,''),'not-version-skew');
  assert.equal(recoveryDecision('v1','v2',false,''),'disabled');
});
