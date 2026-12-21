// Shared by the settings sheet and the push worker. Separate from all journal data.
self.amenReminderStore = (function () {
  function transact(mode, action) {
    return new Promise((resolve,reject)=>{
      const open=indexedDB.open("amen-reminder",1);
      open.onupgradeneeded=()=>open.result.createObjectStore("preferences");
      open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{
        const db=open.result;
        const tx=db.transaction("preferences",mode);
        const request=action(tx.objectStore("preferences"));
        tx.oncomplete=()=>{ db.close(); resolve(request.result); };
        tx.onabort=()=>{ db.close(); reject(tx.error); };
      };
    });
  }
  return {
    read:()=>transact('readonly',s=>s.get('daily')),
    write:value=>transact('readwrite',s=>value?s.put(value,'daily'):s.delete('daily')),
  };
})();
