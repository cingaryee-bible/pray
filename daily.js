(() => {
  'use strict';
  // Refresh the existing push worker without asking for permission or changing subscriptions.
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistration('/').then(reg=>{
      if (reg?.active && new URL(reg.active.scriptURL).pathname==='/amen-push.js') return reg.update();
    }).catch(()=>{});
  }
  const $=id=>document.getElementById(id);
  const dialog=$('daily-dialog'), form=$('daily-form'), options=$('daily-options');
  const clock=$('daily-clock'), custom=$('daily-text'), save=$('daily-save');
  const help=$('daily-help'), feedback=$('daily-feedback'), home=$('daily-home');
  const test=$('daily-test'), off=$('daily-off'), store=window.amenReminderStore;
  const {choose:say,ui}=window.amenLanguage;
  const zone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone;
  const installed=()=>matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const needsHome=()=> (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1)) && !installed();
  const supported=()=>window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
  let current, config, busy=false, generation=0;
  function choices(){
    const name=window.amenRecipient.mention();
    return {
      quiet:say('留一分鐘給自己。','留一分鐘畀自己。'),
      talk:window.amenLanguage.t('welcome').replace('{name}',name),
      thanks:say('今天有哪件小事讓你想說聲謝謝？','今日有咩小事，令你想講聲多謝？'),
      care:say('此刻，你想為誰禱告？','呢一刻，你想為邊個祈禱？'),
      rest:say('累了嗎？在{name}面前歇一歇吧。','攰嗎？喺{name}面前抖一抖啦。').replace('{name}',name),
      custom:ui('自訂內容')
    };
  }
  function showMessage(text='',error=false){
    feedback.textContent=ui(text);
    feedback.toggleAttribute('data-error',error);
  }
  function hint(text=''){
    help.textContent=ui(text);
    help.hidden=!text;
  }
  const inactive=()=>say('每日推送服務暫未就緒，請稍後再試。','每日推送服務暫時未連上，請遲啲再試。');
  const blocked=()=>say('請先在裝置或瀏覽器設定中，允許禱告信箱傳送通知。','請先去裝置或瀏覽器設定，允許禱告信箱發送通知。');
  function selected(){return form.elements.sentence?.value || 'quiet';}
  function message(){return selected()==='custom'?custom.value.trim():choices()[selected()];}
  let testUntil=0, timer;
  function updateTest(){
    clearTimeout(timer);
    const left=Math.max(0,testUntil-Date.now());
    const changed=current && (current.message!==message() || current.clock!==clock.value || current.zone!==zone());
    test.disabled=busy || !current || !supported() || Notification.permission!=='granted' || changed || left>0;
    test.textContent=left && window.amenLanguage.isThai() ? `ลองอีกครั้งใน ${Math.ceil(left/1000)} วินาที` : left && window.amenLanguage.isJapanese() ? `${Math.ceil(left/1000)}秒後に再試行` : left && window.amenLanguage.isKorean() ? `${Math.ceil(left/1000)}초 후 다시 시도` : left && window.amenLanguage.isEnglish() ? `Try again in ${Math.ceil(left/1000)}s` : ui(left ? Math.ceil(left/1000)+' 秒後再試' : changed ? '請先儲存修改' : '發送測試通知');
    if(left && dialog.open) timer=setTimeout(updateTest,(left-1)%1000+1);
  }
  document.addEventListener('visibilitychange',()=>{if(dialog.open && !document.hidden) updateTest();});
  function draw(){
    const enabled=!!current;
    $('daily-entry').hidden=selected()!=='custom';
    custom.disabled=busy || selected()!=='custom';
    custom.required=selected()==='custom';
    $('daily-at').textContent=clock.value;
    $('daily-preview').textContent=message() || custom.placeholder;
    save.textContent=ui(enabled?'儲存修改':'開啟每日提醒');
    save.hidden=!supported() || needsHome();
    save.disabled=busy || !config?.running || !message() || !clock.value || (supported() && Notification.permission==='denied');
    form.querySelector('.daily-controls').hidden=!enabled;
    updateTest();
    off.disabled=options.disabled=clock.disabled=busy;
    dialog.querySelector('header button').disabled=busy && !!config;
  }
  async function api(action, data){
    const res=await fetch('https://pray-reminders.cingaryee.workers.dev/api/reminders/'+action,{
      cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(15000),
      ...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
    });
    const value=await res.json();
    if(action==='test' && res.status===429 && value.error==='wait'){
      testUntil=Date.now()+(value.retryMs ?? 10000);
    }
    if(!res.ok) throw Error(value.error||'failed');
    return value;
  }
  function credentials(value){return {endpoint:value.endpoint,token:value.token};}
  function render(){
    home.textContent=say('如何加入主畫面？','點樣加到主畫面？');
    const presets=choices();
    options.querySelectorAll('label').forEach(el=>el.remove());
    for(const [key,label] of Object.entries(presets)){
      const line=document.createElement('label');
      const input=document.createElement('input');
      input.name='sentence'; input.type='radio'; input.value=key;
      input.checked=key===(current?.choice || 'quiet');
      line.append(input,label);
      options.append(line);
    }
    custom.placeholder=say('寫一句給自己的提醒','寫一句畀自己嘅提醒');
    custom.value=current?.choice==='custom'?current.message:'';
    clock.value=current?.clock || '21:00';
    $('daily-zone').textContent=say('使用裝置目前的時區','用呢部裝置而家嘅時區')+' · '+zone();
    $('daily-privacy').textContent=say('提醒文字只存在本機，不受禱告密碼保護，可能出現在鎖定畫面。','提醒文字只存在呢部機，唔受禱告密碼保護，可能會喺鎖定畫面顯示。');
    draw();
  }
  async function open(){
    if(busy && config) return;
    const id=++generation;
    $('settings-dialog').close();
    current=null; config=null; home.hidden=true; busy=true;
    render(); showMessage(); hint('正在檢查通知設定⋯');
    dialog.showModal();
    dialog.querySelector('.preferences-dialog-body').scrollTop=0;
    try{
      const saved=await store.read();
      if(id!==generation) return;
      current=saved;
      render();
      if(needsHome()){
        home.hidden=false;
        hint('需要 iOS 或 iPadOS 16.4 或以上版本。');
      }else if(!supported()){
        hint('此瀏覽器不支援網頁推送，請使用支援通知的瀏覽器。');
      }else if(Notification.permission==='denied'){
        hint(blocked());
      }else{
        const result=await api('config');
        if(id!==generation) return;
        config=result;
        hint(!config.running?inactive():current && Notification.permission!=='granted'?blocked():'');
        if(current && config.running && Notification.permission==='granted') showMessage(current.zone!==zone()?'裝置時區已改變，請儲存修改以更新。':current.message!==message()?'請儲存修改以更新通知文字。':'每日提醒已開啟。');
      }
    }catch(e){if(id===generation) hint(e.message==='offline'?inactive():'未能讀取設定，請檢查網絡連線及瀏覽器儲存權限。');}
    finally{if(id===generation){busy=false;draw();}}
  }
  async function run(fn){
    if(busy) return;
    busy=true; showMessage('處理中⋯'); draw();
    try{await fn();}
    catch(e){
      const errors={
        denied:blocked(), offline:inactive(), wait:'請稍後再試。', expired:'訂閱已過期，請停用後重新開啟。',
        permission:'未獲通知權限，未有開啟提醒。',failed:'未能發出測試通知，請稍後再試。'
      };
      showMessage(errors[e.message] || '操作未完成，請檢查網絡及通知權限後再試。',true);
    }finally{
      busy=false; draw();
      if(dialog.open) feedback.scrollIntoView({block:'nearest'});
      else clear();
    }
  }
  async function getRegistration(){
    await navigator.serviceWorker.register('/amen-push.js',{scope:'/',updateViaCache:'none'});
    return Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('unavailable')),15000))]);
  }
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(save.disabled) return;
    const choice=selected(), body=message(), time=clock.value;
    run(async()=>{
      const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
      if(permission!=='granted'){ if(permission==='denied') hint(blocked()); throw Error('permission'); }
      const reg=await getRegistration();
      const key=Uint8Array.from(atob(config.publicKey.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
      const oldSub=await reg.pushManager.getSubscription();
      const sub=oldSub || await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
      const value={endpoint:sub.endpoint,token:current?.token||token(),clock:time,zone:zone(),choice,message:body,lang:document.documentElement.lang};
      try{
        await store.write(value);
        await api('save',{...credentials(value),clock:time,zone:value.zone});
      }catch(err){
        await store.write(current).catch(()=>{});
        if(!oldSub) await sub.unsubscribe().catch(()=>{});
        throw err;
      }
      if(current && current.endpoint!==sub.endpoint) await api('remove',credentials(current)).catch(()=>{});
      current=value;
      hint();
      showMessage(window.amenLanguage.isThai() ? `ตั้งให้แจ้งเตือนทุกวันเวลา ${time} น. แล้ว` : window.amenLanguage.isJapanese() ? `毎日${time}に通知するよう設定しました。` : window.amenLanguage.isKorean() ? `매일 ${time}에 알림을 받도록 설정했어요.` : window.amenLanguage.isEnglish() ? `Daily reminder saved for ${time}.` : '已儲存，每日 '+time+' 提醒你。');
    });
  });
  test.addEventListener('click',()=>run(async()=>{
    testUntil=Date.now()+10000;
    updateTest();
    await api('test',credentials(current));
    showMessage('已發送測試通知，請查看通知中心。');
  }));
  off.addEventListener('click',()=>run(async()=>{
    await api('remove',credentials(current));
    const reg=await navigator.serviceWorker?.getRegistration('/').catch(()=>null);
    const sub=await reg?.pushManager?.getSubscription().catch(()=>null);
    if(sub && sub.endpoint===current.endpoint) await sub.unsubscribe().catch(()=>{});
    await store.write(null);
    testUntil=0; current=null; render();
    showMessage('已停用每日提醒。');
  }));
  function clear(){
    current=null; config=null; custom.value=''; $('daily-preview').textContent='';
  }
  form.addEventListener('input',()=>{ showMessage(); draw(); });
  options.addEventListener('change',()=>{if(selected()==='custom') custom.focus();});
  $('daily-button').addEventListener('click',open);
  home.addEventListener('click',()=>{dialog.close();const guide=$('home-screen-dialog');guide.querySelector('details').open=true;guide.showModal();guide.querySelector('.preferences-dialog-body').scrollTop=0;});
  dialog.addEventListener('cancel',e=>{if(busy && config)e.preventDefault();});
  dialog.addEventListener('close',()=>{
    clearTimeout(timer);
    generation++;
    if(!busy || !config) clear();
    if(!document.querySelector('dialog[open]')) $('menu-button').focus({preventScroll:true});
  });
})();
