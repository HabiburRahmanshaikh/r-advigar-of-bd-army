/* প্রস্তুতি কেন্দ্র: সব লজিক এক ফাইলে। data.js ও content.js আগে লোড হয়। */
(function(){
'use strict';
var KEY='army-prep-v1';
var BN='০১২৩৪৫৬৭৮৯';
function bn(s){return String(s).replace(/[0-9]/g,function(d){return BN[d];});}
function pad(n){return n<10?'0'+n:''+n;}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
var MONTHS=['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
var WDAYS=['রবিবার','সোমবার','মঙ্গলবার','বুধবার','বৃহস্পতিবার','শুক্রবার','শনিবার'];
var IDS=['A','B','C','E','F'];
var TOTAL=IDS.length*30+PRE.length;

/* ---------- সংরক্ষিত অবস্থা ---------- */
var state={start:'2026-12-15',city:'0',done:{},times:{},topics:{},cards:{known:{},custom:[],srs:{},log:{},daily:30,style:'mcq'},focus:{},viva:{},theme:'',lastBackup:'',myTimes:{d:'13:15',a:'16:00',i:'19:45'},notify:{on:false,lead:5,study:true,prayer:true,deadline:true,opt:false}};
function load(){
  try{
    var raw=localStorage.getItem(KEY);if(!raw)return;
    var s=JSON.parse(raw);if(!s||typeof s!=='object')return;
    merge(s);
  }catch(e){}
}
function merge(s){
  if(typeof s.start==='string')state.start=s.start;
  if(s.city!=null)state.city=String(s.city);
  ['done','times','topics','focus','viva'].forEach(function(k){if(s[k]&&typeof s[k]==='object')state[k]=s[k];});
  if(s.cards&&typeof s.cards==='object'){state.cards.known=s.cards.known||{};state.cards.custom=Array.isArray(s.cards.custom)?s.cards.custom:[];if(s.cards.srs&&typeof s.cards.srs==='object')state.cards.srs=s.cards.srs;if(s.cards.log&&typeof s.cards.log==='object')state.cards.log=s.cards.log;if(s.cards.daily)state.cards.daily=Number(s.cards.daily)||30;if(s.cards.style==='flip'||s.cards.style==='mcq')state.cards.style=s.cards.style;}
  if(typeof s.theme==='string')state.theme=s.theme;
  if(typeof s.lastBackup==='string')state.lastBackup=s.lastBackup;
  if(s.myTimes&&typeof s.myTimes==='object')['d','a','i'].forEach(function(k){if(typeof s.myTimes[k]==='string')state.myTimes[k]=s.myTimes[k];});
  migrateCards();
  if(s.notify&&typeof s.notify==='object')Object.keys(state.notify).forEach(function(k){if(k in s.notify)state.notify[k]=s.notify[k];});
}
var dotT=0,syncHook=null;
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(state));if(syncHook)syncHook();}
  catch(e){toast('সংরক্ষণ করা যায়নি। ব্রাউজারের স্টোরেজ বন্ধ থাকতে পারে।');return;}
  var d=document.getElementById('saveDot');
  if(d){d.classList.add('on');clearTimeout(dotT);dotT=setTimeout(function(){d.classList.remove('on');},900);}
}
load();

/* ---------- টোস্ট বার্তা (ঐচ্ছিক "ফিরিয়ে নিন" বোতামসহ) ---------- */
var toastT=0;
function toast(msg,undoFn){
  var t=document.getElementById('toast');if(!t)return;
  t.innerHTML='<span>'+esc(msg)+'</span>'+(undoFn?'<button type="button" id="toastUndo">ফিরিয়ে নিন</button>':'');
  t.classList.add('show');
  if(undoFn)document.getElementById('toastUndo').onclick=function(){undoFn();t.classList.remove('show');};
  clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove('show');},undoFn?5000:2400);
}
/* উদযাপনের রঙিন কাগজ (চলাচল কমানোর সেটিং থাকলে দেখায় না) */
function confetti(){
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  var cv=document.createElement("canvas"),W=innerWidth,H=innerHeight,ctx=cv.getContext("2d");if(!ctx)return;
  cv.width=W;cv.height=H;cv.className="confetti";document.body.appendChild(cv);
  var cols=["#1b6b57","#e0a64b","#4fb596","#e5734a","#5b8def","#b06ad9"],P=[];
  for(var i=0;i<140;i++)P.push({x:W/2+(Math.random()-.5)*W*.3,y:H*.35,vx:(Math.random()-.5)*14,vy:-Math.random()*14-4,r:Math.random()*6+4,c:cols[i%cols.length],a:Math.random()*6,s:(Math.random()-.5)*.3});
  var t0=performance.now();
  (function step(t){
    ctx.clearRect(0,0,W,H);
    P.forEach(function(p){p.vy+=.35;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.a+=p.s;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.fillStyle=p.c;ctx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);ctx.restore();});
    if(t-t0<2600)requestAnimationFrame(step);else cv.remove();
  })(t0);
}
function svgI(id,cls){return '<svg class="ic'+(cls?' '+cls:'')+'" aria-hidden="true"><use href="#'+id+'"/></svg>';}

/* হিজরি তারিখ (ব্রাউজার সমর্থন করলে) */
function hijri(d){
  try{
    var s=new Intl.DateTimeFormat('bn-BD-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}).format(d);
    return s.replace(/\s*যুগ.*$/,'').replace(/AH$/,'').trim()+' হিজরি';
  }catch(e){return '';}
}

/* ---------- তারিখ ও নামাজের সময় ---------- */
function parseD(s){var p=s.split('-').map(Number);return new Date(p[0],p[1]-1,p[2]);}
function addD(d,n){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);}
function midnight(d){return new Date(d.getFullYear(),d.getMonth(),d.getDate());}
function sameD(a,b){return a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();}
function ymd(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function dateLabel(d){return WDAYS[d.getDay()]+', '+bn(d.getDate())+' '+MONTHS[d.getMonth()];}
function dayNum(now){return Math.round((midnight(now)-parseD(state.start))/86400000)+1;}

/* ঢাকার আনুমানিক সময় (মিনিটে): ১৫ ডিসেম্বর ২০২৬ ও ১৪ জানুয়ারি ২০২৭ ধরে রৈখিক হিসাব */
var A0=new Date(2026,11,15),A1=new Date(2027,0,14);
function prayers(date,off){
  var t=(midnight(date)-A0)/(A1-A0);t=Math.max(0,Math.min(1,t));
  function L(x,y){return x+(y-x)*t+off;}
  var p={f:L(314,323),d:L(716,727),a:L(938,951),m:L(1035,1050),i:L(1115,1128)};
  /* নিজের নির্ধারিত সময় (যোহর, আসর, এশা); ফাঁকা রাখলে হিসাবের সময় */
  var my=state.myTimes||{};
  ['d','a','i'].forEach(function(k){var v=hm(my[k]);if(v!=null)p[k]=v;});
  return p;
}
function hm(s){var m=/^(\d{1,2}):(\d{2})$/.exec(String(s||''));return m?Number(m[1])*60+Number(m[2]):null;}
function fmt(m){
  m=Math.round(m);var h=Math.floor(m/60)%24,mi=m%60;
  var w=h<4?'রাত':h<6?'ভোর':h<11?'সকাল':h<15?'দুপুর':h<17?'বিকাল':h<19?'সন্ধ্যা':'রাত';
  return w+' '+bn((h%12||12)+':'+pad(mi));
}
function dur(mins){
  mins=Math.max(0,Math.round(mins));var h=Math.floor(mins/60),m=mins%60;
  return (h?bn(h)+' ঘণ্টা ':'')+bn(m)+' মিনিট';
}
function off(){return Number(state.city)||0;}

/* ---------- দিনের সময়রেখা ---------- */
function dayItems(n){
  var d=D[n],date=addD(parseD(state.start),n-1),p=prayers(date,off()),fri=date.getDay()===5;
  var wk=WEEKS.filter(function(w){return n>=w.from&&n<=w.to;})[0];
  return {date:date,fri:fri,items:[
    {k:'p',n:'ফজর',t:p.f},
    {k:'b',id:'A',t:p.f+20,dur:60,what:'ইসলামী জ্ঞান',txt:d.a+'। এর সঙ্গে তিলাওয়াত ১৫ মি।'},
    {k:'b',id:'B',t:510,dur:120,what:d.t?'লিখিত মডেল টেস্ট':'সাধারণ বিষয়',txt:d.b==='TEST'?MODEL:d.b},
    {k:'p',n:fri?'যোহর (জুমুআ)':'যোহর',t:p.d},
    {k:'b',id:'C',t:p.d+(fri?70:25),dur:60,what:(fri?'জুমুআর পর: ':'')+wk.cl,txt:d.c},
    {k:'p',n:'আসর',t:p.a},
    {k:'b',id:'D',t:p.a+10,dur:40,what:'ব্যায়াম',opt:1,txt:'হালকা দৌড় বা পুশ-আপ, মাগরিবের আগে শেষ করুন'},
    {k:'p',n:'মাগরিব',t:p.m},
    {k:'b',id:'E',t:p.m+20,dur:50,what:'ব্যবহারিক ও ভাইভা',txt:d.e},
    {k:'p',n:'এশা',t:p.i},
    {k:'b',id:'F',t:p.i+20,dur:60,what:'দিনের রিভিউ',txt:'আজকের পাঠের ১৫ মি দ্রুত রিভিশন, কালকের টপিক দেখে নেওয়া'+(d.w?', আর সপ্তাহের সারসংক্ষেপ নিজের হাতে লিখে ফেলা':'')+'। তাড়াতাড়ি ঘুমান, ফজরের জন্য।'}
  ].sort(function(a,b){return a.t-b.t;})};
}
function nowMins(){var d=new Date();return d.getHours()*60+d.getMinutes();}
/* আজকের দিনে এখন কোন ব্লক চলছে, আর পরেরটি কোনটি */
function currentBlock(n){
  var di=dayItems(n);if(!sameD(di.date,new Date()))return null;
  var m=nowMins(),cur=null,nxt=null;
  di.items.forEach(function(it){
    if(it.k!=='b')return;
    if(m>=it.t&&m<it.t+it.dur)cur=it;
    else if(it.t>m&&!nxt)nxt=it;
  });
  return {cur:cur,next:nxt};
}
function timelineHtml(n){
  var di=dayItems(n),cb=currentBlock(n),curId=cb&&cb.cur?cb.cur.id:'';
  return '<div class="tl" data-day="'+n+'">'+di.items.map(function(it){
    if(it.k==='p')return '<div class="pr"><span>'+it.n+'</span><span class="tm">'+fmt(it.t)+'</span></div>';
    var id='d'+n+'-'+it.id;
    return '<div class="blk'+(it.id===curId?' now':'')+(state.done[id]?' done':'')+'" data-b="'+it.id+'"><input type="checkbox" id="'+id+'" data-id="'+id+'"'+(state.done[id]?' checked':'')+'><label for="'+id+'"><span class="what">'+it.what+(it.opt?'<span class="opt">ঐচ্ছিক</span>':'')+'</span><span class="time">'+fmt(it.t)+' থেকে '+fmt(it.t+it.dur)+'</span><span class="txt">'+it.txt+'</span></label>'+btHtml(id,sameD(di.date,new Date()))+'</div>';
  }).join('')+'</div>';
}
/* কাজ কখন শুরু ও কখন শেষ করলেন (state.times[id]={s:"HH:MM",e:"HH:MM"}) */
function hhmm(d){return pad(d.getHours())+':'+pad(d.getMinutes());}
function tmin(s){var v=hm(s);return v==null?null:v;}
function spent(t){var a=tmin(t.s),b=tmin(t.e);if(a==null||b==null)return null;return (b-a+1440)%1440;}
function btHtml(id,isToday){
  var t=state.times[id]||{},ed=bt.edit===id,h='<div class="bt" data-bt="'+id+'">';
  if(ed){
    h+='<label class="bt-f">শুরু <input type="time" data-tt="s" data-id2="'+id+'" value="'+esc(t.s||'')+'"></label>'+
       '<label class="bt-f">শেষ <input type="time" data-tt="e" data-id2="'+id+'" value="'+esc(t.e||'')+'"></label>'+
       '<button class="btn sm" type="button" data-act="btok">ঠিক আছে</button>'+(t.s||t.e?'<button class="btn ghost sm" type="button" data-act="btclear" data-id="'+id+'">মুছুন</button>':'');
  }else if(t.s&&t.e){
    var m=spent(t);
    h+='<span class="bt-t done">✓ '+fmt(tmin(t.s))+' থেকে '+fmt(tmin(t.e))+' · <b>'+dur(m)+'</b></span><button class="linkish" type="button" data-act="btedit" data-id="'+id+'">সময় বদলান</button>';
  }else if(t.s){
    var run=isToday?(nowMins()-tmin(t.s)+1440)%1440:null;
    h+='<span class="bt-t run">▶ শুরু '+fmt(tmin(t.s))+(run!=null?' · চলছে <b class="bt-run" data-s="'+t.s+'">'+dur(run)+'</b>':'')+'</span>'+
       '<button class="btn sm stop" type="button" data-act="btend" data-id="'+id+'">■ শেষ করলাম</button><button class="linkish" type="button" data-act="btedit" data-id="'+id+'">সময় বদলান</button>';
  }else if(isToday){
    h+='<button class="btn sm go" type="button" data-act="btstart" data-id="'+id+'">▶ শুরু করলাম</button><button class="linkish" type="button" data-act="btedit" data-id="'+id+'">সময় লিখুন</button>';
  }else{
    h+='<button class="linkish" type="button" data-act="btedit" data-id="'+id+'">শুরু ও শেষের সময় লিখুন</button>';
  }
  return h+'</div>';
}
var bt={edit:''};
function repaintBt(id){
  [].forEach.call(document.querySelectorAll('[data-bt="'+id+'"]'),function(el){
    var n=Number((/^d(\d+)-/.exec(id)||[])[1]),isT=n?sameD(addD(parseD(state.start),n-1),new Date()):false;
    el.outerHTML=btHtml(id,isT);
  });
}
function markDone(id,on){
  if(on)state.done[id]=1;else delete state.done[id];
  [].forEach.call(document.querySelectorAll('input[data-id="'+id+'"]'),function(cb){cb.checked=on;var bl=cb.closest('.blk');if(bl)bl.classList.toggle('done',on);});
  var m=/^d(\d+)-/.exec(id);
  if(on&&m&&dayDone(Number(m[1]))===5){confetti();toast('মাশাআল্লাহ! দিন '+bn(m[1])+'-এর সব ব্লক শেষ।');}
}
function dayDone(n){var c=0;IDS.forEach(function(k){if(state.done['d'+n+'-'+k])c++;});return c;}
/* একটি দিনে "শুরু/শেষ" অনুযায়ী আসলে কত মিনিট পড়েছেন */
function dayStudyMin(n){var m=0;['A','B','C','D','E','F'].forEach(function(k){var t=state.times['d'+n+'-'+k];if(t){var x=spent(t);if(x)m+=x;}});return m;}
function dayChipTxt(c){return bn(Math.round(c/5*100))+'% · '+bn(c)+'/'+bn(5);}
/* প্ল্যান পাতার উপরের সারাংশ */
function planSumHtml(){
  var done=0,full=0,started=0,mins=0,mDays=0,cur=Math.min(30,Math.max(0,dayNum(new Date())));
  for(var n=1;n<=30;n++){var c=dayDone(n);done+=c;if(c===5)full++;if(c>0)started++;var m=dayStudyMin(n);if(m){mins+=m;mDays++;}}
  var pct=Math.round(done/150*100),target=cur*5,pace=target?Math.round(Math.min(done,target)/target*100):0;
  var tc=cur>=1?dayDone(cur):0,tm=cur>=1?dayStudyMin(cur):0;
  return '<div class="psum-top"><div class="psum-big"><b>'+bn(pct)+'%</b><span>৩০ দিনের মোট কাজ সম্পন্ন</span></div>'+
    '<div class="track psum-bar"><i style="width:'+pct+'%"></i></div><p class="note">'+bn(done)+' / ১৫০টি পড়ার ব্লক শেষ</p></div>'+
    '<div class="psum-grid">'+
    '<div><b>'+(cur>=1&&cur<=30?bn(Math.round(tc/5*100))+'%':'–')+'</b><span>আজ সম্পন্ন ('+bn(tc)+'/৫)</span></div>'+
    '<div><b>'+(target?bn(pace)+'%':'–')+'</b><span>আজ পর্যন্ত লক্ষ্যের কতটা ('+bn(Math.min(done,target))+'/'+bn(target)+')</span></div>'+
    '<div><b>'+bn(full)+'</b><span>দিন পুরো শেষ (৫/৫)</span></div>'+
    '<div><b>'+bn(started)+'</b><span>দিন কাজ শুরু হয়েছে</span></div>'+
    '<div><b>'+(mins?dur(mins):'–')+'</b><span>মোট পড়ার সময় (শুরু-শেষ অনুযায়ী)</span></div>'+
    '<div><b>'+(tm?dur(tm):mDays?dur(Math.round(mins/mDays)):'–')+'</b><span>'+(tm?'আজ পড়েছেন':'দিনে গড় পড়া')+'</span></div>'+
    '</div>';
}
function totalDone(){
  var c=0;PRE.forEach(function(p){if(state.done[p[0]])c++;});
  for(var n=1;n<=30;n++)c+=dayDone(n);
  return c;
}
function streak(){
  var n=dayNum(new Date());if(n<1)return 0;if(n>30)n=30;
  var s=0;
  if(dayDone(n)>=3)s++;
  for(var i=n-1;i>=1;i--){if(dayDone(i)>=3)s++;else break;}
  return s;
}
function topicStats(){
  var sum=0,max=0;
  SYLLABUS.forEach(function(g,gi){g.items.forEach(function(_,i){max+=3;sum+=Number(state.topics[gi+'-'+i])||0;});});
  return {sum:sum,max:max,pct:max?Math.round(sum/max*100):0};
}
/* প্রতিটি ডিভাইস নিজের ঘরে গোনে (তারিখ@ডিভাইস), দেখানোর সময় সব ডিভাইসের যোগফল; তাই দুই জায়গার গণনা একে অপরকে মুছে না */
var DEV=(function(){try{var d=localStorage.getItem('army-prep-dev');if(!d){d=Math.random().toString(36).slice(2,8);localStorage.setItem('army-prep-dev',d);}return d;}catch(e){return 'x';}})();
function sumDay(map,day,field){var t=0;Object.keys(map||{}).forEach(function(k){if(k===day||k.indexOf(day+'@')===0){var v=map[k];t+=field?Number(v&&v[field])||0:Number(v)||0;}});return t;}
function focusOn(day){return sumDay(state.focus,day);}
function focusToday(){return focusOn(ymd(new Date()));}
function deadlineLeft(){return Math.ceil((new Date(2027,0,8)-midnight(new Date()))/86400000);}

/* ---------- ছোট UI অংশ ---------- */
function ring(pct,id){
  var r=24,c=2*Math.PI*r,off2=c*(1-pct/100);
  return '<svg class="ring" viewBox="0 0 60 60" role="img" aria-label="অগ্রগতি '+bn(pct)+' শতাংশ" id="'+id+'"><circle class="bg" cx="30" cy="30" r="'+r+'"/><circle class="fg" cx="30" cy="30" r="'+r+'" stroke-dasharray="'+c.toFixed(2)+'" stroke-dashoffset="'+off2.toFixed(2)+'"/><text x="30" y="31">'+bn(pct)+'%</text></svg>';
}
function statsHtml(n){
  var pct=Math.round(totalDone()/TOTAL*100),dl=deadlineLeft();
  return '<div class="stats">'+
   '<div class="stat">'+ring(pct,'ringAll')+'<div><div class="lab">মোট অগ্রগতি</div><div class="val" id="stTotal">'+bn(totalDone())+'<small> / '+bn(TOTAL)+'</small></div></div></div>'+
   '<div class="stat" title="যেদিন অন্তত ৩টি ব্লক শেষ, সেদিন গোনা হয়"><span class="si g">'+svgI('i-today')+'</span><div><div class="lab">টানা দিন</div><div class="val" id="stStreak">'+bn(streak())+'<small> দিন</small></div></div></div>'+
   '<div class="stat" title="আজকের ৫টি পড়ার ব্লকের (ইসলামী জ্ঞান, সাধারণ বিষয়, যোহরের পর, মাগরিবের পর, রিভিউ) কয়টিতে টিক দিয়েছেন"><span class="si">'+svgI('i-plan')+'</span><div><div class="lab">আজ পড়া শেষ</div><div class="val" id="stToday">'+bn(dayDone(n))+'<small> / '+bn(5)+' ব্লক</small></div></div></div>'+
   '<a class="stat" href="#focus" style="text-decoration:none;color:inherit"><span class="si">'+svgI('i-focus')+'</span><div><div class="lab">আজ ফোকাস</div><div class="val" id="stFocus">'+bn(focusToday())+'<small> মি</small></div></div></a>'+
   '<a class="stat" href="#apply" style="text-decoration:none;color:inherit"><span class="si g">'+svgI('i-apply')+'</span><div><div class="lab">আবেদনের বাকি</div><div class="val">'+(dl>0?bn(dl)+'<small> দিন</small>':'<small>শেষ</small>')+'</div></div></a>'+
  '</div>';
}
function refreshStats(){
  var n=Math.min(30,Math.max(1,dayNum(new Date())));
  var set=function(id,h){var e=document.getElementById(id);if(e)e.innerHTML=h;};
  set('stTotal',bn(totalDone())+'<small> / '+bn(TOTAL)+'</small>');
  set('stStreak',bn(streak())+'<small> দিন</small>');
  set('stToday',bn(dayDone(n))+'<small> / '+bn(5)+' ব্লক</small>');
  set('stFocus',bn(focusToday())+'<small> মি</small>');
  var rg=document.getElementById('ringAll');
  if(rg){var pct=Math.round(totalDone()/TOTAL*100),c=2*Math.PI*24;rg.querySelector('.fg').setAttribute('stroke-dashoffset',(c*(1-pct/100)).toFixed(2));rg.querySelector('text').textContent=bn(pct)+'%';}
  for(var i=1;i<=30;i++){
    var chip=document.getElementById('chip'+i);
    if(chip){var c2=dayDone(i);chip.textContent=dayChipTxt(c2);chip.classList.toggle('full',c2===5);}
    var dt=document.getElementById('dtm'+i);if(dt){var dm=dayStudyMin(i);dt.hidden=!dm;dt.textContent='⏱ '+dur(dm);}
  }
  var ps=document.getElementById('planSum');if(ps)ps.innerHTML=planSumHtml();
  var pc=document.getElementById('preCount');
  if(pc){var k=0;PRE.forEach(function(p){if(state.done[p[0]])k++;});pc.textContent=bn(k)+'/'+bn(PRE.length);}
  for(var j=1;j<=30;j++){var mb=document.getElementById('mini'+j);if(mb)mb.style.width=(dayDone(j)/5*100)+'%';}
  WEEKS.forEach(function(w){
    var e=document.getElementById('wk'+w.n);if(!e)return;var p=weekPct(w);
    e.style.width=p+'%';var c3=document.getElementById('wkc'+w.n);if(c3)c3.textContent=bn(p)+'%';
  });
  var tv=document.getElementById('tvBar');
  if(tv){var dn=dayDone(Number(tv.dataset.n));tv.style.width=(dn/5*100)+'%';var tl=document.getElementById('tvLab');if(tl)tl.textContent=bn(dn)+' / '+bn(5)+' ব্লক';}
}
function weekPct(w){var c=0;for(var n=w.from;n<=w.to;n++)c+=dayDone(n);return Math.round(c/((w.to-w.from+1)*5)*100);}
function nextPrayer(){
  var now=new Date(),mins=now.getHours()*60+now.getMinutes()+now.getSeconds()/60;
  var p=prayers(now,off()),list=[['ফজর',p.f],['যোহর',p.d],['আসর',p.a],['মাগরিব',p.m],['এশা',p.i]];
  for(var i=0;i<list.length;i++){if(list[i][1]>mins)return {n:list[i][0],t:list[i][1],left:list[i][1]-mins};}
  var pt=prayers(addD(now,1),off());
  return {n:'ফজর',t:pt.f,left:pt.f+1440-mins};
}
function nextHtml(){var x=nextPrayer();return 'পরের নামাজ: '+x.n+' <b>'+fmt(x.t)+'</b> <span>(আর '+dur(x.left)+')</span>';}

/* ---------- আজকের অনুপ্রেরণা (প্রতিদিন একটি) ---------- */
var QUOTES=[
 ["নিশ্চয়ই কষ্টের সঙ্গেই স্বস্তি আছে।","সূরা ইনশিরাহ, ৬"],
 ["আল্লাহ কাউকে তার সাধ্যের বাইরে দায়িত্ব দেন না।","সূরা বাকারা, ২৮৬"],
 ["হে আমার রব, আমার জ্ঞান বাড়িয়ে দিন।","সূরা ত্বহা, ১১৪"],
 ["যারা জানে আর যারা জানে না, তারা কি সমান হতে পারে?","সূরা যুমার, ৯"],
 ["নিশ্চয়ই আল্লাহ ধৈর্যশীলদের সঙ্গে আছেন।","সূরা বাকারা, ১৫৩"],
 ["মানুষ তা-ই পায়, যার জন্য সে চেষ্টা করে।","সূরা নাজম, ৩৯"],
 ["যখন দৃঢ় সংকল্প করবে, তখন আল্লাহর ওপর ভরসা করবে।","সূরা আলে ইমরান, ১৫৯"],
 ["আল্লাহ কোনো জাতির অবস্থা বদলান না, যতক্ষণ না তারা নিজেরা নিজেদের অবস্থা বদলায়।","সূরা রাদ, ১১"],
 ["তোমরা আল্লাহর রহমত থেকে নিরাশ হয়ো না।","সূরা যুমার, ৫৩"],
 ["আল্লাহর কাছে সবচেয়ে প্রিয় আমল সেটি, যা নিয়মিত করা হয়, যদিও তা অল্প।","সহীহ বুখারী ও মুসলিম"],
 ["যে ব্যক্তি জ্ঞানের সন্ধানে পথ চলে, আল্লাহ তার জন্য জান্নাতের পথ সহজ করে দেন।","সহীহ মুসলিম"],
 ["শক্তিশালী মুমিন দুর্বল মুমিনের চেয়ে উত্তম ও আল্লাহর কাছে বেশি প্রিয়; যা উপকারী তাতে আগ্রহী হও, আল্লাহর সাহায্য চাও, হতাশ হয়ো না।","সহীহ মুসলিম"],
 ["আল্লাহর রাস্তায় এক দিন সীমান্ত পাহারা দুনিয়া ও তার সবকিছুর চেয়ে উত্তম।","সহীহ বুখারী"],
 ["তোমাদের মধ্যে সর্বোত্তম সে, যে কুরআন শেখে ও শেখায়।","সহীহ বুখারী"],
 ["আমার তাওফিক শুধু আল্লাহর পক্ষ থেকে; তাঁর ওপরই ভরসা করি।","সূরা হুদ, ৮৮"]
];
function quoteHtml(){
  var d=new Date(),i=Math.floor((midnight(d)-new Date(2026,0,1))/86400000);i=((i%QUOTES.length)+QUOTES.length)%QUOTES.length;
  var q=QUOTES[i];return '<figure class="quote"><blockquote>'+q[0]+'</blockquote><figcaption>'+q[1]+'</figcaption></figure>';
}
function cardsMiniHtml(){
  var L=dayTotal(),lim=Number(state.cards.daily)||30,t=today(),due=0;
  allCards().forEach(function(c){var r=rec(c);if(r&&r.due<=t)due++;});
  var newLeft=lim>=999?0:Math.max(0,lim-L.nw);
  return '<a class="card mini-cards" href="#cards"><span class="si">'+svgI('i-cards')+'</span><div style="flex:1;min-width:0"><div class="t">আজকের ফ্ল্যাশকার্ড</div><div class="s">ঝালাই বাকি '+bn(due)+'টি · নতুন বাকি '+(lim>=999?'সীমা নেই':bn(newLeft)+'টি')+'</div><div class="mc-row"><span class="chip">জানা ছিল '+bn(L.knew)+'</span><span class="chip gold">নতুন শিখেছি '+bn(L.learned)+'</span></div></div><span class="btn sm">শুরু করুন</span></a>';
}

/* ---------- ভিউ: আজ ---------- */
var tvDay=0; /* আজ পাতায় কোন দিন দেখানো হচ্ছে (০ = নিজে থেকে) */
function greet(){var h=new Date().getHours();return h<5?'শুভ রাত্রি':h<12?'শুভ সকাল':h<17?'শুভ দুপুর':h<19?'শুভ বিকেল':'শুভ সন্ধ্যা';}
function nowCardHtml(n){
  var cb=currentBlock(n);if(!cb)return '';
  if(cb.cur)return '<div class="nowcard"><span class="pulse"></span><div style="flex:1;min-width:0"><div class="t">এখন: '+cb.cur.what+'</div><div class="s">'+fmt(cb.cur.t+cb.cur.dur)+' পর্যন্ত · আর '+dur(cb.cur.t+cb.cur.dur-nowMins())+'</div></div><a class="btn sm" href="#focus">টাইমার চালু</a></div>';
  if(cb.next)return '<div class="nowcard"><span class="badge">পরের কাজ</span><div style="flex:1;min-width:0"><div class="t">'+cb.next.what+'</div><div class="s">'+fmt(cb.next.t)+' থেকে · আর '+dur(cb.next.t-nowMins())+'</div></div></div>';
  return '<div class="nowcard"><span class="badge">আজকের কাজ শেষ</span><div class="s">দিনের রিভিউ হয়ে গেলে তাড়াতাড়ি ঘুমিয়ে পড়ুন। আল্লাহ সহজ করুন।</div></div>';
}
function vToday(){
  var now=new Date(),n=dayNum(now),inR=n>=1&&n<=30,auto=inR?n:(n<1?1:30);
  var shown=tvDay||auto,hj=hijri(now);
  var status=inR?'দিন '+bn(n)+' / '+bn(30):(n<1?'প্রস্তুতি শুরু হবে '+dateLabel(parseD(state.start)):'৩০ দিনের প্ল্যান শেষ হয়েছে');
  var dd=dayDone(shown);
  var h='<section class="hero"><div><p style="margin:0 0 2px;color:var(--gold);font-weight:600">'+greet()+'</p><h1>আজকের প্রস্তুতি</h1><p>'+dateLabel(now)+' · '+status+'</p>'+(hj?'<span class="hijri">'+esc(hj)+'</span><br>':'')+
    '<div class="next" id="nextP">'+nextHtml()+'</div>'+
    '<div class="today-bar"><div class="lab"><span>দিন '+bn(shown)+'-এর অগ্রগতি</span><span id="tvLab">'+bn(dd)+' / '+bn(5)+' ব্লক</span></div><div class="track big"><i id="tvBar" data-n="'+shown+'" style="width:'+(dd/5*100)+'%"></i></div></div>'+
    '</div><img src="assets/hero.svg" alt="খোলা বই ও অর্ধচন্দ্রের ছবি"></section>';
  h+=statsHtml(inR?n:auto);
  h+='<div class="today-grid"><div class="tg-main">';
  var title=shown===n?'আজকের সময়সূচি':'দিন '+bn(shown)+'-এর সময়সূচি'+(inR?'':' (নমুনা)');
  h+='<div class="daynav"><h2>'+title+'</h2>'+
     '<button class="btn ghost" type="button" data-act="tvday" data-d="-1"'+(shown<=1?' disabled':'')+' aria-label="আগের দিন">← আগের দিন</button>'+
     (shown!==auto?'<button class="btn ghost" type="button" data-act="tvday" data-d="0">আজ</button>':'')+
     '<button class="btn ghost" type="button" data-act="tvday" data-d="1"'+(shown>=30?' disabled':'')+' aria-label="পরের দিন">পরের দিন →</button></div>';
  h+='<div id="nowBox">'+nowCardHtml(shown)+'</div>';
  h+='<div class="card">'+timelineHtml(shown)+'</div>';
  h+='</div><aside class="tg-side">'+quoteHtml()+cardsMiniHtml();
  h+='<h2 class="sec">দ্রুত শুরু করুন</h2><div class="row quick">'+
    '<a class="btn" href="#focus">'+svgI('i-focus')+'ফোকাস টাইমার</a><a class="btn ghost" href="#cards">'+svgI('i-cards')+'ফ্ল্যাশকার্ড</a><a class="btn ghost" href="#viva">'+svgI('i-viva')+'ভাইভা অনুশীলন</a><a class="btn ghost" href="#syllabus">'+svgI('i-syl')+'সিলেবাস ট্র্যাকার</a></div>';
  h+='</aside></div>';
  if(!inR)h+='<p class="note" style="margin-top:14px">৩০ দিনের প্ল্যান সরাতে "৩০ দিনের প্ল্যান" পাতায় শুরুর তারিখ বদলান।</p>';
  h+='<h2 class="sec">রিমাইন্ডার ও নোটিফিকেশন</h2><div id="remindBox">'+remindHtml()+'</div>';
  return h;
}

/* ---------- ভিউ: প্ল্যান ---------- */
function vPlan(){
  var today=new Date(),h='<h1 class="page-title">৩০ দিনের প্ল্যান</h1><p class="page-sub">প্রতিটি ব্লকের সময় নামাজের সঙ্গে বাঁধা। শুরুর তারিখ, শহর বা নিজের নামাজের সময় বদলালে ব্লকগুলো নিজে থেকে সরে যায়।</p>';
  h+='<section class="card psum" id="planSum" aria-label="অগ্রগতির সারাংশ">'+planSumHtml()+'</section>';
  h+='<div class="card row"><div class="field"><label for="startDate">প্রস্তুতি শুরুর তারিখ</label><input type="date" id="startDate" value="'+state.start+'"></div>'+
     '<div class="field"><label for="city">নামাজের সময়ের শহর</label><select id="city">'+
     [['0','ঢাকা ও আশপাশ'],['-5','চট্টগ্রাম (−৫ মি)'],['-6','সিলেট (−৬ মি)'],['3','খুলনা (+৩ মি)'],['7','রাজশাহী (+৭ মি)'],['8','রংপুর (+৮ মি)'],['1','বরিশাল (+১ মি)']].map(function(o){return '<option value="'+o[0]+'"'+(state.city===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+
     '</select></div></div>';
  h+='<div class="card" style="margin-top:12px"><h3 style="margin:0 0 4px">আমার নামাজের সময়</h3><p class="note" style="margin:0 0 10px">যে ওয়াক্ত নির্দিষ্ট সময়ে পড়েন, তা এখানে দিন। ফাঁকা রাখলে সময়সূচির হিসাব ধরা হবে। ফজর ও মাগরিব সময়সূচি অনুযায়ী।</p><div class="row">'+
     [['d','যোহর (জুমুআও)'],['a','আসর'],['i','এশা']].map(function(o){return '<div class="field"><label for="my_'+o[0]+'">'+o[1]+'</label><input type="time" id="my_'+o[0]+'" data-my="'+o[0]+'" value="'+esc(state.myTimes[o[0]]||'')+'"></div>';}).join('')+'</div></div>';
  var cur=dayNum(today);
  h+='<div class="plan-tools"><button class="btn sm" type="button" data-act="gotoday">আজকের দিনে যান</button><button class="btn ghost sm" type="button" data-act="openall" data-o="1">সব খুলুন</button><button class="btn ghost sm" type="button" data-act="openall" data-o="0">সব বন্ধ করুন</button><button class="btn ghost sm" type="button" data-act="print">প্রিন্ট করুন</button></div>';
  WEEKS.forEach(function(w){
    var wp=weekPct(w);
    h+='<section class="week"><h2>সপ্তাহ '+bn(w.n)+': '+w.title+' <span class="chip" id="wkc'+w.n+'">'+bn(wp)+'%</span></h2><p class="sub">দিন '+bn(w.from)+'–'+bn(w.to)+'। '+w.sub+'</p><div class="track wk-bar"><i id="wk'+w.n+'" style="width:'+wp+'%"></i></div>';
    for(var n=w.from;n<=w.to;n++){
      var di=dayItems(n),d=D[n],isT=sameD(di.date,today),c=dayDone(n),past=n<cur;
      h+='<details class="day'+(isT?' today':'')+(past?' past':'')+'" id="day'+n+'" data-n="'+n+'"'+((cur>=1&&cur<=30?n===cur:n===1)?' open':'')+'><summary><span class="dn">দিন '+bn(n)+'</span><span class="dd">'+dateLabel(di.date)+'</span>'+
        '<span class="mini" aria-hidden="true"><i id="mini'+n+'" style="width:'+(c/5*100)+'%"></i></span>'+
        '<span class="chip'+(c===5?' full':'')+'" id="chip'+n+'">'+dayChipTxt(c)+'</span>'+'<span class="chip tm" id="dtm'+n+'"'+(dayStudyMin(n)?'':' hidden')+'>⏱ '+dur(dayStudyMin(n))+'</span>'+(di.fri?'<span class="chip gold">জুমুআ</span>':'')+(d.t?'<span class="chip gold">মডেল টেস্ট</span>':'')+(isT?'<span class="chip today">আজ</span>':'')+'</summary>'+timelineHtml(n)+'</details>';
    }
    h+='</section>';
  });
  return h;
}

/* ---------- ভিউ: সিলেবাস ---------- */
var LVL=['শুরু হয়নি','পড়েছি','ঝালাই করেছি','দখলে'];
function vSyllabus(){
  var ts=topicStats();
  var h='<h1 class="page-title">সিলেবাস ট্র্যাকার</h1><p class="page-sub">প্রতিটি বিষয়ে নিজের দখল চিহ্নিত করুন। শেষ ১০ দিনে যেগুলোতে ১ বা ০ আছে, সেগুলোতে বেশি সময় দিন।</p>';
  h+='<div class="card"><div class="grp-h"><h3>সব মিলিয়ে</h3><span class="chip" id="topPct">'+bn(ts.pct)+'%</span></div><div class="track"><i id="topBar" style="width:'+ts.pct+'%"></i></div>'+
     '<div class="legend"><span>১ = পড়েছি</span><span>২ = ঝালাই করেছি</span><span>৩ = দখলে</span><span>আবার চাপলে চিহ্ন উঠে যাবে</span></div>'+
     '<div class="filters"><input type="search" id="sylQ" placeholder="বিষয় খুঁজুন, যেমন: জাকাত" aria-label="বিষয় খুঁজুন" value="'+esc(syl.q)+'">'+
     '<div class="seg" role="group" aria-label="ছাঁকনি">'+[['all','সব'],['weak','দুর্বল (০–১)'],['mid','ঝালাই (২)'],['strong','দখলে (৩)']].map(function(o){return '<button type="button" data-act="sylf" data-f="'+o[0]+'" aria-pressed="'+(syl.f===o[0])+'">'+o[1]+'</button>';}).join('')+'</div></div>'+
     '<p class="note" id="sylCount" style="margin:8px 0 0"></p></div>';
  SYLLABUS.forEach(function(g,gi){
    var sum=0;g.items.forEach(function(_,i){sum+=Number(state.topics[gi+'-'+i])||0;});
    var pct=Math.round(sum/(g.items.length*3)*100);
    h+='<section class="card grp"><div class="grp-h"><h3>'+g.g+'</h3><span class="chip" id="gp'+gi+'">'+bn(pct)+'%</span></div><div class="track"><i id="gb'+gi+'" style="width:'+pct+'%"></i></div>';
    g.items.forEach(function(t,i){
      var lv=Number(state.topics[gi+'-'+i])||0;
      h+='<div class="topic" data-t="'+esc(t)+'" data-lv="'+lv+'"><span class="nm">'+t+'<span class="st">'+LVL[lv]+'</span></span><span class="lv" role="group" aria-label="'+esc(t)+'">'+[1,2,3].map(function(k){return '<button type="button" data-act="lv" data-g="'+gi+'" data-i="'+i+'" data-k="'+k+'" aria-pressed="'+(lv===k)+'" title="'+LVL[k]+'">'+bn(k)+'</button>';}).join('')+'</span></div>';
    });
    h+='</section>';
  });
  return h;
}
var syl={q:'',f:'all'};
function applySylFilter(){
  var q=syl.q.trim().toLowerCase(),shown=0,total=0;
  [].forEach.call(document.querySelectorAll('.topic[data-t]'),function(el){
    var lv=Number(el.dataset.lv)||0,ok=true;total++;
    if(q&&el.dataset.t.toLowerCase().indexOf(q)<0)ok=false;
    if(syl.f==='weak'&&lv>1)ok=false;
    if(syl.f==='mid'&&lv!==2)ok=false;
    if(syl.f==='strong'&&lv!==3)ok=false;
    el.classList.toggle('hide',!ok);if(ok)shown++;
  });
  [].forEach.call(document.querySelectorAll('section.grp'),function(s){
    s.hidden=!s.querySelector('.topic[data-t]:not(.hide)');
  });
  var c=document.getElementById('sylCount');
  if(c)c.textContent=(q||syl.f!=='all')?bn(total)+'টি বিষয়ের মধ্যে '+bn(shown)+'টি দেখানো হচ্ছে':'মোট '+bn(total)+'টি বিষয়';
}
function refreshTopics(){
  var ts=topicStats();
  var e=document.getElementById('topPct');if(e)e.textContent=bn(ts.pct)+'%';
  e=document.getElementById('topBar');if(e)e.style.width=ts.pct+'%';
  SYLLABUS.forEach(function(g,gi){
    var sum=0;g.items.forEach(function(_,i){sum+=Number(state.topics[gi+'-'+i])||0;});
    var pct=Math.round(sum/(g.items.length*3)*100);
    var a=document.getElementById('gp'+gi),b=document.getElementById('gb'+gi);
    if(a)a.textContent=bn(pct)+'%';if(b)b.style.width=pct+'%';
  });
}

/* ---------- ভিউ: ফ্ল্যাশকার্ড ----------
   প্রতিদিনের সেট: আজ যেগুলো ঝালাইয়ের সময় হয়েছে + নির্দিষ্ট সংখ্যক নতুন কার্ড।
   স্পেসড রিপিটিশন: ঠিক বললে বাক্স (b) বাড়ে, ঝালাইয়ের বিরতি বাড়ে; ভুল হলে আবার বাক্স ১।
   গণনা: "জানা ছিল" (প্রথম দেখাতেই জানতেন), "নতুন শিখেছি" (আগে ভুল, পরে শিখেছেন)। */
var GAP=[0,1,2,4,8,16,30]; /* বাক্স অনুযায়ী পরের ঝালাই কত দিন পর */
var fc={mode:'daily',deck:'সব',queue:[],pos:0,flip:false,anim:false,extra:0,done:0,sess:{knew:0,learned:0,again:0,rev:0}};
function allCards(){
  var out=CARDS.map(function(c){return {deck:c[0],q:c[1],a:c[2],custom:false};});
  state.cards.custom.forEach(function(c,i){out.push({deck:'আমার কার্ড',q:c.q,a:c.a,custom:true,ci:i});});
  return out;
}
function ckey(c){return c.deck+'|'+c.q;}
function today(){return ymd(new Date());}
function rec(c){return state.cards.srs[ckey(c)];}
function dayLog(){var k=today()+'@'+DEV;if(!state.cards.log[k])state.cards.log[k]={knew:0,learned:0,again:0,rev:0,nw:0};return state.cards.log[k];}
/* আজকের মোট হিসাব (সব ডিভাইস মিলিয়ে) */
function dayTotal(){var d=today(),o={};['knew','learned','again','rev','nw'].forEach(function(f){o[f]=sumDay(state.cards.log,d,f);});return o;}
function isKnown(c){var r=rec(c);return !!(r&&r.st!=='learning');}
function deckHue(d){var i=DECKS.indexOf(d);return i<0?150:Math.round((i*360/Math.max(1,DECKS.length-1)+150)%360);}
/* পুরোনো "জানি" চিহ্নগুলো নতুন পদ্ধতিতে আনা */
function migrateCards(){
  var t=ymd(new Date());
  Object.keys(state.cards.known||{}).forEach(function(k){if(!state.cards.srs[k])state.cards.srs[k]={b:3,due:t,st:'knew',w:0};});
  state.cards.known={};
}
migrateCards();
/* প্রতিদিন একই ক্রম, কিন্তু দিন বদলালে ক্রম বদলায় */
function seeded(list,seed){
  var s=0;for(var i=0;i<seed.length;i++)s=(s*31+seed.charCodeAt(i))>>>0;
  function rnd(){s=(s*1664525+1013904223)>>>0;return s/4294967296;}
  list=list.slice();for(var j=list.length-1;j>0;j--){var x=Math.floor(rnd()*(j+1));var t=list[j];list[j]=list[x];list[x]=t;}
  return list;
}
/* নতুন কার্ডগুলো ডেক ঘুরিয়ে ঘুরিয়ে নেওয়া, যাতে একঘেয়ে না হয় */
function interleave(list){
  var by={},order=[];list.forEach(function(c){if(!by[c.deck]){by[c.deck]=[];order.push(c.deck);}by[c.deck].push(c);});
  var out=[],more=true;for(var i=0;more;i++){more=false;order.forEach(function(d){if(by[d][i]){out.push(by[d][i]);more=true;}});}
  return out;
}
function deckList(){return allCards().filter(function(c){return fc.deck==='সব'||c.deck===fc.deck;});}
function newQuota(){var lim=Number(state.cards.daily)||30;return lim>=999?99999:Math.max(0,lim-dayTotal().nw)+fc.extra;}
function buildDaily(){
  var t=today(),list=deckList();
  var due=list.filter(function(c){var r=rec(c);return r&&r.due<=t;});
  var fresh=interleave(list.filter(function(c){return !rec(c);})).slice(0,newQuota());
  fc.queue=seeded(due,t+fc.deck).concat(fresh);
  fc.pos=0;fc.flip=false;
}
function buildBrowse(shuffle){
  var list=deckList();
  if(shuffle)list=seeded(list,String(Math.random()));
  fc.queue=list.filter(function(c){return !isKnown(c);}).concat(list.filter(isKnown));
  fc.pos=0;fc.flip=false;
}
function buildQueue(shuffle){if(fc.mode==='daily')buildDaily();else buildBrowse(shuffle);}
function deckStats(){
  var list=deckList(),s={total:list.length,nw:0,learning:0,knew:0,learned:0,master:0,due:0},t=today();
  list.forEach(function(c){var r=rec(c);
    if(!r){s.nw++;return;}
    if(r.due<=t)s.due++;
    if(r.st==='learning')s.learning++;else if(r.st==='knew')s.knew++;else s.learned++;
    if(r.b>=5)s.master++;
  });
  return s;
}
function grade(c,ok){
  var k=ckey(c),r=state.cards.srs[k],L=dayLog(),t=today(),res;
  if(ok==='learned'){
    /* নিজে বেছে নেওয়া: এইমাত্র শিখলাম, দুই দিন পর আবার দেখাবে */
    if(!r){r={b:2,w:0};L.nw++;}
    r.st='learned';r.b=2;L.learned++;fc.sess.learned++;res='learned';
    r.due=ymd(addD(new Date(),GAP[r.b]));
  }
  else if(ok){
    if(!r){r={b:3,st:'knew',w:0};L.knew++;L.nw++;fc.sess.knew++;res='knew';}
    else if(r.st==='learning'){r.st='learned';r.b=2;L.learned++;fc.sess.learned++;res='learned';}
    else{r.b=Math.min(6,r.b+1);L.rev++;fc.sess.rev++;res='rev';}
    r.due=ymd(addD(new Date(),GAP[r.b]));
  }else{
    if(!r){r={b:1,st:'learning',w:0};L.nw++;}
    r.b=1;r.w=(r.w||0)+1;r.st='learning';r.due=t;L.again++;fc.sess.again++;res='again';
  }
  state.cards.srs[k]=r;save();
  return res;
}
function vCards(){
  if(!fc.queue.length&&!fc.built){buildQueue(false);fc.built=true;}
  var decks=['সব'].concat(DECKS);
  var h='<div class="page-head ph-cards"><div><h1 class="page-title">ফ্ল্যাশকার্ড</h1><p class="page-sub">প্রতিদিন নতুন কিছু কার্ড, আর আগের কার্ডগুলো ঠিক সময়ে ফিরে আসে। যা ভালো জানেন তা দেরিতে, যা ভুলে যান তা তাড়াতাড়ি।</p></div><span class="ph-ic">'+svgI('i-cards')+'</span></div>';
  h+='<div class="seg fc-mode" role="group" aria-label="ধরন"><button type="button" data-act="fcmode" data-m="daily" aria-pressed="'+(fc.mode==='daily')+'">আজকের সেট</button><button type="button" data-act="fcmode" data-m="browse" aria-pressed="'+(fc.mode==='browse')+'">সব কার্ড দেখুন</button></div>';
  h+='<div class="decks" role="group" aria-label="ডেক">'+decks.map(function(d){return '<button type="button" data-act="deck" data-d="'+esc(d)+'" aria-pressed="'+(fc.deck===d)+'" style="--h:'+(d==='সব'?150:deckHue(d))+'">'+d+'</button>';}).join('')+'</div>';
  h+='<div class="seg fc-style" role="group" aria-label="প্রশ্নের ধরন"><button type="button" data-act="fcstyle" data-s="mcq" aria-pressed="'+(state.cards.style==='mcq')+'">চার অপশন (MCQ)</button><button type="button" data-act="fcstyle" data-s="flip" aria-pressed="'+(state.cards.style!=='mcq')+'">উল্টানো কার্ড</button></div>';
  h+='<div id="fcStats">'+fcStatsHtml()+'</div>';
  h+='<div id="fcBox">'+cardBox()+'</div>';
  h+='<details class="card fc-set"><summary>দৈনিক নতুন কার্ডের সংখ্যা ও নিয়ম</summary><div class="row" style="align-items:center;margin-top:8px"><div class="field"><label for="fcDaily">প্রতিদিন নতুন কার্ড</label><select id="fcDaily">'+[10,20,30,40,50,999].map(function(n){return '<option value="'+n+'"'+(Number(state.cards.daily)===n?' selected':'')+'>'+(n>=999?'সীমা নেই':bn(n)+'টি')+'</option>';}).join('')+'</select></div></div>'+
     '<ul class="tips" style="margin-top:10px"><li><b>চার অপশন (MCQ):</b> সঠিক উত্তরে চাপলে "জানা ছিল"-তে গোনা হয়; ভুল হলে সঠিক উত্তরটি দেখানো হয় এবং "নতুন শিখেছি"-তে গোনা হয়, দুই দিন পর আবার আসে।</li><li>প্রতিদিন আলাদা নতুন কার্ড আসে। দিনে ৩০টি হলে ৩৬৭টি কার্ড প্রায় ১৩ দিনে প্রথমবার দেখা শেষ হবে।</li><li>"জানি" চাপলে কার্ডটি কয়েক দিন পর আবার আসবে, প্রতিবার আরো দেরিতে (১, ২, ৪, ৮, ১৬, ৩০ দিন)।</li><li>"আবার দেখব" চাপলে আজকেই আবার আসবে, তারপর ছোট বিরতিতে।</li><li>"জানি" মানে আগে থেকেই জানতেন: গোনা হয় "জানা ছিল"। আগে "আবার দেখব" দেওয়া কার্ড পরে পারলে নিজে থেকেই "নতুন শিখেছি"-তে যায়।</li><li>"★ নতুন শিখেছি" চাপুন যখন কার্ডটি এইমাত্র শিখলেন: গোনা হয় "নতুন শিখেছি", দুই দিন পর আবার ঝালাইয়ে আসবে।</li></ul></details>';
  h+='<h2 class="sec">নিজের কার্ড যোগ করুন</h2><form class="card" id="addCard" autocomplete="off"><div class="field"><label for="cq">প্রশ্ন</label><input id="cq" required maxlength="300"></div><div class="field" style="margin-top:8px"><label for="ca">উত্তর</label><textarea id="ca" rows="2" required maxlength="600"></textarea></div><div class="row" style="margin-top:10px"><button class="btn" type="submit">কার্ড যোগ করুন</button></div></form>';
  if(state.cards.custom.length){
    h+='<div class="card" style="margin-top:12px"><h3>আমার কার্ড ('+bn(state.cards.custom.length)+')</h3>'+state.cards.custom.map(function(c,i){return '<div class="topic"><span class="nm">'+esc(c.q)+'</span><button class="btn ghost sm" type="button" data-act="delcard" data-i="'+i+'" aria-label="কার্ড মুছুন">মুছুন</button></div>';}).join('')+'</div>';
  }
  return h;
}
function fcStatsHtml(){
  var s=deckStats(),L=dayTotal(),T=Math.max(1,s.total);
  function seg(n,cls){return n?'<i class="'+cls+'" style="width:'+(n/T*100)+'%"></i>':'';}
  return '<div class="fc-today">'+
    '<div class="ft knew"><b>'+bn(L.knew)+'</b><span>জানা ছিল</span></div>'+
    '<div class="ft learned"><b>'+bn(L.learned)+'</b><span>নতুন শিখেছি</span></div>'+
    '<div class="ft rev"><b>'+bn(L.rev)+'</b><span>ঝালাই হলো</span></div>'+
    '<div class="ft again"><b>'+bn(L.again)+'</b><span>আবার দেখব</span></div>'+
   '</div><p class="note fc-cap">উপরের সংখ্যাগুলো আজকের। নিচের বার এই ডেকের সব কার্ডের অবস্থা:</p>'+
   '<div class="stack" role="img" aria-label="ডেকের অবস্থা">'+seg(s.knew,'s-knew')+seg(s.learned,'s-learned')+seg(s.learning,'s-learning')+'</div>'+
   '<div class="legend"><span><i class="dot s-knew"></i>জানা ছিল '+bn(s.knew)+'</span><span><i class="dot s-learned"></i>নতুন শিখেছি '+bn(s.learned)+'</span><span><i class="dot s-learning"></i>শিখছি '+bn(s.learning)+'</span><span><i class="dot s-new"></i>এখনো দেখা হয়নি '+bn(s.nw)+'</span><span>পাকা (১৬+ দিনের বিরতি) '+bn(s.master)+'</span></div>';
}
function doneHtml(){
  var s=fc.sess,L=dayTotal(),st=deckStats();
  return '<div class="card done-card"><div class="done-ic">✓</div><h2>আজকের সেট শেষ, মাশাআল্লাহ!</h2>'+
    '<p class="note">এই বসায়: জানা ছিল '+bn(s.knew)+', নতুন শিখেছি '+bn(s.learned)+', ঝালাই '+bn(s.rev)+'। আজ মোট নতুন কার্ড দেখেছেন '+bn(L.nw)+'টি।</p>'+
    '<p class="note">'+(st.nw?'এই ডেকে আরো '+bn(st.nw)+'টি নতুন কার্ড বাকি। কাল নতুনগুলো আসবে।':'এই ডেকের সব কার্ড অন্তত একবার দেখা হয়েছে।')+'</p>'+
    '<div class="row" style="justify-content:center">'+(st.nw?'<button class="btn" type="button" data-act="fcmore">আরো ১০টি নতুন কার্ড</button>':'')+'<button class="btn ghost" type="button" data-act="fcmode" data-m="browse">সব কার্ড দেখুন</button></div></div>';
}
function cardBox(){
  if(!fc.queue.length){
    if(fc.mode==='daily')return doneHtml();
    return '<div class="card empty">এই ডেকে কোনো কার্ড নেই।</div>';
  }
  if(fc.pos>=fc.queue.length)fc.pos=0;
  var c=fc.queue[fc.pos],r=rec(c),anim=fc.anim;fc.anim=false;
  var badge=!r?'<span class="cb new">নতুন</span>':r.st==='learning'?'<span class="cb learning">শিখছি</span>':r.st==='learned'?'<span class="cb learned">শিখেছি</span>':'<span class="cb knew">জানা</span>';
  var left=fc.queue.length,pct=fc.mode==='daily'?Math.round(fc.done/(fc.done+left)*100):Math.round((fc.pos)/left*100);
  return '<div class="fc-meta"><span>'+(fc.mode==='daily'?'আজকের সেটে বাকি <b>'+bn(left)+'</b>টি':'কার্ড '+bn(fc.pos+1)+' / '+bn(left))+'</span><span>'+bn(pct)+'%</span></div>'+
   '<div class="track fc-prog"><i style="width:'+pct+'%"></i></div>'+
   (state.cards.style==='mcq'?mcqHtml(c,badge):flipHtml(c,badge,anim))+
   '<div class="fc-actions minor"><button class="btn ghost sm" type="button" data-act="prev">← আগের</button><button class="btn ghost sm" type="button" data-act="shuffle">⇄ এলোমেলো</button><button class="btn ghost sm" type="button" data-act="next">পরের →</button></div>';
}
function flipHtml(c,badge,anim){
  return '<div class="flash-wrap"><button type="button" class="flash'+(fc.flip?' flipped':'')+(anim?' anim':'')+'" data-act="flip" aria-live="polite" style="--h:'+deckHue(c.deck)+'">'+
     '<span class="tag">'+esc(c.deck)+'</span>'+badge+'<span class="q">'+esc(c.q)+'</span>'+(fc.flip?'<span class="a">'+esc(c.a)+'</span>':'<span class="hint">উত্তর মনে মনে বলুন, তারপর চাপ দিন (বা Space)</span>')+'</button></div>'+
   '<div class="fc-actions reveal"><button class="btn ghost wide" type="button" data-act="flip">'+(fc.flip?'উত্তর লুকান':'উত্তর দেখুন')+' <kbd>Space</kbd></button></div>'+
   '<div class="fc-actions grade three"><button class="btn warn big" type="button" data-act="again">✗ আবার দেখব <kbd>A</kbd></button><button class="btn gold big" type="button" data-act="learned">★ নতুন শিখেছি <kbd>N</kbd></button><button class="btn big" type="button" data-act="know">✓ জানি <kbd>J</kbd></button></div>';
}
/* চার অপশনের প্রশ্ন: সঠিক উত্তর + একই ডেকের অন্য কার্ডের তিনটি উত্তর (দৈর্ঘ্যে কাছাকাছি) */
var mcqCache={};
function mcqOptions(c){
  var k=ckey(c);if(mcqCache[k])return mcqCache[k];
  var all=allCards(),pool=all.filter(function(x){return x.deck===c.deck&&x.a!==c.a;});
  if(pool.length<3)pool=all.filter(function(x){return x.a!==c.a;});
  var seen={},L=c.a.length;
  pool=pool.filter(function(x){if(seen[x.a])return false;seen[x.a]=1;return true;})
    .map(function(x){return {a:x.a,d:Math.abs(x.a.length-L)+Math.random()*L*0.6};})
    .sort(function(p,q){return p.d-q.d;}).slice(0,8);
  pool=seeded(pool,String(Math.random())).slice(0,3).map(function(x){return x.a;});
  var opts=seeded(pool.concat([c.a]),String(Math.random()));
  mcqCache[k]=opts;return opts;
}
function mcqHtml(c,badge){
  var opts=mcqOptions(c),ans=fc.mcq&&fc.mcq.k===ckey(c)?fc.mcq:null,L='কখগঘ';
  var h='<div class="flash mcq-q" style="--h:'+deckHue(c.deck)+'"><span class="tag">'+esc(c.deck)+'</span>'+badge+'<span class="q">'+esc(c.q)+'</span>'+
    (ans?'<span class="mcq-res '+(ans.ok?'ok':'bad')+'">'+(ans.ok?'✓ সঠিক! "জানা ছিল"-তে গোনা হলো':'✗ ভুল হয়েছে। সঠিক উত্তরটি দেখে নিন: "নতুন শিখেছি"-তে গোনা হলো')+'</span>':'<span class="hint">সঠিক উত্তরটি বেছে নিন</span>')+'</div>';
  h+='<div class="mcq-opts" role="group" aria-label="উত্তরের অপশন">'+opts.map(function(o,i){
    var cls='mcq-o';if(ans){if(o===c.a)cls+=' right';else if(i===ans.i)cls+=' wrong';else cls+=' dim';}
    return '<button type="button" class="'+cls+'" data-act="mcq" data-i="'+i+'"'+(ans?' disabled':'')+'><span class="mk">'+L[i]+'</span><span>'+esc(o)+'</span></button>';
  }).join('')+'</div>';
  if(ans)h+='<div class="fc-actions reveal"><button class="btn big wide" type="button" data-act="mcqnext">পরের প্রশ্ন →</button></div>';
  return h;
}
function mcqPick(i){
  var c=fc.queue[fc.pos];if(!c||(fc.mcq&&fc.mcq.k===ckey(c)))return;
  var opts=mcqOptions(c),ok=opts[i]===c.a;
  /* সঠিক: আগে থেকে জানা (জানা ছিল); ভুল: এইমাত্র সঠিকটা শিখলেন (নতুন শিখেছি) */
  var res=grade(c,ok?true:'learned');
  fc.mcq={k:ckey(c),i:i,ok:ok,res:res};
  repaintCard();
  var nb=document.querySelector('#fcBox [data-act="mcqnext"]');if(nb)nb.focus({preventScroll:true});
}
function mcqNext(){
  var c=fc.queue[fc.pos];fc.mcq=null;if(!c)return;
  delete mcqCache[ckey(c)];
  if(fc.mode==='daily'){fc.queue.splice(fc.pos,1);fc.done++;if(fc.pos>=fc.queue.length)fc.pos=0;}
  else fc.pos=(fc.pos+1)%fc.queue.length;
  repaintCard();
  if(fc.mode==='daily'&&!fc.queue.length)confetti();
}
function repaintCard(){
  var b=document.getElementById('fcBox');if(!b)return;
  var ae=document.activeElement,act=ae&&b.contains(ae)?ae.dataset.act:'';
  b.innerHTML=cardBox();
  var s=document.getElementById('fcStats');if(s)s.innerHTML=fcStatsHtml();
  if(act){var nb=b.querySelector('[data-act="'+act+'"]')||b.querySelector('[data-act="flip"]');if(nb)nb.focus();}
}
function fcGrade(ok){
  var c=fc.queue[fc.pos];if(!c)return;
  var res=grade(c,ok);
  if(fc.mode==='daily'){
    fc.queue.splice(fc.pos,1);
    if(ok===false){var at=Math.min(fc.queue.length,fc.pos+4);fc.queue.splice(at,0,c);}else fc.done++;
    if(fc.pos>=fc.queue.length)fc.pos=0;
  }else fc.pos=(fc.pos+1)%fc.queue.length;
  fc.flip=false;fc.anim=false;
  if(res==='learned')toast('নতুন শিখলেন! আলহামদুলিল্লাহ');
  repaintCard();
  if(fc.mode==='daily'&&!fc.queue.length)confetti();
}

/* ---------- ভিউ: ফোকাস টাইমার ---------- */
var MODES=[{k:'p25',l:'পোমোডোরো ২৫ মি',m:25},{k:'b5',l:'বিরতি ৫ মি',m:5,br:1},{k:'f45',l:'ফোকাস ৪৫ মি',m:45},{k:'t120',l:'মডেল টেস্ট ২ ঘণ্টা',m:120}];
var tm={mode:'p25',total:25*60,left:25*60,running:false,endAt:0,id:0};
function modeObj(){return MODES.filter(function(m){return m.k===tm.mode;})[0]||{br:0};}
function clock(sec){
  sec=Math.max(0,sec);var h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;
  return bn((h?h+':':'')+pad(m)+':'+pad(s));
}
function addFocus(minutes){
  if(minutes<1)return;
  var k=ymd(new Date())+'@'+DEV;state.focus[k]=(Number(state.focus[k])||0)+minutes;save();refreshStats();paintFocusLog();
}
function beep(){
  try{
    var C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    var ctx=new C(),o=ctx.createOscillator(),g=ctx.createGain();
    o.type='sine';o.frequency.value=880;g.gain.value=.15;o.connect(g);g.connect(ctx.destination);o.start();
    setTimeout(function(){o.stop();ctx.close();},900);
  }catch(e){}
}
var TR=140,TC=2*Math.PI*TR;
function paintTimer(){
  var f=document.getElementById('timerTxt');if(f)f.textContent=clock(tm.left);
  var rg=document.getElementById('tRingFg');if(rg)rg.setAttribute('stroke-dashoffset',(TC*(1-tm.left/tm.total)).toFixed(1));
  var wr=document.getElementById('tRing');if(wr)wr.classList.toggle('brk',!!modeObj().br);
  var lb=document.getElementById('tLabel');if(lb){var mo=modeObj();lb.textContent=mo.l?mo.l:'নিজের সময় '+bn(Math.round(tm.total/60))+' মি';}
  var b=document.getElementById('tStart');if(b)b.textContent=tm.running?'থামান':(tm.left<tm.total?'আবার চালু':'শুরু');
  document.title=tm.running?clock(tm.left)+' · প্রস্তুতি কেন্দ্র':BASE_TITLE;
}
function paintFocusLog(){
  var e=document.getElementById('focusLog');if(!e)return;
  var tot7=0,vals=[],mx=30;
  for(var i=6;i>=0;i--){var d=addD(new Date(),-i),v=focusOn(ymd(d));tot7+=v;vals.push([d,v,i===0]);if(v>mx)mx=v;}
  var rows=vals.map(function(x){return '<div class="b'+(x[2]?' td':'')+'"><b>'+bn(x[1])+'</b><i style="height:'+Math.round(x[1]/mx*80)+'px"></i><span>'+WDAYS[x[0].getDay()].slice(0,3)+'</span></div>';}).join('');
  e.innerHTML='<p style="margin:0">আজ <b>'+bn(focusToday())+'</b> মিনিট, গত ৭ দিনে মোট <b>'+bn(tot7)+'</b> মিনিট ('+dur(tot7)+')।</p><div class="bars" role="img" aria-label="গত ৭ দিনের ফোকাস মিনিট">'+rows+'</div>';
}
function tickTimer(){
  if(!tm.running)return;
  tm.left=Math.max(0,Math.ceil((tm.endAt-Date.now())/1000));
  if(tm.left<=0){
    tm.running=false;clearInterval(tm.id);
    if(!modeObj().br)addFocus(Math.floor(tm.total/60));
    tm.left=tm.total;beep();setTimeout(beep,1200);
    var msg=modeObj().br?'বিরতি শেষ। আবার পড়ায় ফিরুন।':'সময় শেষ। এক মিনিট চোখ বন্ধ করে বিশ্রাম নিন।';
    var m=document.getElementById('tMsg');if(m)m.textContent=msg;
    toast(msg);
  }
  paintTimer();
}
function setMode(k,minutes){
  stopTimer(true);
  tm.mode=k;tm.total=minutes*60;tm.left=tm.total;
  var m=document.getElementById('tMsg');if(m)m.textContent='';
  paintTimer();
}
function timerAlarm(at){if(!APP)return;try{APP.timer(at,modeObj().br?'বিরতি শেষ':'ফোকাস টাইমার শেষ',modeObj().br?'আবার পড়ায় ফিরুন।':'এক মিনিট চোখ বন্ধ করে বিশ্রাম নিন।');}catch(e){}}
function stopTimer(logIt){
  if(tm.running){clearInterval(tm.id);tm.running=false;timerAlarm(0);}
  if(logIt&&!modeObj().br){addFocus(Math.floor((tm.total-tm.left)/60));}
  tm.left=tm.total;
}
function vFocus(){
  var h='<h1 class="page-title">ফোকাস টাইমার</h1><p class="page-sub">একটি কাজ বেছে সময় ধরুন। পড়ার সময় ফোকাস হিসেবে জমা হয়, বিরতির সময় ধরা হয় না।</p>';
  h+='<div class="card"><div class="modes" role="group" aria-label="টাইমারের ধরন">'+MODES.map(function(m){return '<button type="button" data-act="mode" data-k="'+m.k+'" data-m="'+m.m+'" aria-pressed="'+(tm.mode===m.k)+'">'+m.l+'</button>';}).join('')+'</div>'+
    '<div class="tring" id="tRing"><svg viewBox="0 0 300 300" aria-hidden="true"><circle class="bg" cx="150" cy="150" r="'+TR+'"/><circle class="fg" id="tRingFg" cx="150" cy="150" r="'+TR+'" stroke-dasharray="'+TC.toFixed(1)+'" stroke-dashoffset="0"/></svg>'+
    '<div class="timer-face" role="timer" aria-live="off"><span id="timerTxt">'+clock(tm.left)+'</span><span class="tlabel" id="tLabel"></span></div></div>'+
    '<div class="t-actions"><button class="btn" id="tStart" type="button" data-act="tstart">'+(tm.running?'থামান':'শুরু')+'</button><button class="btn ghost" type="button" data-act="treset">রিসেট</button></div>'+
    '<p class="note" id="tMsg" role="status" style="text-align:center;margin-top:10px"></p>'+
    '<div class="row" style="justify-content:center;margin-top:6px"><div class="field"><label for="customMin">নিজের সময় (মিনিট)</label><input type="number" id="customMin" min="1" max="240" value="30" style="width:110px"></div><button class="btn ghost" type="button" data-act="tcustom">এই সময় ধরুন</button></div></div>';
  h+='<h2 class="sec">ফোকাসের হিসাব</h2><div class="card" id="focusLog"></div>';
  return h;
}

/* ---------- ভিউ: ভাইভা ---------- */
var vv={cat:'সব',pool:[],q:null,show:false,left:120,running:false,id:0};
function vcats(){var s=['সব'];VIVA.forEach(function(v){if(s.indexOf(v.c)<0)s.push(v.c);});return s;}
function vpick(){
  var pool=VIVA.filter(function(v){return vv.cat==='সব'||v.c===vv.cat;});
  if(!pool.length){vv.q=null;return;}
  var next;do{next=pool[Math.floor(Math.random()*pool.length)];}while(pool.length>1&&vv.q===next);
  vv.q=next;vv.show=false;vtStop();vv.left=120;
}
function vtStop(){if(vv.running){clearInterval(vv.id);vv.running=false;}}
function vBox(){
  if(!vv.q)return '<div class="card empty">এই বিভাগে প্রশ্ন নেই।</div>';
  var cnt=Number(state.viva[vv.q.q])||0;
  return '<div class="card"><span class="chip gold">'+vv.q.c+'</span> <span class="note">অনুশীলন করেছেন '+bn(cnt)+' বার</span><div class="vq">'+vv.q.q+'</div>'+
   '<div class="row"><button class="btn" type="button" data-act="vtimer" id="vtBtn">'+(vv.running?'থামান':'২ মিনিটের উত্তর শুরু')+'</button><span class="chip" id="vtFace" style="font-size:1rem">'+clock(vv.left)+'</span>'+
   '<button class="btn ghost" type="button" data-act="voutline">'+(vv.show?'ছক লুকান':'উত্তরের ছক দেখান')+'</button></div>'+
   '<div class="vprog"><i id="vtBar" style="width:'+((120-vv.left)/120*100)+'%"></i></div>'+
   (vv.show?'<div class="outline"><b>কী কী থাকবে:</b> '+vv.q.o+'</div>':'')+
   '<div class="row" style="margin-top:12px"><button class="btn ghost" type="button" data-act="vdone">অনুশীলন করেছি</button><button class="btn" type="button" data-act="vnext">পরের প্রশ্ন</button></div></div>';
}
function vViva(){
  if(!vv.q)vpick();
  var h='<h1 class="page-title">ভাইভা অনুশীলন</h1><p class="page-sub">প্রশ্ন দেখে জোরে উত্তর দিন, ঘড়ি ধরুন। উত্তরের ছক শুধু কাঠামো দেখায়, তথ্য নিজের পড়া থেকে বলবেন।</p>';
  h+='<div class="decks" role="group" aria-label="বিভাগ">'+vcats().map(function(c){return '<button type="button" data-act="vcat" data-c="'+esc(c)+'" aria-pressed="'+(vv.cat===c)+'">'+c+'</button>';}).join('')+'</div>';
  h+='<div id="vBox">'+vBox()+'</div>';
  h+='<h2 class="sec">ভাইভা বোর্ডের জন্য ছয়টি কথা</h2><div class="card"><ul class="tips">'+VIVA_TIPS.map(function(t){return '<li>'+t+'</li>';}).join('')+'</ul></div>';
  return h;
}
function repaintV(){var b=document.getElementById('vBox');if(b)b.innerHTML=vBox();}

/* ---------- ভিউ: আবেদন ---------- */
function vApply(){
  var dl=deadlineLeft(),k=0;PRE.forEach(function(p){if(state.done[p[0]])k++;});
  var h='<h1 class="page-title">আবেদন</h1><p class="page-sub">বাংলাদেশ সেনাবাহিনী, ধর্মীয় পরামর্শদানকারী কর্মকর্তা পদ।</p>';
  h+='<div class="deadline">আবেদনের শেষ: ৮ জানুয়ারি ২০২৭, মধ্যরাত'+(dl>0?'। আর '+bn(dl)+' দিন বাকি, আগেভাগে জমা দিন।':'। সময় পেরিয়ে গেছে বা আজই শেষ।')+'</div>';
  h+='<div class="card"><div class="grp-h"><h3>আবেদনের কাজ</h3><span class="chip" id="preCount">'+bn(k)+'/'+bn(PRE.length)+'</span></div>'+PRE.map(function(p){return '<div class="chk"><input type="checkbox" id="'+p[0]+'" data-id="'+p[0]+'"'+(state.done[p[0]]?' checked':'')+'><label for="'+p[0]+'">'+p[1]+'</label></div>';}).join('')+'</div>';
  h+='<h2 class="sec">বিজ্ঞপ্তির মূল তথ্য</h2><div class="card"><table class="facts"><tbody>'+
   [['পদ','ধর্মীয় পরামর্শদানকারী কর্মকর্তা'],['পদসংখ্যা','১৩৬'],['কে আবেদন করতে পারবেন','শুধু পুরুষ বাংলাদেশি নাগরিক'],['শিক্ষাগত যোগ্যতা','স্বীকৃত বিশ্ববিদ্যালয় থেকে কামিল, সিজিপিএ দ্বিতীয় শ্রেণি বা সমমানের কম নয়'],['বয়স','৯ ডিসেম্বর ২০২৬ হিসাবে সর্বোচ্চ ৩২ বছর। এফিডেভিট বয়সের প্রমাণ নয়'],['আবেদনের সময়','৯ ডিসেম্বর ২০২৬ সকাল ১০টা থেকে ৮ জানুয়ারি ২০২৭ মধ্যরাত'],['ফি','৩৩৫ টাকা (৩০০ টাকা ও টেলিটকের ৩৫ টাকা সার্ভিস চার্জ), ফরম জমার ৭২ ঘণ্টার মধ্যে'],['বেতন কাঠামো','৪৪,০০০ থেকে ৯৬,১০০ টাকা'],['নির্বাচন','লিখিত ও মৌখিক পরীক্ষা। ভাইভায় শরিয়াহ, কুরআন-হাদিস-ফিকহ ও জেলা সম্পর্কে সাধারণ জ্ঞান আসে']].map(function(r){return '<tr><th scope="row">'+r[0]+'</th><td>'+r[1]+'</td></tr>';}).join('')+
   '</tbody></table></div>';
  h+='<h2 class="sec">অফিসিয়াল লিঙ্ক</h2><div class="row"><a class="btn" href="https://baccp.teletalk.com.bd" target="_blank" rel="noopener">আবেদন পোর্টাল: baccp.teletalk.com.bd</a><a class="btn ghost" href="https://www.army.mil.bd" target="_blank" rel="noopener">সেনাবাহিনীর ওয়েবসাইট: army.mil.bd</a></div>';
  h+='<p class="note" style="margin-top:14px">তথ্যগুলো সংবাদ ও চাকরির খবরের সাইট থেকে নেওয়া। বিজ্ঞপ্তির স্মারক নম্বর ও প্রকাশের তারিখ কোথাও দেওয়া ছিল না, তাই আবেদনের আগে মূল বিজ্ঞপ্তি মিলিয়ে নিন। দাওরায়ে হাদিস সনদধারীদের আবেদনের সুযোগ চেয়ে একটি সংগঠন দাবি জানিয়েছে। বিজ্ঞপ্তি সংশোধন হলো কি না, অফিসিয়াল সাইটে দেখুন।</p>';
  return h;
}

/* ---------- রাউটার ---------- */
var BASE_TITLE=document.title;
var VIEWS={today:vToday,plan:vPlan,syllabus:vSyllabus,cards:vCards,focus:vFocus,viva:vViva,apply:vApply};
var view='today';
var firstRoute=true;
function route(){
  var h=(location.hash||'#today').slice(1);
  var prev=view;
  view=VIEWS[h]?h:'today';
  if(view==='today'&&prev!=='today')tvDay=0;
  render();
  if(h==='remind'){var rb=document.getElementById('remind');if(rb){rb.scrollIntoView({block:'start'});firstRoute=false;return;}}
  if(!firstRoute){var v=document.getElementById('view');if(v)v.focus({preventScroll:true});}
  firstRoute=false;
}
function render(keepScroll){
  vtStop();
  var el=document.getElementById('view');
  el.className='wrap v-'+view+(view==='today'?' wide':'');
  el.innerHTML=VIEWS[view]();
  [].forEach.call(document.querySelectorAll('#nav a'),function(a){
    if(a.dataset.v===view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  /* প্রতিটি পাতার শিরোনামকে রঙিন ব্যানারে মোড়ানো */
  var PH={plan:["i-plan",200],syllabus:["i-syl",265],focus:["i-focus",20],viva:["i-viva",330],apply:["i-apply",40]};
  var h1=el.querySelector(":scope > h1.page-title");
  if(h1&&PH[view]){
    var sub=h1.nextElementSibling&&h1.nextElementSibling.classList.contains("page-sub")?h1.nextElementSibling:null;
    var box=document.createElement("div");box.className="page-head";box.style.setProperty("--h",PH[view][1]);
    var inner=document.createElement("div");el.insertBefore(box,h1);inner.appendChild(h1);if(sub)inner.appendChild(sub);box.appendChild(inner);
    box.insertAdjacentHTML("beforeend",'<span class="ph-ic">'+svgI(PH[view][0])+'</span>');
  }
  if(view==='focus'){paintTimer();paintFocusLog();}
  if(view==='syllabus')applySylFilter();
  if(!keepScroll&&window.scrollY>0)window.scrollTo(0,0);
}
/* "এখন" চিহ্ন ও পরের কাজ প্রতি মিনিটে হালনাগাদ */
function refreshNow(){
  var tl=document.querySelector('#view .tl[data-day]');
  if(view!=='today'||!tl)return;
  var n=Number(tl.dataset.day),cb=currentBlock(n),cur=cb&&cb.cur?cb.cur.id:'';
  [].forEach.call(tl.querySelectorAll('.blk'),function(b){b.classList.toggle('now',b.dataset.b===cur);});
  var nb=document.getElementById('nowBox');if(nb)nb.innerHTML=nowCardHtml(n);
}

/* ---------- ইভেন্ট ---------- */
/* কাজের শুরু/শেষ বোতাম */
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-act^="bt"]');if(!b)return;
  var a=b.dataset.act,id=b.dataset.id||bt.edit,now=hhmm(new Date());
  if(a==='btstart'){state.times[id]={s:now};save();repaintBt(id);toast('শুরু: '+fmt(hm(now))+'। শেষ হলে "শেষ করলাম" চাপুন।');}
  else if(a==='btend'){var t=state.times[id]||{};t.e=now;if(!t.s)t.s=now;state.times[id]=t;markDone(id,true);save();refreshStats();repaintBt(id);toast('শেষ! মোট '+dur(spent(t))+' পড়েছেন।');}
  else if(a==='btedit'){var prev=bt.edit;bt.edit=id;if(prev&&prev!==id)repaintBt(prev);repaintBt(id);var f=document.querySelector('[data-bt="'+id+'"] input');if(f)f.focus();}
  else if(a==='btok'){var t2=state.times[id];bt.edit='';if(t2&&t2.s&&t2.e&&!state.done[id])markDone(id,true);save();refreshStats();repaintBt(id);}
  else if(a==='btclear'){delete state.times[id];bt.edit='';save();refreshStats();repaintBt(id);toast('সময় মুছে ফেলা হয়েছে (টিক আগের মতোই আছে)।');}
});
document.addEventListener('change',function(e){
  var t=e.target;if(!t.dataset||!t.dataset.tt)return;
  var id=t.dataset.id2,x=state.times[id]||{};
  if(t.value)x[t.dataset.tt]=t.value;else delete x[t.dataset.tt];
  if(x.s||x.e)state.times[id]=x;else delete state.times[id];
  save();refreshStats();
});
document.addEventListener('change',function(e){
  var t=e.target;
  if(t.matches('input[type=checkbox][data-id]')){
    if(t.checked)state.done[t.dataset.id]=1;else delete state.done[t.dataset.id];
    save();refreshStats();
    var bl=t.closest('.blk');if(bl)bl.classList.toggle('done',t.checked);
    var m=/^d(\d+)-/.exec(t.dataset.id);
    if(t.checked&&m&&dayDone(Number(m[1]))===5){confetti();}if(t.checked&&m&&dayDone(Number(m[1]))===5)toast('মাশাআল্লাহ! দিন '+bn(m[1])+'-এর সব ব্লক শেষ।');
  }else if(t.id==='startDate'&&t.value){state.start=t.value;save();render();}
  else if(t.id==='city'){state.city=t.value;save();render();syncAlarms();}
  else if(t.dataset&&t.dataset.my){state.myTimes[t.dataset.my]=t.value||'';save();render(true);syncAlarms();toast('নামাজের সময় বদলানো হয়েছে, ব্লকগুলোও সরে গেছে।');}
  else if(t.id==='fcDaily'){state.cards.daily=Number(t.value)||30;save();fc.extra=0;buildQueue(false);repaintCard();toast('দৈনিক নতুন কার্ড: '+(state.cards.daily>=999?'সীমা নেই':bn(state.cards.daily)+'টি'));}
});
document.addEventListener('submit',function(e){
  if(e.target.id==='addCard'){
    e.preventDefault();
    var q=document.getElementById('cq').value.trim(),a=document.getElementById('ca').value.trim();
    if(!q||!a)return;
    state.cards.custom.push({q:q,a:a});save();
    fc.deck='আমার কার্ড';buildQueue(false);fc.pos=0;
    render();toast('নতুন কার্ড যোগ হয়েছে।');
  }
});
document.addEventListener('input',function(e){
  if(e.target.id==='sylQ'){syl.q=e.target.value;applySylFilter();}
});
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-act]');if(!b)return;
  var a=b.dataset.act;
  if(a==='lv'){
    var key=b.dataset.g+'-'+b.dataset.i,k=Number(b.dataset.k);
    if((Number(state.topics[key])||0)===k)delete state.topics[key];else state.topics[key]=k;
    save();
    var nl=Number(state.topics[key])||0;
    [].forEach.call(b.parentNode.children,function(x){x.setAttribute('aria-pressed',String(Number(x.dataset.k)===nl));});
    var tp=b.closest('.topic');if(tp){tp.dataset.lv=nl;var st=tp.querySelector('.st');if(st)st.textContent=LVL[nl];}
    refreshTopics();
  }
  else if(a==='sylf'){syl.f=b.dataset.f;[].forEach.call(b.parentNode.children,function(x){x.setAttribute('aria-pressed',String(x===b));});applySylFilter();}
  else if(a==='tvday'){
    var dlt=Number(b.dataset.d),nn=dayNum(new Date()),au=nn>=1&&nn<=30?nn:(nn<1?1:30);
    tvDay=dlt===0?0:Math.max(1,Math.min(30,(tvDay||au)+dlt));if(tvDay===au)tvDay=0;
    render(true);
  }
  else if(a==='gotoday'){
    var cn=Math.max(1,Math.min(30,dayNum(new Date()))),dt=document.getElementById('day'+cn);
    if(dt){dt.open=true;dt.scrollIntoView({behavior:'smooth',block:'start'});var sm=dt.querySelector('summary');if(sm)sm.focus({preventScroll:true});}
  }
  else if(a==='openall'){var op=b.dataset.o==='1';[].forEach.call(document.querySelectorAll('details.day'),function(d){d.open=op;});}
  else if(a==='print'){[].forEach.call(document.querySelectorAll('details.day'),function(d){d.open=true;});if(APP){try{APP.print();}catch(e){}}else window.print();}
  else if(a==='deck'){fc.deck=b.dataset.d;fc.extra=0;fc.done=0;buildQueue(false);render(true);}
  else if(a==='fcmode'){fc.mode=b.dataset.m;fc.done=0;buildQueue(false);render(true);}
  else if(a==='fcmore'){fc.extra+=10;buildQueue(false);repaintCard();}
  else if(a==='flip'){if(fc.queue.length){fc.flip=!fc.flip;fc.anim=true;repaintCard();}}
  else if(a==='know'||a==='again'){fcGrade(a==='know');}
  else if(a==='learned'){fcGrade('learned');}
  else if(a==='mcq'){mcqPick(Number(b.dataset.i));}
  else if(a==='mcqnext'){mcqNext();}
  else if(a==='fcstyle'){state.cards.style=b.dataset.s;fc.mcq=null;fc.flip=false;save();render(true);}
  else if(a==='next'){fc.mcq=null;if(fc.queue.length){fc.pos=(fc.pos+1)%fc.queue.length;fc.flip=false;repaintCard();}}
  else if(a==='prev'){fc.mcq=null;if(fc.queue.length){fc.pos=(fc.pos-1+fc.queue.length)%fc.queue.length;fc.flip=false;repaintCard();}}
  else if(a==='shuffle'){if(fc.mode==='daily'){fc.queue=seeded(fc.queue,String(Math.random()));fc.pos=0;fc.flip=false;}else buildQueue(true);repaintCard();toast('কার্ডগুলো এলোমেলো করা হয়েছে।');}
  else if(a==='delcard'){
    var i=Number(b.dataset.i),c2=state.cards.custom[i];
    if(c2){
      var ck='আমার কার্ড|'+c2.q,wasKnown=state.cards.srs[ck];
      delete state.cards.srs[ck];state.cards.custom.splice(i,1);save();buildQueue(false);render(true);
      toast('কার্ড মুছে ফেলা হয়েছে।',function(){
        state.cards.custom.splice(i,0,c2);if(wasKnown)state.cards.srs[ck]=wasKnown;save();buildQueue(false);if(view==='cards')render(true);
      });
    }
  }
  else if(a==='mode'){setMode(b.dataset.k,Number(b.dataset.m));
    [].forEach.call(b.parentNode.children,function(x){x.setAttribute('aria-pressed',String(x===b));});}
  else if(a==='tcustom'){var v=Math.max(1,Math.min(240,Number(document.getElementById('customMin').value)||30));
    setMode('custom',v);[].forEach.call(document.querySelectorAll('.modes button'),function(x){x.setAttribute('aria-pressed','false');});}
  else if(a==='tstart'){
    if(tm.running){clearInterval(tm.id);tm.running=false;timerAlarm(0);}
    else{tm.endAt=Date.now()+tm.left*1000;tm.running=true;tm.id=setInterval(tickTimer,250);timerAlarm(tm.endAt);var m=document.getElementById('tMsg');if(m)m.textContent='';}
    paintTimer();
  }
  else if(a==='treset'){stopTimer(true);var m2=document.getElementById('tMsg');if(m2)m2.textContent='';paintTimer();}
  else if(a==='vcat'){vv.cat=b.dataset.c;vpick();render();}
  else if(a==='vnext'){vpick();repaintV();}
  else if(a==='voutline'){vv.show=!vv.show;repaintV();}
  else if(a==='vdone'){if(vv.q){state.viva[vv.q.q]=(Number(state.viva[vv.q.q])||0)+1;save();repaintV();toast('অনুশীলন গোনা হয়েছে।');}}
  else if(a==='vtimer'){
    if(vv.running){vtStop();}
    else{
      if(vv.left<=0)vv.left=120;
      var end=Date.now()+vv.left*1000;vv.running=true;
      vv.id=setInterval(function(){
        vv.left=Math.max(0,Math.ceil((end-Date.now())/1000));
        var f=document.getElementById('vtFace');if(f)f.textContent=clock(vv.left);
        var vb=document.getElementById('vtBar');if(vb)vb.style.width=((120-vv.left)/120*100)+'%';
        if(vv.left<=0){vtStop();beep();vv.left=120;repaintV();}
      },250);
    }
    repaintV();
  }
});

/* থিম */
function applyTheme(){
  if(state.theme)document.documentElement.setAttribute('data-theme',state.theme);else document.documentElement.removeAttribute('data-theme');
  var b=document.getElementById('themeBtn'),nm=state.theme==='dark'?'গাঢ়':state.theme==='light'?'হালকা':'স্বয়ংক্রিয়';
  if(b){
    b.setAttribute('aria-label','থিম: '+nm+'। বদলাতে চাপুন');b.title='থিম: '+nm;
    b.innerHTML=svgI(state.theme==='dark'?'i-moon':state.theme==='light'?'i-sun':'i-auto')+'<span class="tb-txt">'+nm+'</span>';
  }
  var dark=state.theme==='dark'||(!state.theme&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);
  var mt=document.querySelector('meta[name="theme-color"]');if(mt)mt.content=dark?'#16211d':'#1b6b57';
}
document.getElementById('themeBtn').addEventListener('click',function(){
  state.theme=state.theme===''?'dark':state.theme==='dark'?'light':'';save();applyTheme();
  toast('থিম: '+(state.theme==='dark'?'গাঢ়':state.theme==='light'?'হালকা':'ডিভাইসের মতো'));
});

/* ব্যাকআপ */
var bmode='';
function showBackup(mode){
  bmode=mode;
  var box=document.getElementById('backupBox'),ta=document.getElementById('backupText');
  box.hidden=false;
  document.getElementById('backupMsg').textContent='';
  if(mode==='export'){
    document.getElementById('backupLab').textContent='এই লেখাটি কপি করে নিরাপদ জায়গায় রাখুন';
    markBackup();ta.value=JSON.stringify(state);ta.select();
  }else{
    document.getElementById('backupLab').textContent='আগের ব্যাকআপের লেখা এখানে পেস্ট করুন, তারপর "ঠিক আছে" চাপুন';
    ta.value='';ta.focus();
  }
}
document.getElementById('exportBtn').addEventListener('click',function(){showBackup('export');});
document.getElementById('importBtn').addEventListener('click',function(){showBackup('import');});
document.getElementById('backupCopy').addEventListener('click',function(){
  var ta=document.getElementById('backupText'),m=document.getElementById('backupMsg');
  ta.select();
  if(APP){try{APP.copy(ta.value);m.textContent='কপি হয়েছে।';}catch(e){}return;}
  try{navigator.clipboard.writeText(ta.value).then(function(){m.textContent='কপি হয়েছে।';},function(){m.textContent='কপি হয়নি। লেখাটি নির্বাচন করে নিজে কপি করুন।';});}
  catch(e){m.textContent='কপি হয়নি। লেখাটি নির্বাচন করে নিজে কপি করুন।';}
});
document.getElementById('backupGo').addEventListener('click',function(){
  var m=document.getElementById('backupMsg');
  if(bmode==='import'){
    try{
      var s=JSON.parse(document.getElementById('backupText').value);
      if(!s||typeof s!=='object')throw 0;
      merge(s);save();m.textContent='ফিরিয়ে আনা হয়েছে।';applyTheme();fc.queue=[];fc.built=false;render();
    }catch(e){m.textContent='লেখাটি পড়া যায়নি। পুরো ব্যাকআপ আবার পেস্ট করুন।';}
  }else{document.getElementById('backupBox').hidden=true;}
});

/* ফাইল হিসেবে ব্যাকআপ */
function markBackup(){state.lastBackup=ymd(new Date());save();paintLastBackup();}
function paintLastBackup(){
  var e=document.getElementById('lastBackup');if(!e)return;
  if(!state.lastBackup){e.textContent='এখনো কোনো ব্যাকআপ নেওয়া হয়নি।';return;}
  var days=Math.round((midnight(new Date())-parseD(state.lastBackup))/86400000);
  e.textContent='শেষ ব্যাকআপ: '+(days<=0?'আজ':bn(days)+' দিন আগে')+(days>=3?'। নতুন ব্যাকআপ নিয়ে রাখুন।':'');
}
document.getElementById('saveFileBtn').addEventListener('click',function(){
  markBackup();
  downloadText('prostuti-backup-'+ymd(new Date())+'.json',JSON.stringify(state,null,1),'application/json');
  if(!APP)toast('ব্যাকআপ ফাইল সেভ হয়েছে।');
});
document.getElementById('loadFileBtn').addEventListener('click',function(){document.getElementById('fileIn').click();});
document.getElementById('fileIn').addEventListener('change',function(e){
  var f=e.target.files&&e.target.files[0];if(!f)return;
  var r=new FileReader();
  r.onload=function(){
    try{var s=JSON.parse(r.result);if(!s||typeof s!=='object')throw 0;merge(s);save();syncAlarms();applyTheme();fc.queue=[];fc.built=false;render();paintLastBackup();toast('ব্যাকআপ ফিরিয়ে আনা হয়েছে।');}
    catch(err){toast('ফাইলটি পড়া যায়নি। সঠিক ব্যাকআপ ফাইল বেছে নিন।');}
  };
  r.readAsText(f);e.target.value='';
});

/* ================= রিমাইন্ডার ও নোটিফিকেশন =================
   পাতা খোলা থাকলে (অন্য ট্যাবে বা মিনিমাইজ করা থাকলেও) নির্ধারিত সময়ে নোটিফিকেশন দেয়।
   ব্রাউজার পুরো বন্ধ থাকলে কাজ করে না, তাই ক্যালেন্ডার (.ics) ফাইলও দেওয়া আছে। */
var FIRED_KEY='army-prep-fired';
/* অ্যান্ড্রয়েড অ্যাপের ভেতরে চললে window.PrepApp থাকে: তখন ফোনের নিজস্ব অ্যালার্ম ও নোটিফিকেশন ব্যবহার হয় */
var APP=window.PrepApp||null;
function appPerm(){try{return APP.permission();}catch(e){return 'default';}}
var permCbs=[];
window.__onNotifPerm=function(p){var c=permCbs;permCbs=[];c.forEach(function(f){f(p);});syncAlarms();};
function askPerm(cb){if(APP){permCbs.push(cb);try{APP.requestPermission();}catch(e){cb(appPerm());}return;}
  try{var pr=Notification.requestPermission(cb);if(pr&&pr.then)pr.then(cb);}catch(err){cb(Notification.permission);}}
/* আগামী ৭ দিনের সব রিমাইন্ডার ফোনের অ্যালার্মে বসানো; অ্যাপ বন্ধ থাকলেও আসবে */
function syncAlarms(){
  if(!APP)return;
  var list=[];
  if(state.notify.on){
    var now=Date.now(),base=midnight(new Date());
    for(var d=0;d<7;d++){
      var day=addD(base,d);
      remindEvents(day).forEach(function(e){
        var at=new Date(day.getFullYear(),day.getMonth(),day.getDate(),0,e.at).getTime();
        if(at>now)list.push({at:at,title:plain(e.title),body:plain(e.body),key:ymd(day)+e.key});
      });
    }
  }
  try{APP.schedule(JSON.stringify(list));}catch(e){}
}
function plain(s){return String(s).replace(/<[^>]*>/g,'');}
function notifSupport(){return !!APP||'Notification' in window;}
function notifPerm(){return APP?appPerm():notifSupport()?Notification.permission:'unsupported';}
function secureOk(){return window.isSecureContext||location.protocol==='file:';}
function remindEvents(date){
  var N=state.notify,L=Number(N.lead)||0,ev=[],n=dayNum(date);
  if(N.study&&n>=1&&n<=30){
    dayItems(n).items.forEach(function(it){
      if(it.k!=='b'||(it.opt&&!N.opt))return;
      ev.push({key:'b'+n+it.id,at:Math.round(it.t)-L,
        title:(L?bn(L)+' মিনিট পর শুরু: ':'এখন শুরু: ')+plain(it.what),
        body:fmt(it.t)+' থেকে '+fmt(it.t+it.dur)+'\n'+plain(it.txt)});
    });
  }
  if(N.prayer){
    var p=prayers(date,off()),fri=date.getDay()===5;
    [['ফজর',p.f],[fri?'জুমুআ':'যোহর',p.d],['আসর',p.a],['মাগরিব',p.m],['এশা',p.i]].forEach(function(x){
      ev.push({key:'p'+x[0],at:Math.round(x[1]),title:x[0]+'-এর সময় হয়েছে ('+fmt(x[1])+')',body:'নামাজ আদায় করে পরের পড়ার ব্লকে ফিরে আসুন।'});
    });
  }
  if(N.deadline){
    var dl=deadlineLeft(),left=PRE.filter(function(x){return !state.done[x[0]];}).length;
    if(dl>0&&dl<=10&&left>0)ev.push({key:'dl',at:9*60,title:'আবেদনের শেষ সময়ের আর '+bn(dl)+' দিন বাকি',body:'আবেদনের '+bn(left)+'টি কাজ এখনো বাকি। আজই সেরে ফেলুন।'});
  }
  return ev.sort(function(a,b){return a.at-b.at;});
}
function loadFired(){try{return JSON.parse(localStorage.getItem(FIRED_KEY)||'{}')||{};}catch(e){return {};}}
function saveFired(f){try{localStorage.setItem(FIRED_KEY,JSON.stringify(f));}catch(e){}}
function getReg(){
  if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return Promise.resolve(null);
  return navigator.serviceWorker.getRegistration().catch(function(){return null;});
}
function showNotif(title,body,tag,fromCheck){
  var opts={body:body,icon:'assets/logo.svg',badge:'assets/logo.svg',tag:tag||'prostuti',renotify:true,vibrate:[200,100,200],lang:'bn',data:{url:location.href.split('#')[0]+'#today'}};
  if(APP){if(!fromCheck&&notifPerm()==='granted'){try{APP.notify(title,body,tag||'prostuti');}catch(e){}}}
  else if(notifPerm()==='granted'){
    getReg().then(function(reg){
      if(reg&&reg.showNotification)return reg.showNotification(title,opts);
      try{var n=new Notification(title,opts);n.onclick=function(){window.focus();location.hash='#today';n.close();};}catch(e){}
    }).catch(function(){});
  }
  if(!document.hidden)toast(title);
  beep();
}
function checkReminders(){
  if(!state.notify.on)return;
  var now=new Date(),m=now.getHours()*60+now.getMinutes(),day=ymd(now),f=loadFired(),changed=false;
  Object.keys(f).forEach(function(k){if(k.indexOf(day+'|')!==0){delete f[k];changed=true;}});
  remindEvents(now).forEach(function(e){
    var k=day+'|'+e.key;
    /* ১৫ মিনিটের মধ্যে পাতা খুললেও রিমাইন্ডার পাবেন; এর চেয়ে পুরোনো হলে বাদ */
    if(m>=e.at&&m<e.at+15&&!f[k]){f[k]=1;changed=true;showNotif(e.title,e.body,e.key,true);}
  });
  if(changed)saveFired(f);
  var nx=document.getElementById('nextRem');if(nx)nx.innerHTML=nextRemText();
}
function nextRemText(){
  if(!state.notify.on)return 'রিমাইন্ডার বন্ধ আছে।';
  var now=new Date(),m=now.getHours()*60+now.getMinutes();
  var e=remindEvents(now).filter(function(x){return x.at>m;})[0],when='আজ';
  if(!e){e=remindEvents(addD(now,1))[0];when='আগামীকাল';}
  if(!e)return 'আজ আর কোনো রিমাইন্ডার নেই।';
  return 'পরের রিমাইন্ডার: <b>'+when+' '+fmt(e.at)+'</b>, '+esc(e.title);
}
function remindHtml(){
  var N=state.notify,p=notifPerm(),st,cls='chip';
  if(!N.on){st='বন্ধ';}
  else if(p==='granted'){st='চালু';cls+=' full';}
  else if(p==='denied'){st='ব্লক করা';cls+=' gold';}
  else if(p==='unsupported'){st='শুধু পাতার ভেতরে';cls+=' gold';}
  else {st='অনুমতি বাকি';cls+=' gold';}
  var warn='';
  if(APP&&p==='denied')warn='ফোনের Settings, তারপর Apps, তারপর প্রস্তুতি কেন্দ্র, তারপর Notifications-এ গিয়ে নোটিফিকেশন চালু করুন।';
  else if(APP);
  else if(p==='denied')warn='ব্রাউজার এই সাইটের নোটিফিকেশন ব্লক করে রেখেছে। ঠিকানা বারের বাম পাশের তালা বা (i) চিহ্নে চাপ দিয়ে Notifications "Allow" করুন, তারপর পাতাটি আবার খুলুন।';
  else if(p==='unsupported'||!secureOk())warn='এই ব্রাউজারে বা এভাবে খোলা পাতায় সিস্টেম নোটিফিকেশন দেওয়া যায় না। পাতা খোলা থাকলে ভেতরে বার্তা ও শব্দ পাবেন। মোবাইলে নোটিফিকেশন পেতে সাইটটি https ঠিকানায় খুলুন, অথবা নিচের ক্যালেন্ডার ফাইল ব্যবহার করুন।';
  var leads=[0,5,10,15,30];
  return '<section class="card remind" id="remind">'+
   '<div class="grp-h"><h3>'+svgI('i-bell')+' সময়মতো মনে করিয়ে দেওয়া</h3><span class="'+cls+'">'+st+'</span></div>'+
   '<p class="note" style="margin:4px 0 10px">প্রতিটি পড়ার ব্লক, নামাজ ও আবেদনের শেষ সময়ের আগে কম্পিউটার বা মোবাইলে নোটিফিকেশন আসবে। '+(APP?'অ্যাপ বন্ধ থাকলেও ফোন নিজেই মনে করিয়ে দেবে (আগামী ৭ দিনের সূচি বসানো থাকে; সপ্তাহে অন্তত একবার অ্যাপটি খুলুন)।':'এর জন্য সাইটটি ব্রাউজারে খোলা রাখুন (অন্য ট্যাবে বা ছোট করে রাখলেও চলবে)।')+'</p>'+
   (warn?'<p class="warnbox">'+warn+'</p>':'')+
   '<div class="row"><button class="btn'+(N.on?' ghost':'')+'" type="button" data-act="ntoggle">'+(N.on?'রিমাইন্ডার বন্ধ করুন':svgI('i-bell')+'রিমাইন্ডার চালু করুন')+'</button>'+
   '<button class="btn ghost" type="button" data-act="ntest">পরীক্ষামূলক নোটিফিকেশন</button></div>'+
   '<div class="row" style="margin-top:12px;align-items:center"><div class="field"><label for="nLead">পড়ার ব্লকের কত আগে</label><select id="nLead">'+leads.map(function(l){return '<option value="'+l+'"'+(Number(N.lead)===l?' selected':'')+'>'+(l?bn(l)+' মিনিট আগে':'ঠিক শুরুর সময়')+'</option>';}).join('')+'</select></div>'+
   [['study','পড়ার ব্লক'],['prayer','নামাজের সময়'],['deadline','আবেদনের শেষ সময়'],['opt','ঐচ্ছিক ব্যায়াম']].map(function(o){return '<label class="tog"><input type="checkbox" data-n="'+o[0]+'"'+(N[o[0]]?' checked':'')+'> '+o[1]+'</label>';}).join('')+'</div>'+
   '<p class="note" id="nextRem" style="margin:10px 0 0">'+nextRemText()+'</p>'+
   '<details class="cal"><summary>ব্রাউজার বন্ধ থাকলেও অ্যালার্ম চান? ক্যালেন্ডারে যোগ করুন</summary>'+
   '<p class="note">পুরো ৩০ দিনের সময়সূচি অ্যালার্মসহ একটি ক্যালেন্ডার ফাইলে (.ics) নামিয়ে ফোন বা কম্পিউটারের ক্যালেন্ডারে যোগ করুন। তখন ব্রাউজার বন্ধ থাকলেও ক্যালেন্ডার অ্যাপ নিজেই মনে করিয়ে দেবে।</p>'+
   '<div class="row" style="align-items:center"><label class="tog"><input type="checkbox" id="icsPr"> নামাজের সময়ও যোগ করুন</label><button class="btn" type="button" data-act="ics">ক্যালেন্ডার ফাইল নামান</button></div>'+
   '<ul class="tips" style="margin-top:10px"><li><b>অ্যান্ড্রয়েড:</b> ফাইলটি খুললে Samsung বা অন্য ক্যালেন্ডার অ্যাপ ইভেন্ট যোগ করতে চাইবে। গুগল ক্যালেন্ডারে যোগ করতে কম্পিউটারে calendar.google.com, তারপর Settings, তারপর Import।</li><li><b>আইফোন:</b> Safari-তে ফাইলটি খুলে "Add All" চাপুন।</li><li><b>কম্পিউটার:</b> ফাইলে ডাবল ক্লিক করলে Outlook বা Windows ক্যালেন্ডারে যোগ হয়।</li><li>শুরুর তারিখ বা শহর বদলালে ফাইলটি আবার নামিয়ে যোগ করুন (আগেরগুলো মুছে)।</li></ul>'+
   '</details></section>';
}
function paintBell(){var b=document.getElementById('bellBtn');if(b)b.classList.toggle('on',!!state.notify.on);}
function repaintRemind(){var b=document.getElementById('remindBox');if(b)b.innerHTML=remindHtml();paintBell();}

/* ক্যালেন্ডার (.ics) ফাইল */
function icsEsc(s){return plain(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');}
function icsFold(line){
  var out='',cur='',bytes=0,enc=window.TextEncoder?new TextEncoder():null;
  Array.from(line).forEach(function(ch){
    var b=enc?enc.encode(ch).length:1;
    if(bytes+b>73){out+=cur+'\r\n ';cur='';bytes=1;}
    cur+=ch;bytes+=b;
  });
  return out+cur;
}
function icsDT(date,mins){
  var d=new Date(date.getFullYear(),date.getMonth(),date.getDate(),0,Math.round(mins));
  return d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'T'+pad(d.getHours())+pad(d.getMinutes())+'00';
}
function buildIcs(withPr){
  var L=Number(state.notify.lead)||0,now=new Date(),stamp=now.getUTCFullYear()+pad(now.getUTCMonth()+1)+pad(now.getUTCDate())+'T'+pad(now.getUTCHours())+pad(now.getUTCMinutes())+'00Z';
  var out=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Prostuti Kendro//BN','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:প্রস্তুতি কেন্দ্র','X-WR-TIMEZONE:Asia/Dhaka'];
  function ev(uid,start,end,sum,desc,lead){
    out.push('BEGIN:VEVENT','UID:'+uid+'-'+state.start+'@prostuti','DTSTAMP:'+stamp,'DTSTART:'+start,'DTEND:'+end,'SUMMARY:'+icsEsc(sum),'DESCRIPTION:'+icsEsc(desc),
      'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(sum),'TRIGGER:-'+lead,'END:VALARM','END:VEVENT');
  }
  for(var n=1;n<=30;n++){
    var di=dayItems(n);
    di.items.forEach(function(it){
      if(it.k==='b'){if(it.opt&&!state.notify.opt)return;ev('d'+n+'-'+it.id,icsDT(di.date,it.t),icsDT(di.date,it.t+it.dur),'দিন '+bn(n)+': '+it.what,it.txt,'PT'+L+'M');}
      else if(withPr){ev('d'+n+'-p'+it.n,icsDT(di.date,it.t),icsDT(di.date,it.t+15),it.n,'নামাজের সময় (আনুমানিক)','PT0M');}
    });
  }
  ev('deadline',icsDT(new Date(2027,0,8),9*60),icsDT(new Date(2027,0,8),9*60+30),'আবেদনের শেষ দিন (আজ মধ্যরাত পর্যন্ত)','baccp.teletalk.com.bd-এ আবেদন ও ফি জমা নিশ্চিত করুন।','P1D');
  out.push('END:VCALENDAR');
  return out.map(icsFold).join('\r\n')+'\r\n';
}
function downloadText(name,text,type){
  if(APP){try{APP.saveFile(name,text,type.split(';')[0]);}catch(e){toast('ফাইল সেভ করা যায়নি।');}return;}
  var blob=new Blob([text],{type:type});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},800);
}
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-act]');if(!b)return;
  var a=b.dataset.act;
  if(a==='ntoggle'){
    if(state.notify.on){state.notify.on=false;save();repaintRemind();syncAlarms();toast('রিমাইন্ডার বন্ধ হয়েছে।');return;}
    state.notify.on=true;save();
    if(notifSupport()&&notifPerm()!=='granted'&&notifPerm()!=='denied'){
      var fired1=false,done=function(p){if(fired1)return;fired1=true;repaintRemind();if(p==='granted'){toast('রিমাইন্ডার চালু হয়েছে।');showNotif('রিমাইন্ডার চালু হয়েছে','এখন থেকে পড়া ও নামাজের সময় মনে করিয়ে দেওয়া হবে।','welcome');}else toast('অনুমতি পাওয়া যায়নি। শুধু পাতার ভেতরে বার্তা আসবে।');checkReminders();};
      askPerm(done);
    }else{repaintRemind();toast('রিমাইন্ডার চালু হয়েছে।');checkReminders();}
    syncAlarms();
  }
  else if(a==='ntest'){
    var once=false,go=function(){if(once)return;once=true;showNotif('পরীক্ষা: নোটিফিকেশন কাজ করছে','এভাবেই প্রতিটি পড়া ও নামাজের সময় মনে করিয়ে দেওয়া হবে।','test');repaintRemind();};
    if(notifSupport()&&notifPerm()!=='granted'&&notifPerm()!=='denied'){askPerm(go);}
    else go();
  }
  else if(a==='ics'){
    var pr2=document.getElementById('icsPr');
    downloadText('prostuti-calendar.ics',buildIcs(pr2&&pr2.checked),'text/calendar;charset=utf-8');
    toast('ক্যালেন্ডার ফাইল নামানো হয়েছে। এখন ক্যালেন্ডারে যোগ করুন।');
  }
});
document.addEventListener('change',function(e){
  var t=e.target;
  if(t.matches('input[type=checkbox][data-n]')){state.notify[t.dataset.n]=t.checked;save();syncAlarms();var nx=document.getElementById('nextRem');if(nx)nx.innerHTML=nextRemText();}
  else if(t.id==='nLead'){state.notify.lead=Number(t.value)||0;save();syncAlarms();var nx2=document.getElementById('nextRem');if(nx2)nx2.innerHTML=nextRemText();}
});
setInterval(checkReminders,20000);
document.addEventListener('visibilitychange',function(){if(!document.hidden){checkReminders();syncAlarms();}});
syncAlarms();

/* কিবোর্ড শর্টকাট */
var KEYV=['today','plan','syllabus','cards','focus','viva','apply'];
document.addEventListener('keydown',function(e){
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  var t=e.target,typing=t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  if(typing)return;
  var k=e.key,d=BN.indexOf(k);if(d>=0)k=String(d);
  if(/^[1-7]$/.test(k)){location.hash='#'+KEYV[Number(k)-1];e.preventDefault();return;}
  var onBtn=t&&(t.tagName==='BUTTON'||t.tagName==='SUMMARY');
  if(k===' '&&onBtn)return; /* বোতামে থাকলে Space বোতামটিই চাপে */
  if(view==='cards'&&fc.queue.length){
    var map={' ':'flip','ArrowRight':'next','ArrowLeft':'prev','j':'know','J':'know','a':'again','A':'again','n':'learned','N':'learned'};
    if(map[k]){e.preventDefault();var bt=document.querySelector('#fcBox [data-act="'+map[k]+'"]');if(bt)bt.click();}
  }else if(view==='focus'&&k===' '){
    e.preventDefault();var sb=document.getElementById('tStart');if(sb)sb.click();
  }
});

/* টাইমার চলাকালে পাতা বন্ধ করলে সতর্কতা */
window.addEventListener('beforeunload',function(e){if(tm.running){e.preventDefault();e.returnValue='';}});

/* প্রতি আধা মিনিটে পরের নামাজ ও "এখন" হালনাগাদ */
setInterval(function(){var e=document.getElementById('nextP');if(e)e.innerHTML=nextHtml();refreshNow();
  [].forEach.call(document.querySelectorAll('.bt-run'),function(r){r.textContent=dur((nowMins()-hm(r.dataset.s)+1440)%1440);});},30000);
if(window.matchMedia){var mq=matchMedia('(prefers-color-scheme: dark)');if(mq.addEventListener)mq.addEventListener('change',applyTheme);}

/* অফলাইনে চালানো ও ফোনে ইনস্টল (শুধু http/https এ কাজ করে, ফাইল থেকে খুললে নয়) */
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
  window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){});});
}

window.addEventListener('hashchange',route);
applyTheme();
paintLastBackup();
route();
checkReminders();
paintBell();
document.getElementById('bellBtn').addEventListener('click',function(e){if(location.hash==='#remind'){e.preventDefault();var r=document.getElementById('remind');if(r)r.scrollIntoView({behavior:'smooth',block:'start'});}});

/* ================= ক্লাউড সিঙ্ক (Firebase, ইমেইল লগইন) =================
   ওয়েব ও অ্যাপ একই অ্যাকাউন্টে লগইন করলে তথ্য দুই জায়গায় মিলে যায়।
   প্রতিটি টিক, কার্ড, দিনের হিসাব আলাদাভাবে সময়সহ রাখা হয়; মেলানোর সময় যেটি পরে বদলেছে সেটি থাকে,
   তাই দুই ডিভাইসে আলাদা কাজ করলে কোনোটিই হারায় না। থিম ও রিমাইন্ডারের সেটিং প্রতিটি ডিভাইসে আলাদা থাকে। */
var CFG=window.SYNC_CONFIG||{};
var AUTH_KEY='army-prep-auth',SYNC_KEY='army-prep-sync';
var SYNC_MAPS=['done','times','topics','focus','viva','cards.srs','cards.log'];
var SYNC_SCAL=['start','city','myTimes','cards.daily','cards.custom'];
var S={snap:{},ts:{},dirty:false,lastOk:0},auth=null,sy={busy:false,again:false,st:'off',msg:'',t:0,poll:0};
function syncReady(){return !!(CFG.apiKey&&CFG.projectId);}
function loadJ(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function saveJ(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function getP(p){return p.split('.').reduce(function(o,k){return o==null?o:o[k];},state);}
function setP(p,v){var ks=p.split('.'),o=state;for(var i=0;i<ks.length-1;i++)o=o[ks[i]];o[ks[ks.length-1]]=v;}
/* সিঙ্কযোগ্য তথ্যকে "পথ: মান" তালিকায় ভাঙা */
function flat(){
  var f={};
  SYNC_SCAL.forEach(function(p){var v=getP(p);if(v!==undefined)f[p]=JSON.stringify(v);});
  SYNC_MAPS.forEach(function(p){var m=getP(p)||{};Object.keys(m).forEach(function(k){f[p+'\n'+k]=JSON.stringify(m[k]);});});
  return f;
}
function putPath(p,json){
  var i=p.indexOf('\n');
  if(i<0){setP(p,JSON.parse(json));return;}
  var m=getP(p.slice(0,i));if(m)m[p.slice(i+1)]=JSON.parse(json);
}
function dropPath(p){var i=p.indexOf('\n');if(i<0)return;var m=getP(p.slice(0,i));if(m)delete m[p.slice(i+1)];}
/* কোন কোন জিনিস বদলেছে তা সময়সহ চিহ্নিত করা */
function stamp(){
  var f=flat(),now=Date.now(),ch=false;
  Object.keys(f).forEach(function(p){if(S.snap[p]!==f[p]){S.ts[p]=now;ch=true;}});
  Object.keys(S.snap).forEach(function(p){if(!(p in f)){S.ts[p]=now;ch=true;}});
  S.snap=f;if(ch)S.dirty=true;saveJ(SYNC_KEY,S);
  return ch;
}
/* ক্লাউডের তথ্য স্থানীয় তথ্যের সঙ্গে মেলানো; স্থানীয় কিছু বদলালে true */
function mergeRemote(R){
  var f=flat(),chg=false,seen={};
  var rv=R&&R.v||{},rt=R&&R.t||{};
  [f,S.ts,rv,rt].forEach(function(o){Object.keys(o).forEach(function(p){seen[p]=1;});});
  Object.keys(seen).forEach(function(p){
    var lt=S.ts[p]||0,r=rt[p]||0;
    var remoteWins=r>lt||(r===lt&&r>0&&(rv[p]!==f[p]));
    if(!remoteWins)return;
    if(p in rv){if(f[p]!==rv[p]){putPath(p,rv[p]);chg=true;}}
    else if(p in f){dropPath(p);chg=true;}
    S.ts[p]=r;
  });
  return chg;
}
function payload(){return JSON.stringify({v:flat(),t:S.ts});}

/* নেটওয়ার্ক: অ্যাপে ফোনের নিজস্ব সংযোগ, ওয়েবে fetch */
var httpCbs={},httpSeq=0;
window.__httpDone=function(id,status,text){var cb=httpCbs[id];delete httpCbs[id];if(cb)cb({status:status,text:text});};
function net(method,url,headers,body){
  if(APP&&APP.http){
    return new Promise(function(res){var id=++httpSeq;httpCbs[id]=res;
      try{APP.http(id,method,url,JSON.stringify(headers||{}),body==null?'':body);}catch(e){delete httpCbs[id];res({status:0,text:''});}});
  }
  return fetch(url,{method:method,headers:headers||{},body:body==null?undefined:body,cache:'no-store'})
    .then(function(r){return r.text().then(function(t){return {status:r.status,text:t};});},function(){return {status:0,text:''};});
}
function jparse(t){try{return JSON.parse(t);}catch(e){return null;}}
var AUTH_BASE=CFG.authBase||'https://identitytoolkit.googleapis.com/v1';
var TOKEN_BASE=CFG.tokenBase||'https://securetoken.googleapis.com/v1';
var FS_BASE=CFG.fsBase||'https://firestore.googleapis.com/v1';
var AUTH_ERR={EMAIL_EXISTS:'এই ইমেইলে আগেই অ্যাকাউন্ট আছে। "লগইন" চাপুন।',EMAIL_NOT_FOUND:'এই ইমেইলে কোনো অ্যাকাউন্ট নেই। আগে "নতুন অ্যাকাউন্ট" খুলুন।',
  INVALID_PASSWORD:'পাসওয়ার্ড ঠিক হয়নি।',INVALID_LOGIN_CREDENTIALS:'ইমেইল বা পাসওয়ার্ড ঠিক হয়নি।',INVALID_EMAIL:'ইমেইল ঠিকানাটি সঠিক নয়।',
  WEAK_PASSWORD:'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।',MISSING_PASSWORD:'পাসওয়ার্ড দিন।',TOO_MANY_ATTEMPTS_TRY_LATER:'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
  USER_DISABLED:'এই অ্যাকাউন্ট বন্ধ করা আছে।',OPERATION_NOT_ALLOWED:'Firebase-এ Email/Password লগইন চালু করা হয়নি।'};
function authErr(r){
  if(!r||r.status===0)return 'ইন্টারনেট সংযোগ পাওয়া যায়নি।';
  var j=jparse(r.text),code=j&&j.error&&j.error.message||'';code=String(code).split(' ')[0].split(':')[0];
  return AUTH_ERR[code]||('সমস্যা হয়েছে ('+(code||r.status)+')।');
}
function authCall(path,body){
  return net('POST',AUTH_BASE+'/'+path+'?key='+encodeURIComponent(CFG.apiKey),{'Content-Type':'application/json'},JSON.stringify(body));
}
function setAuth(j,email){
  auth={email:email,uid:j.localId||j.user_id,idToken:j.idToken||j.id_token,refresh:j.refreshToken||j.refresh_token,exp:Date.now()+((Number(j.expiresIn||j.expires_in)||3600)-120)*1000};
  saveJ(AUTH_KEY,auth);
}
function ensureToken(){
  if(!auth)return Promise.reject('nologin');
  if(Date.now()<auth.exp)return Promise.resolve(auth.idToken);
  return net('POST',TOKEN_BASE+'/token?key='+encodeURIComponent(CFG.apiKey),{'Content-Type':'application/x-www-form-urlencoded'},
    'grant_type=refresh_token&refresh_token='+encodeURIComponent(auth.refresh)).then(function(r){
    if(r.status===200){var j=jparse(r.text);if(j){setAuth(j,auth.email);return auth.idToken;}}
    if(r.status===400||r.status===401||r.status===403){var e=new Error('relogin');e.relogin=true;throw e;}
    throw new Error('net');
  });
}
function docUrl(){return FS_BASE+'/projects/'+encodeURIComponent(CFG.projectId)+'/databases/(default)/documents/users/'+encodeURIComponent(auth.uid);}
function getDoc(tok){
  return net('GET',docUrl(),{Authorization:'Bearer '+tok}).then(function(r){
    if(r.status===404)return null;
    if(r.status!==200){var e=new Error('get '+r.status);e.status=r.status;throw e;}
    var j=jparse(r.text);
    return {blob:j&&j.fields&&j.fields.blob&&j.fields.blob.stringValue||'',time:j&&j.updateTime||''};
  });
}
function putDoc(tok,blob,prevTime){
  var q='?updateMask.fieldPaths=blob&updateMask.fieldPaths=updated&'+(prevTime?'currentDocument.updateTime='+encodeURIComponent(prevTime):'currentDocument.exists=false');
  return net('PATCH',docUrl()+q,{Authorization:'Bearer '+tok,'Content-Type':'application/json'},
    JSON.stringify({fields:{blob:{stringValue:blob},updated:{integerValue:String(Date.now())}}})).then(function(r){
    if(r.status===200)return true;
    if(r.status===400||r.status===409||r.status===412){var j=jparse(r.text),st=j&&j.error&&j.error.status||'';
      if(st==='FAILED_PRECONDITION'||st==='ALREADY_EXISTS'||st==='ABORTED'||r.status===409||r.status===412)return false;}
    var e=new Error('put '+r.status);e.status=r.status;throw e;
  });
}
/* সিঙ্কের এক চক্র: ক্লাউড থেকে আনা, মেলানো, দরকার হলে পাঠানো */
function syncNow(tries){
  if(!syncReady()||!auth)return Promise.resolve();
  if(sy.busy){sy.again=true;return Promise.resolve();}
  sy.busy=true;setSync('busy');tries=tries||0;
  var tok;
  return ensureToken().then(function(t){tok=t;return getDoc(tok);}).then(function(doc){
    var R=doc&&doc.blob?jparse(doc.blob):null;
    if(R&&mergeRemote(R)){S.snap=flat();saveJ(SYNC_KEY,S);save();afterRemote();}
    var out=payload();
    if(doc&&doc.blob===out)return true;
    return putDoc(tok,out,doc?doc.time:null);
  }).then(function(ok){
    sy.busy=false;
    if(ok===false&&tries<3)return syncNow(tries+1);
    S.dirty=false;S.lastOk=Date.now();saveJ(SYNC_KEY,S);setSync('ok');
    if(sy.again){sy.again=false;return syncNow();}
  }).catch(function(e){
    sy.busy=false;
    if(e&&e.relogin){logout(true);setSync('off','লগইনের মেয়াদ শেষ। আবার লগইন করুন।');return;}
    if(e&&(e.status===403||e.status===401))setSync('err','ক্লাউডে লেখার অনুমতি নেই। Firestore-এর নিয়ম ঠিক আছে কিনা দেখুন।');
    else if(e&&e.status===404)setSync('err','Firestore ডেটাবেস খোলা হয়নি।');
    else setSync(navigator.onLine===false?'offline':'err',navigator.onLine===false?'অফলাইন। নেট এলে নিজে থেকে সিঙ্ক হবে।':'সিঙ্ক হয়নি, একটু পরে আবার চেষ্টা হবে।');
  });
}
/* ক্লাউড থেকে নতুন তথ্য এলে পাতা হালনাগাদ (কার্ড চলার মাঝে কার্ড না সরিয়ে) */
function afterRemote(){
  if(view==='cards'){var s=document.getElementById('fcStats');if(s)s.innerHTML=fcStatsHtml();}
  else{var y=window.scrollY;render(true);window.scrollTo(0,y);}
  refreshStats();syncAlarms();
}
function scheduleSync(){clearTimeout(sy.t);sy.t=setTimeout(function(){syncNow();},2500);}
function setSync(st,msg){sy.st=st;sy.msg=msg||'';paintSyncBtn();var d=document.getElementById('syncDlg');if(d&&d.open)paintSyncDlg();}
function paintSyncBtn(){
  var b=document.getElementById('syncBtn');if(!b)return;
  var st=!syncReady()||!auth?'off':sy.st;
  b.dataset.st=st;
  var lab={off:'সিঙ্ক বন্ধ: লগইন করুন',busy:'সিঙ্ক হচ্ছে…',ok:'সিঙ্ক হয়েছে',err:'সিঙ্কে সমস্যা',offline:'অফলাইন'}[st]||'সিঙ্ক';
  b.setAttribute('aria-label',lab);b.title=lab;
}
function ago(t){if(!t)return 'এখনো হয়নি';var m=Math.round((Date.now()-t)/60000);return m<1?'এইমাত্র':m<60?bn(m)+' মিনিট আগে':m<1440?bn(Math.round(m/60))+' ঘণ্টা আগে':bn(Math.round(m/1440))+' দিন আগে';}
function paintSyncDlg(){
  var d=document.getElementById('syncBody');if(!d)return;
  var h;
  if(!syncReady()){
    h='<p>সিঙ্ক এখনো চালু হয়নি। Firebase প্রজেক্টের <b>apiKey</b> ও <b>projectId</b> <code>js/sync-config.js</code> ফাইলে বসালে চালু হবে।</p>';
  }else if(!auth){
    h='<p class="note">ওয়েব ও অ্যাপে একই ইমেইল ও পাসওয়ার্ডে লগইন করুন। তাহলে একটিতে যা করবেন, অন্যটিতেও দেখা যাবে।</p>'+
      '<form id="syncForm" autocomplete="on"><div class="field"><label for="syEmail">ইমেইল</label><input id="syEmail" type="email" autocomplete="email" required></div>'+
      '<div class="field" style="margin-top:8px"><label for="syPass">পাসওয়ার্ড (অন্তত ৬ অক্ষর)</label><input id="syPass" type="password" autocomplete="current-password" minlength="6"></div>'+
      '<p class="note sy-msg" id="syMsg" role="status">'+esc(sy.msg)+'</p>'+
      '<div class="row"><button class="btn" type="submit" data-sy="in">লগইন</button><button class="btn ghost" type="button" data-sy="up">নতুন অ্যাকাউন্ট খুলুন</button></div>'+
      '<button class="linkish" type="button" data-sy="reset">পাসওয়ার্ড ভুলে গেছি</button></form>';
  }else{
    var st={busy:'সিঙ্ক হচ্ছে…',ok:'সিঙ্ক ঠিক আছে',err:'সমস্যা',offline:'অফলাইন',off:'বন্ধ'}[sy.st]||'';
    h='<p>লগইন করা আছে: <b>'+esc(auth.email)+'</b></p>'+
      '<p class="note">অবস্থা: <b>'+st+'</b> · শেষ সিঙ্ক: '+ago(S.lastOk)+'</p>'+(sy.msg?'<p class="warnbox">'+esc(sy.msg)+'</p>':'')+
      '<p class="note">টিক, কার্ডের হিসাব, ফোকাস সময়, ভাইভা, সিলেবাস, শুরুর তারিখ ও নামাজের সময় দুই জায়গায় মিলে যায়। থিম ও রিমাইন্ডার প্রতিটি ডিভাইসে আলাদা।</p>'+
      '<div class="row"><button class="btn" type="button" data-sy="now">এখনই সিঙ্ক করুন</button><button class="btn ghost" type="button" data-sy="out">লগআউট</button></div>';
  }
  d.innerHTML=h;
}
function logout(keepMsg){auth=null;saveJ(AUTH_KEY,null);S={snap:flat(),ts:{},dirty:false,lastOk:0};saveJ(SYNC_KEY,S);if(!keepMsg)setSync('off');else paintSyncBtn();}
function doAuth(kind){
  var em=(document.getElementById('syEmail')||{}).value||'',pw=(document.getElementById('syPass')||{}).value||'';
  var msg=document.getElementById('syMsg');em=em.trim();
  if(!em){if(msg)msg.textContent='ইমেইল দিন।';return;}
  if(kind==='reset'){
    if(msg)msg.textContent='পাঠানো হচ্ছে…';
    authCall('accounts:sendOobCode',{requestType:'PASSWORD_RESET',email:em}).then(function(r){
      if(msg)msg.textContent=r.status===200?'পাসওয়ার্ড বদলের লিংক ইমেইলে পাঠানো হয়েছে।':authErr(r);});
    return;
  }
  if(pw.length<6){if(msg)msg.textContent='পাসওয়ার্ড অন্তত ৬ অক্ষরের দিন।';return;}
  if(msg)msg.textContent=kind==='up'?'অ্যাকাউন্ট খোলা হচ্ছে…':'লগইন হচ্ছে…';
  [].forEach.call(document.querySelectorAll('#syncForm button'),function(b){b.disabled=true;});
  authCall(kind==='up'?'accounts:signUp':'accounts:signInWithPassword',{email:em,password:pw,returnSecureToken:true}).then(function(r){
    var j=r.status===200?jparse(r.text):null;
    if(!j||!j.idToken){sy.msg=authErr(r);paintSyncDlg();var e2=document.getElementById('syEmail');if(e2)e2.value=em;return;}
    setAuth(j,em);
    /* এই ডিভাইসের এখনকার তথ্যকে পুরোনো ধরা হয় (সময় ১): ক্লাউডে একই জিনিস থাকলে ক্লাউডের মান থাকবে, বাকি সব যোগ হবে */
    var f=flat();S={snap:f,ts:{},dirty:true,lastOk:0};Object.keys(f).forEach(function(p){S.ts[p]=1;});saveJ(SYNC_KEY,S);
    sy.msg='';paintSyncDlg();paintSyncBtn();
    toast(kind==='up'?'অ্যাকাউন্ট খোলা হয়েছে, সিঙ্ক শুরু হলো।':'লগইন হয়েছে, সিঙ্ক শুরু হলো।');
    syncNow();
  });
}
function syncInit(){
  auth=syncReady()?loadJ(AUTH_KEY):null;
  var s=loadJ(SYNC_KEY);if(s&&s.snap&&s.ts)S=s;
  if(auth)stamp();else S.snap=flat();
  syncHook=function(){if(!auth)return;if(stamp())scheduleSync();};
  var b=document.getElementById('syncBtn'),dlg=document.getElementById('syncDlg');
  if(b&&dlg){
    b.addEventListener('click',function(){sy.msg=sy.st==='err'||sy.st==='offline'?sy.msg:'';paintSyncDlg();if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','');});
    dlg.addEventListener('click',function(e){
      if(e.target===dlg||e.target.closest('[data-sy="close"]')){dlg.close();return;}
      var t=e.target.closest('[data-sy]');if(!t)return;var k=t.dataset.sy;
      if(k==='up'||k==='reset')doAuth(k);
      else if(k==='now'){syncNow();}
      else if(k==='out'){logout();paintSyncDlg();toast('লগআউট হয়েছে। এই ডিভাইসের তথ্য থেকে গেছে।');}
    });
    dlg.addEventListener('submit',function(e){if(e.target.id==='syncForm'){e.preventDefault();doAuth('in');}});
  }
  paintSyncBtn();
  if(auth){setSync('busy');syncNow();}
  /* অন্য ডিভাইসের বদল আনতে: পাতা খোলা থাকলে প্রতি ২০ সেকেন্ডে, আর পাতায় ফিরলে সঙ্গে সঙ্গে */
  setInterval(function(){if(auth&&!document.hidden)syncNow();},20000);
  document.addEventListener('visibilitychange',function(){if(auth&&!document.hidden)syncNow();});
  window.addEventListener('online',function(){if(auth)syncNow();});
}
syncInit();
})();
