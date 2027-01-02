/* printsy · eenvoudige verschijn- en verdwijnanimaties */
(()=>{
const d=document.documentElement;
if(matchMedia('(prefers-reduced-motion:reduce)').matches){d.classList.add('an-off');return}
d.classList.add('an-on');
const ready=f=>document.readyState!='loading'?f():document.addEventListener('DOMContentLoaded',f);
ready(()=>{
  const B=document.body;

  /* 2 · pijltjes in een eigen span zodat ze kunnen schuiven */
  document.querySelectorAll('a').forEach(a=>{const w=document.createTreeWalker(a,NodeFilter.SHOW_TEXT);let n;const ns=[];while(n=w.nextNode())if(n.nodeValue.includes('→'))ns.push(n);
    ns.forEach(t=>{const parts=t.nodeValue.split('→');const f=document.createDocumentFragment();parts.forEach((x,i)=>{f.appendChild(document.createTextNode(x));if(i<parts.length-1){const sp=document.createElement('span');sp.className='an-arr';sp.textContent='→';f.appendChild(sp)}});t.replaceWith(f)})});
  /* 10 · laadlijn */
  const bar=document.createElement('div');bar.id='an-bar';B.appendChild(bar);
  requestAnimationFrame(()=>{bar.classList.add('go');setTimeout(()=>bar.classList.add('out'),700)});
  addEventListener('pageshow',e=>{if(e.persisted){bar.className='';bar.offsetWidth;bar.classList.add('go');setTimeout(()=>bar.classList.add('out'),700)}});
  /* 9 · paginafade: in bij laden, uit bij klikken op interne link */
  requestAnimationFrame(()=>B.classList.add('an-ready'));
  addEventListener('pageshow',e=>{B.classList.remove('an-leave');if(e.persisted)B.classList.add('an-ready')});
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||a.target=='_blank')return;
    const h=a.getAttribute('href')||'';if(!h||h[0]=='#'||/^(mailto:|tel:|https?:|javascript:)/.test(h))return;
    e.preventDefault();B.classList.add('an-leave');bar.className='';bar.offsetWidth;bar.classList.add('leave');setTimeout(()=>location.href=a.href,260);
  });
  /* 8 · hero bij laden: slogan, subtitel, knoppen na elkaar */
  const hero=document.querySelector('#stage .sgrp, .hero .wrap');
  if(hero){[...hero.children].forEach((c,i)=>{c.classList.add('an-h');c.style.setProperty('--i',i)});
    const pills=document.querySelector('#stage .pills, .hero .ctas');if(pills){pills.classList.add('an-h');pills.style.setProperty('--i',hero.children.length)}}
  /* 1 · fade-up bij scrollen  ·  2 · stagger in lijsten */
  const secs=[...document.querySelectorAll('section, footer')].filter(s=>!s.closest('#stage')&&!s.classList.contains('hero')&&s.id!='stage');
  const ups=[];
  secs.forEach(s=>{const box=s.querySelector(':scope > .wrap')||s;[...box.children].forEach(c=>{if(c.matches('script,style')||c.offsetParent===null&&getComputedStyle(c).position!='fixed')return;ups.push(c)})});
  ups.forEach(c=>{c.classList.add('an-u');
    c.querySelectorAll('ul,ol,.ftags,.steps,.tl,.grid').forEach(l=>[...l.children].forEach((k,i)=>{k.classList.add('an-s');k.style.setProperty('--i',i)}))});
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});
  ups.forEach(c=>io.observe(c));
  /* 6 · soepele accordeon (City/Events) */
  const dets=[...document.querySelectorAll('details.fmi')];
  dets.forEach(dt=>{const s=dt.querySelector('summary');
    const body=document.createElement('div');body.className='fbody';while(s.nextSibling)body.appendChild(s.nextSibling);dt.appendChild(body);
    const inner=document.createElement('div');while(body.firstChild)inner.appendChild(body.firstChild);body.appendChild(inner);
    s.addEventListener('click',e=>{e.preventDefault();if(dt.dataset.busy)return;dt.open?close(dt):open(dt)});
  });
  function open(dt){dets.forEach(o=>{if(o!==dt&&o.open)close(o)});const b=dt.querySelector('.fbody');dt.dataset.busy=1;dt.open=true;
    const h=b.scrollHeight;b.style.height='0px';b.offsetHeight;b.style.height=h+'px';dt.classList.add('an-open');
    setTimeout(()=>{b.style.height='';delete dt.dataset.busy},420)}
  function close(dt){const b=dt.querySelector('.fbody');dt.dataset.busy=1;b.style.height=b.scrollHeight+'px';b.offsetHeight;dt.classList.remove('an-open');b.style.height='0px';
    setTimeout(()=>{dt.open=false;b.style.height='';delete dt.dataset.busy},380)}
  dets.forEach(dt=>{if(dt.open)dt.classList.add('an-open')});
});
})();
