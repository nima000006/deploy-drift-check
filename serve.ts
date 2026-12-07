import http from 'node:http';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

type Version='v1'|'v2';
const read=(f:string)=>readFileSync(new URL(f,import.meta.url),'utf8');
const template=read('./template.html');
const ui=read('./app.mjs');
const recovery=read('./recovery.mjs').replace(/^export /gm,'');
type Build={entry:string; next:string; files:Record<string,string>};
function readBuild(version:Version): Build {
  const relative='./dist/'+version+'/';
  const manifest=JSON.parse(read(relative+'.vite/manifest.json'));
  const entry=manifest['entry.js'].file as string;
  const next=manifest['next.js'].file as string;
  if (![entry,next].every(f=>/^assets\/[A-Za-z0-9_-]+\.js$/.test(f)))throw Error('Unexpected artifact name');
  return {entry:'/'+entry,next:'/'+next,files:{['/'+entry]:read(relative+entry),['/'+next]:read(relative+next)}};
}
const builds={v1:readBuild('v1'),v2:readBuild('v2')};
export const assetFor=(version:Version)=>builds[version].next;

const inline=(mode:string,adapter:string)=>template.replace('__MODE__',()=>mode).replace('__SCRIPT__',()=>recovery+'\n'+adapter+'\n'+ui);
export function offlinePreview(){
  return inline('پیش‌نمایش تعاملی آفلاین · انتشار شبیه‌سازی‌شده',`
let live='v1', shown='v1';
const saved=new Map();
const env={
storage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},
page:async()=>shown, live:async()=>live, deploy:async()=>live='v2', reset:async()=>live='v1',
load:async version=>{if(version!==live)throw Error('Simulated 404');return {title:version==='v2'?'Version 2':'Version 1'};},
reload:async()=>{shown=live;return true;}
};`);
}
export function createFixture(){
  let live:Version='v1';
  return http.createServer((req,res)=>{
    const send=(status:number,type:string,body:string,cache='no-store')=>{
      res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':cache,'X-Content-Type-Options':'nosniff'});
      res.end(body);
    };
    const json=(status:number,body:unknown)=>send(status,'application/json',JSON.stringify(body));
    if(req.url==='/fixture'&&req.method==='POST'){
      const origin=req.headers.origin;
      if(origin&&origin!=='http://'+req.headers.host)return json(403,{error:'origin'});
      live='v2'; return json(200,{version:live});
    }
    if(req.url==='/fixture'&&req.method==='DELETE'){
      const origin=req.headers.origin;
      if(origin&&origin!=='http://'+req.headers.host)return json(403,{error:'origin'});
      live='v1'; return json(200,{version:live});
    }
    if(req.method!=='GET')return json(405,{error:'method'});
    if(req.url==='/version')return json(200,{version:live});
    if(req.url==='/'){
      const adapter=`
import {next as lazyNext} from ${JSON.stringify(builds[live].entry)};
const pageVersion=${JSON.stringify(live)};
const asset=${JSON.stringify(builds[live].next)};
async function readVersion(url,options){
  const res=await fetch(url,options);
  if(!res.ok)throw Error('Version endpoint unavailable');
  return (await res.json()).version;
}
const env={
  storage:{getItem:k=>sessionStorage.getItem(k),setItem:(k,v)=>sessionStorage.setItem(k,v),removeItem:k=>sessionStorage.removeItem(k)},
  page:async()=>pageVersion, live:()=>readVersion('/version',{cache:'no-store'}),
  deploy:()=>readVersion('/fixture',{method:'POST'}), reset:()=>readVersion('/fixture',{method:'DELETE'}),
  load:()=>lazyNext(),reload:async()=>{location.reload();return false;}
};`;
      return send(200,'text/html',inline('دموی محلی · دو نسخه و دو فایل جاوااسکریپت مستقل',adapter),'no-cache');
    }
    if(req.url&&Object.hasOwn(builds[live].files,req.url))return send(200,'text/javascript',builds[live].files[req.url],'public, max-age=31536000, immutable');
    return json(404,{error:'artifact not found'});
  });
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv[2]==='--offline')process.stdout.write(offlinePreview());
  else {
    const server=createFixture();
    server.listen(4175,'127.0.0.1',()=>console.log('http://127.0.0.1:4175'));
  }
}
