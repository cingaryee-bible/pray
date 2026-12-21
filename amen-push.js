importScripts('/reminder-store.js?v=1');
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
  event.waitUntil((async()=>{
    const setting=await self.amenReminderStore.read().catch(()=>null);
    const body=setting?.message || (setting?.lang === 'th' ? 'ให้เวลาตัวเองสักหนึ่งนาทีนะ' : setting?.lang === 'ja' ? '1分だけ、自分のためにひと息つきませんか。' : setting?.lang === 'ko' ? '나를 위해 딱 1분만 쉬어 가세요.' : setting?.lang === 'en' ? 'Take a minute for yourself.' : '留一分鐘給自己');
    await self.registration.showNotification('🔔✨',{
      body, icon:'/assets/icons/amen-192.png?v=2', tag:'amen-reminder',
      lang:setting?.lang || 'zh-Hant', renotify:true
    });
  })());
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for (const tab of tabs) {
      const u=new URL(tab.url);
      if(u.origin===self.location.origin && /^\/(?:hk\/?|th\/?|ja\/?|ko\/?|en\/?|zh-han[ts]\/?)?(?:index\.html)?$/.test(u.pathname)) return tab.focus();
    }
    return self.clients.openWindow('/');
  })());
});
