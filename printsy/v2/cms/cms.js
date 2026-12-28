/* Printsy CMS · bewerkmodus op de site zelf.
 *
 * Opslag:
 *  - Met Supabase (window.PRINTSY_CMS = {url, key} in cms/config.js): inhoud staat in
 *    tabel `site` (rij id=1, kolom data jsonb), foto's in storage-bucket `media`.
 *    Bezoekers lezen publiek; alleen ingelogde beheerders mogen schrijven (zie supabase.sql).
 *  - Zonder config: demomodus. Open de site met ?bewerk; wijzigingen blijven alleen
 *    in deze browser (localStorage).
 *
 * Dit script staat vóór het hoofdscript van de pagina, zodat aangepaste teksten
 * al op hun plek staan voordat de rest van de pagina ze inleest.
 */
(function(){
'use strict';
var CFG=window.PRINTSY_CMS||{};
var LIVE=!!(CFG.url&&CFG.key);
var CACHE='printsy-cms-cache',DEMO='printsy-cms-demo',TOK='printsy-cms-token';
var THEMES=[
  {id:'kader',name:'Kader',hint:'wazige video in een rand'},
  {id:'zacht',name:'Zacht',hint:'video vloeit over in crème'},
  {id:'instagram',name:'Instagram',hint:'blauw boven, video onder'},
  {id:'machine',name:'Machine',hint:'echte machine op blauw'}
];
var PALETTE=[['Printsy-rood','#B10439'],['Fel rood','#E0164F'],['Blauw','#ACCBF9'],['Crème','#F7F1E8'],['Wijnrood','#2B0F16'],['Wit','#FFFFFF']];
var ROLES=[['accent','Titelaccent','--c-accent'],['btn','Hoofdknop','--c-btn'],['frame','Rand / vlak','--c-frame']];
var DEF_COLORS={accent:'#E0164F',btn:'#E0164F',frame:'#ACCBF9'};

/* ---------- sleutels voor bewerkbare elementen ---------- */
var TXT='h1,h2,h3,h4,p,li,summary,figcaption,blockquote,label,.btn .lg,.btn .sh,.st strong,.st small,.th,.eyebrow,.ost h3,.ost p,footer span,.cline2';
var SKIP='#tabs,#tpanel,#lgal,#lbx,#cms-bar,#cms-panel,.stxt,script,style,noscript,.excuse .sw,.excuse .slotw,.h1slot';
function area(el){var s=el.closest('section,footer,header,nav,.mcta,.mmenu');if(!s)return 'x';return s.id||(s.className||s.tagName).toString().split(' ')[0];}
function keyed(){
  var out=[],count={};
  document.querySelectorAll(TXT).forEach(function(el){
    if(el.closest(SKIP)||el.closest('[contenteditable=false]'))return;
    if(el.querySelector(TXT.replace(/,/g,',')))return; // alleen de binnenste
    if(!el.textContent.trim())return;
    var a=area(el),t=el.tagName.toLowerCase();count[a+t]=(count[a+t]||0)+1;
    el.dataset.ck=a+':'+t+':'+count[a+t];out.push(el);
  });
  var m={};
  document.querySelectorAll('img,video').forEach(function(el){
    if(el.closest(SKIP))return;var a=area(el);m[a]=(m[a]||0)+1;el.dataset.cm=a+':m:'+m[a];
  });
  return out;
}
var SAFE=/<(?!\/?(br|em|strong|b|i)\b)[^>]*>/gi;
function clean(h){return h.replace(SAFE,'').replace(/\s(on\w+|style)="[^"]*"/gi,'');}

/* ---------- toepassen ---------- */
var mq=matchMedia('(max-width:760px)');
function applyText(el,v){
  if(el.hasAttribute('data-short')){
    if(v.l!=null){el.dataset.long=v.l;}
    if(v.s!=null){el.setAttribute('data-short',v.s);}
    el.innerHTML=clean(mq.matches?(el.getAttribute('data-short')):(el.dataset.long||el.innerHTML));
  }else if(v.h!=null){el.innerHTML=clean(v.h);}
}
function apply(d){
  if(!d)return;
  var root=document.documentElement;
  if(d.theme&&d.theme!=='kader')root.setAttribute('data-theme',d.theme);else root.removeAttribute('data-theme');
  var c=Object.assign({},DEF_COLORS,d.colors||{});
  ROLES.forEach(function(r){root.style.setProperty(r[2],c[r[0]]);});
  var t=d.texts||{};
  document.querySelectorAll('[data-ck]').forEach(function(el){if(t[el.dataset.ck])applyText(el,t[el.dataset.ck]);});
  var md=d.media||{};
  document.querySelectorAll('[data-cm]').forEach(function(el){var v=md[el.dataset.cm];if(!v)return;
    if(el.tagName==='VIDEO'){if(v.poster)el.poster=v.poster;if(v.src&&el.getAttribute('src')!==v.src){el.src=v.src;}}else{el.src=v.src;}});
}

/* ---------- opslag ---------- */
function api(path,opt){opt=opt||{};var h={apikey:CFG.key,'Content-Type':'application/json'};
  var tk=sessionStorage.getItem(TOK);h.Authorization='Bearer '+(tk||CFG.key);
  Object.assign(h,opt.headers||{});return fetch(CFG.url.replace(/\/$/,'')+path,Object.assign({},opt,{headers:h}));}
function loadRemote(){return api('/rest/v1/site?id=eq.1&select=data').then(function(r){return r.ok?r.json():[];}).then(function(a){return a[0]&&a[0].data;});}
function saveRemote(d){return api('/rest/v1/site',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({id:1,data:d})}).then(function(r){if(!r.ok)throw new Error('Opslaan mislukt ('+r.status+')');});}
function uploadRemote(file){var name=Date.now()+'-'+file.name.replace(/[^\w.-]/g,'_');
  return api('/storage/v1/object/media/'+name,{method:'POST',headers:{'Content-Type':file.type,'x-upsert':'true'},body:file}).then(function(r){if(!r.ok)throw new Error('Upload mislukt ('+r.status+')');return CFG.url.replace(/\/$/,'')+'/storage/v1/object/public/media/'+name;});}
function login(email,pw){return fetch(CFG.url.replace(/\/$/,'')+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:CFG.key,'Content-Type':'application/json'},body:JSON.stringify({email:email,password:pw})}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error_description||j.msg||'Inloggen mislukt');sessionStorage.setItem(TOK,j.access_token);});});}
function readLocal(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}

/* ---------- opstart: meteen toepassen uit cache, daarna verversen ---------- */
keyed();
var state=LIVE?readLocal(CACHE):readLocal(DEMO);
apply(state);
if(LIVE){loadRemote().then(function(d){if(d){state=d;localStorage.setItem(CACHE,JSON.stringify(d));apply(d);}}).catch(function(){});}
window.PrintsyCMS={apply:apply,themes:THEMES};

/* ---------- bewerkmodus ---------- */
var wantEdit=/[?&]bewerk\b/.test(location.search)||(LIVE&&sessionStorage.getItem(TOK));
if(!wantEdit)return;
window.addEventListener('DOMContentLoaded',function(){setTimeout(start,50);});
if(document.readyState!=='loading')setTimeout(start,50);
var started=false;

function start(){
  if(started)return;started=true;
  if(LIVE&&!sessionStorage.getItem(TOK)){showLogin();return;}
  editor();
}
function el(t,a,h){var e=document.createElement(t);if(a)for(var k in a){if(k==='class')e.className=a[k];else e.setAttribute(k,a[k]);}if(h!=null)e.innerHTML=h;return e;}
function css(){if(document.getElementById('cms-css'))return;var l=el('link',{rel:'stylesheet',href:'cms/cms.css',id:'cms-css'});document.head.appendChild(l);}

function showLogin(){css();
  var w=el('div',{id:'cms-login'},'<form><b>printsy. bewerken</b><label>E-mail<input type="email" name="e" required autocomplete="username"></label><label>Wachtwoord<input type="password" name="p" required autocomplete="current-password"></label><button>Inloggen</button><p class="err"></p></form>');
  document.body.appendChild(w);
  w.querySelector('form').onsubmit=function(ev){ev.preventDefault();var f=ev.target;f.querySelector('.err').textContent='';
    login(f.e.value,f.p.value).then(function(){w.remove();editor();}).catch(function(e){f.querySelector('.err').textContent=e.message;});};
}

function editor(){css();
  var draft=JSON.parse(JSON.stringify(state||{}));draft.texts=draft.texts||{};draft.media=draft.media||{};draft.colors=Object.assign({},DEF_COLORS,draft.colors||{});draft.theme=draft.theme||'kader';
  var dirty=false;
  document.documentElement.classList.add('cms-on');
  var bar=el('div',{id:'cms-bar'},
    '<span class="cms-logo">printsy. <i>bewerken</i></span>'+
    (LIVE?'':'<span class="cms-demo">Demo: alleen in deze browser opgeslagen</span>')+
    '<span class="cms-sp"></span>'+
    '<button data-a="edit" class="on">✎<span> Tekst en foto\'s</span></button>'+
    '<button data-a="panel">◐<span> Thema en kleuren</span></button>'+
    '<button data-a="hist">↺<span> Terugzetten</span></button>'+
    '<button data-a="save" class="cms-save" disabled>Opslaan</button>'+
    '<button data-a="exit" title="Bewerkmodus sluiten">✕</button>');
  document.body.appendChild(bar);
  var panel=el('div',{id:'cms-panel',hidden:''});document.body.appendChild(panel);
  var file=el('input',{type:'file',accept:'image/*,video/mp4',hidden:''});document.body.appendChild(file);

  function mark(){dirty=true;bar.querySelector('.cms-save').disabled=false;bar.querySelector('.cms-save').textContent='Opslaan •';}
  function setEditable(on){
    document.querySelectorAll('[data-ck]').forEach(function(e){if(on){e.setAttribute('contenteditable','true');e.spellcheck=true;}else e.removeAttribute('contenteditable');});
    document.documentElement.classList.toggle('cms-editing',on);
  }
  setEditable(true);

  // tekst bijhouden
  document.addEventListener('input',function(ev){var e=ev.target.closest&&ev.target.closest('[data-ck]');if(!e)return;
    var k=e.dataset.ck,v=draft.texts[k]||{},h=clean(e.innerHTML);
    if(e.hasAttribute('data-short')){if(mq.matches){v.s=e.textContent;e.setAttribute('data-short',v.s);}else{v.l=e.textContent;e.dataset.long=v.l;}}else v.h=h;
    draft.texts[k]=v;mark();},true);
  // links en knoppen niet volgen tijdens bewerken
  document.addEventListener('click',function(ev){
    if(!document.documentElement.classList.contains('cms-editing'))return;
    if(ev.target.closest('#cms-bar,#cms-panel'))return;
    var m=ev.target.closest('[data-cm]');
    if(m&&!ev.target.closest('[data-ck]')){ev.preventDefault();ev.stopPropagation();pick(m);return;}
    if(ev.target.closest('[data-ck]')&&ev.target.closest('a,button')){ev.preventDefault();}
  },true);
  document.addEventListener('keydown',function(ev){var e=ev.target.closest&&ev.target.closest('[data-ck]');if(e&&ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();e.blur();}});

  // foto/video vervangen
  var target=null;
  function pick(m){target=m;file.value='';file.click();}
  file.onchange=function(){var f=file.files[0];if(!f||!target)return;var m=target;
    var done=function(url){var k=m.dataset.cm;if(m.tagName==='VIDEO'){if(/^video/.test(f.type)){m.src=url;draft.media[k]=Object.assign({},draft.media[k],{src:url});}else{m.poster=url;draft.media[k]=Object.assign({},draft.media[k],{poster:url});}}else{m.src=url;draft.media[k]={src:url};}mark();};
    if(LIVE){toast('Uploaden…');uploadRemote(f).then(function(u){done(u);toast('Foto geüpload');}).catch(function(e){toast(e.message,1);});}
    else{if(f.size>1.5e6){toast('In demomodus max. 1,5 MB per foto. Met Supabase kan groter.',1);return;}
      var r=new FileReader();r.onload=function(){done(r.result);};r.readAsDataURL(f);}
  };

  // paneel: thema en kleuren
  function renderPanel(){
    panel.innerHTML='<h4>Thema</h4><div class="cms-themes">'+THEMES.map(function(t){return '<button data-t="'+t.id+'" class="'+(draft.theme===t.id?'on':'')+'"><b>'+t.name+'</b><small>'+t.hint+'</small></button>';}).join('')+'</div>'+
      '<h4>Kleuren</h4>'+ROLES.map(function(r){return '<div class="cms-role"><span>'+r[1]+'</span><div>'+PALETTE.map(function(p){return '<button title="'+p[0]+'" data-r="'+r[0]+'" data-c="'+p[1]+'" style="background:'+p[1]+'" class="'+(draft.colors[r[0]].toUpperCase()===p[1]?'on':'')+'"></button>';}).join('')+'</div></div>';}).join('')+
      '<button class="cms-reset">Kleuren van het thema herstellen</button>';
  }
  panel.addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;
    if(b.dataset.t){draft.theme=b.dataset.t;}
    else if(b.dataset.r){draft.colors[b.dataset.r]=b.dataset.c;}
    else if(b.classList.contains('cms-reset')){draft.colors=Object.assign({},DEF_COLORS);}
    else return;
    applyLook();renderPanel();mark();});
  function applyLook(){apply({theme:draft.theme,colors:draft.colors});}

  // terugzetten
  function history(){return (LIVE?(state&&state._history):readLocal(DEMO+'-h'))||[];}
  function renderHist(){var h=history();
    panel.innerHTML='<h4>Eerdere versies</h4>'+(h.length?h.map(function(v,i){return '<button class="cms-ver" data-i="'+i+'"><b>'+new Date(v.at).toLocaleString('nl-BE')+'</b><small>'+(v.note||'')+'</small></button>';}).join(''):'<p class="cms-muted">Nog geen eerdere versies.</p>')+
      '<button class="cms-orig">Alles terug naar de originele site</button>';}
  panel.addEventListener('click',function(ev){var b=ev.target.closest('.cms-ver,.cms-orig');if(!b)return;
    if(b.classList.contains('cms-orig')){if(!confirm('Alle aanpassingen wissen en de originele site terugzetten? Dit wordt pas definitief als je op Opslaan klikt.'))return;draft={texts:{},media:{},colors:Object.assign({},DEF_COLORS),theme:'kader'};}
    else{var v=history()[+b.dataset.i];if(!v||!confirm('Deze versie terugzetten? Dit wordt pas definitief als je op Opslaan klikt.'))return;draft=JSON.parse(JSON.stringify(v.data));}
    mark();toast('Versie teruggezet. Klik op Opslaan om ze live te zetten.');setTimeout(function(){location.reload();},0);sessionStorage.setItem('printsy-cms-pending',JSON.stringify(draft));});
  var pend=sessionStorage.getItem('printsy-cms-pending');
  if(pend){sessionStorage.removeItem('printsy-cms-pending');draft=JSON.parse(pend);apply(draft);mark();}

  var mode='edit';
  bar.addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;var a=b.dataset.a;
    if(a==='edit'||a==='panel'||a==='hist'){mode=a;bar.querySelectorAll('[data-a=edit],[data-a=panel],[data-a=hist]').forEach(function(x){x.classList.toggle('on',x===b);});
      setEditable(a==='edit');panel.hidden=a==='edit';if(a==='panel')renderPanel();if(a==='hist')renderHist();}
    if(a==='save')save();
    if(a==='exit'){if(dirty&&!confirm('Je hebt niet-opgeslagen wijzigingen. Toch sluiten?'))return;sessionStorage.removeItem(TOK);location.href=location.pathname;}
  });
  window.addEventListener('beforeunload',function(ev){if(dirty&&!sessionStorage.getItem('printsy-cms-pending')){ev.preventDefault();ev.returnValue='';}});

  function save(){
    var prev=state?JSON.parse(JSON.stringify(state)):null;var out=JSON.parse(JSON.stringify(draft));
    var h=history().slice(0,19);if(prev){delete prev._history;h.unshift({at:Date.now(),note:'versie vóór deze opslag',data:prev});}
    if(LIVE){out._history=h;var b=bar.querySelector('.cms-save');b.textContent='Opslaan…';
      saveRemote(out).then(function(){state=out;localStorage.setItem(CACHE,JSON.stringify(out));dirty=false;b.disabled=true;b.textContent='Opgeslagen ✓';toast('Live gezet');})
      .catch(function(e){b.textContent='Opslaan •';toast(e.message,1);});}
    else{try{localStorage.setItem(DEMO,JSON.stringify(out));localStorage.setItem(DEMO+'-h',JSON.stringify(h.slice(0,10)));}catch(e){toast('Te veel foto\'s voor demomodus. Gebruik kleinere foto\'s of Supabase.',1);return;}
      state=out;dirty=false;var s=bar.querySelector('.cms-save');s.disabled=true;s.textContent='Opgeslagen ✓';toast('Opgeslagen in deze browser');}
  }
  var tt;function toast(m,bad){var t=document.getElementById('cms-toast')||document.body.appendChild(el('div',{id:'cms-toast'}));t.textContent=m;t.className=bad?'bad show':'show';clearTimeout(tt);tt=setTimeout(function(){t.className='';},3200);}
  window.PrintsyCMS.draft=function(){return draft;};
}
})();
