/* অফলাইন ক্যাশ: ফাইল বদলালে VERSION বাড়িয়ে দিন */
var VERSION='prostuti-v14';
var FILES=['./','index.html','css/style.css','js/data.js','js/content.js','js/cards-extra.js','js/sync-config.js','js/app.js','assets/logo.svg','assets/hero.svg','assets/pattern-light.svg','assets/pattern-dark.svg','manifest.webmanifest'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(VERSION).then(function(c){return c.addAll(FILES);}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==VERSION;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));});
/* আগে নেটওয়ার্ক, না পেলে ক্যাশ; তাই নতুন পরিবর্তন সাথে সাথে দেখা যায় */
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET')return;
  /* অন্য সাইটের অনুরোধ (যেমন Firebase) ক্যাশ ছাড়াই সরাসরি যায় */
  if(new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(function(r){
    if(r&&r.ok&&new URL(e.request.url).origin===location.origin){var cp=r.clone();caches.open(VERSION).then(function(c){c.put(e.request,cp);});}
    return r;
  }).catch(function(){return caches.match(e.request,{ignoreSearch:true}).then(function(m){return m||caches.match('index.html');});}));
});

/* নোটিফিকেশনে চাপ দিলে সাইটটি সামনে আনা */
self.addEventListener("notificationclick",function(e){
  e.notification.close();
  var url=(e.notification.data&&e.notification.data.url)||"./index.html#today";
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(function(list){
    for(var i=0;i<list.length;i++){if("focus" in list[i])return list[i].focus();}
    if(self.clients.openWindow)return self.clients.openWindow(url);
  }));
});
