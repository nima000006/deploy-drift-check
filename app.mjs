const $=id=>document.getElementById(id);
let page=await env.page();
const render=(live)=>{$('page').value=page;$('live').value=live;$('deploy').disabled=live==='v2';};
const setStatus=(status,message)=>{$('result').dataset.state=status;$('result').textContent=message;};
const fromStorage=restore(env.storage);
$('draft').value=fromStorage.draft;
let busy=false;
render(await env.live());
async function next() {
  if(busy)return;
  busy=true;$('next').disabled=true;$('deploy').disabled=true;$('reset').disabled=true;
  try {
    const chunk=await env.load(page);
    setStatus('complete','مرحلهٔ بعد باز شد: '+chunk.title);
  } catch {
    const live=await env.live().catch(()=>null);
    if(live)render(live);
    const decision=recoveryDecision(page, live, $('recover').checked, restore(env.storage).attempted);
    if(decision==='reload'){
      try {
        stash(env.storage,$('draft').value,live);
        setStatus('recovering','نسخهٔ تازه شناسایی شد؛ متن محفوظ است.');
        if(await env.reload()){ // Inline preview returns refreshed document state without real navigation.
          page=await env.page();$('draft').value=restore(env.storage).draft;render(await env.live());
          setStatus('restored','نسخهٔ جدید بارگذاری شد و متن برگشت. دوباره «مرحلهٔ بعد» رو بزن.');
        }
      } catch {
        setStatus('blocked','بازیابی ممکن نشد. برای جلوگیری از حذف متن، صفحه تازه نمی‌شود.');
      }
    } else {
      setStatus('blocked','قطعهٔ مرحلهٔ بعد باز نشد. صفحه خودکار تازه نمی‌شود.');
    }
  } finally {busy=false;$('next').disabled=false;$('deploy').disabled=$('live').value==='v2';$('reset').disabled=false;}
}
$('next').addEventListener('click',next);
$('deploy').addEventListener('click',async()=>{
  if(busy)return;
  busy=true;$('deploy').disabled=true;$('next').disabled=true;$('reset').disabled=true;
  try{render(await env.deploy());setStatus('deployed','نسخهٔ دوم روی سروره؛ این تب هنوز تازه نشده.');}
  catch{setStatus('blocked','تغییر نسخه ممکن نشد.');}
  finally{busy=false;$('deploy').disabled=$('live').value==='v2';$('next').disabled=false;$('reset').disabled=false;}
});
$('reset').addEventListener('click',async()=>{
  if(busy)return;
  busy=true;$('reset').disabled=true;
  try{
    await env.reset();env.storage.removeItem(draftKey);
    if(await env.reload()){page=await env.page();$('draft').value='';$('recover').checked=true;render(await env.live());setStatus('idle','');}
  } catch{setStatus('blocked','شروع دوباره ممکن نشد.');}
  finally{busy=false;$('reset').disabled=false;}
});
if(fromStorage.attempted===page)setStatus('restored','نسخهٔ جدید بارگذاری شد و متن برگشت. دوباره «مرحلهٔ بعد» رو بزن.');
