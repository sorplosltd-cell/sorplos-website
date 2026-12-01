{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const yr=$('#yr');if(yr)yr.textContent=new Date().getFullYear();

/* menus */
const mis=$$('.mi');
const closeAll=()=>mis.forEach(m=>{m.classList.remove('open');const b=m.querySelector('button');if(b)b.setAttribute('aria-expanded','false')});
mis.forEach(m=>{const b=m.querySelector('button');if(!b)return;
 b.addEventListener('click',e=>{e.stopPropagation();const o=!m.classList.contains('open');closeAll();if(o){m.classList.add('open');b.setAttribute('aria-expanded','true')}});
 m.addEventListener('mouseenter',()=>{if(matchMedia('(hover:hover)').matches){closeAll();m.classList.add('open');b.setAttribute('aria-expanded','true')}});
 m.addEventListener('mouseleave',()=>{if(matchMedia('(hover:hover)').matches)closeAll()});
});
document.addEventListener('click',e=>{if(!e.target.closest('.mi'))closeAll()});
const drawer=$('#drawer'),burger=$('#burger');
const closeDrawer=()=>{if(!drawer)return;drawer.classList.remove('open');drawer.setAttribute('aria-hidden','true');if(burger)burger.setAttribute('aria-expanded','false')};
if(burger)burger.addEventListener('click',()=>{drawer.classList.add('open');drawer.setAttribute('aria-hidden','false');burger.setAttribute('aria-expanded','true')});
if(drawer)drawer.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeDrawer()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeAll();closeDrawer()}});

/* hero film */
const film=$('#film');
if(film){
 const scenes=$$('#film .scene'),segs=$$('#film .seg'),cap=$('#film .cap p'),pp=$('#pp');
 const html=scenes.map(s=>s.innerHTML);let i=0,t=null,playing=!reduce;const D=5200;
 const show=k=>{i=(k+scenes.length)%scenes.length;
  scenes.forEach((s,j)=>{const on=j===i;if(on&&!s.classList.contains('on'))s.innerHTML=html[j];s.classList.toggle('on',on)});
  segs.forEach((g,j)=>{g.classList.remove('on','done');if(j<i)g.classList.add('done');if(j===i){void g.offsetWidth;g.classList.add('on')}});
  cap.textContent=scenes[i].dataset.cap;cap.style.animation='none';void cap.offsetWidth;cap.style.animation='';clearTimeout(t);if(playing)t=setTimeout(()=>show(i+1),D)};
 film.style.setProperty('--d',D+'ms');
 segs.forEach((g,j)=>g.addEventListener('click',()=>show(j)));
 const setPlay=p=>{playing=p;film.classList.toggle('paused',!p);pp.setAttribute('aria-label',p?'Pause film':'Play film');pp.innerHTML=p?'<svg viewBox="0 0 16 16"><rect x="3" y="2" width="4" height="12"/><rect x="9" y="2" width="4" height="12"/></svg>':'<svg viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z"/></svg>';clearTimeout(t);if(p)t=setTimeout(()=>show(i+1),D)};
 pp.addEventListener('click',()=>setPlay(!playing));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(t);else if(playing)t=setTimeout(()=>show(i+1),D)});
 setPlay(playing);show(0);
}

/* count-up stats */
const counters=$$('[data-count]');
const runCount=el=>{const end=+el.dataset.count,suf=el.dataset.suf||'';if(reduce){el.textContent=end+suf;return}let s=null;const st=ts=>{s=s||ts;const p=Math.min(1,(ts-s)/1200);el.textContent=Math.round(end*(1-Math.pow(1-p,3)))+suf;if(p<1)requestAnimationFrame(st)};requestAnimationFrame(st)};

/* compare: animated re-sort */
const qbox=$('#quotes');
if(qbox){
 const Q=JSON.parse($('#quotedata').textContent);
 const fmt=n=>'₦'+n.toLocaleString('en-GB');
 const draw=list=>{qbox.innerHTML=list.map((q,i)=>`<div class="quote${i===0?' best':''}" style="opacity:0;transform:translateY(14px)"><b>${esc(q[0])}${i===0?'<span class="badge">LOWEST</span>':''}</b><span>${esc(q[1])}</span><div class="p">${fmt(q[2])}<small>per year</small></div></div>`).join('');
  [...qbox.children].forEach((el,i)=>setTimeout(()=>{el.style.opacity=1;el.style.transform='none'},reduce?0:120*i))};
 const sorted=[...Q].sort((a,b)=>a[2]-b[2]);
 draw(sorted);
 let shown=false;const io=new IntersectionObserver(es=>{if(es[0].isIntersecting&&!shown){shown=true;draw(sorted)}},{threshold:.2});io.observe(qbox);
 const again=$('#again');if(again)again.addEventListener('click',()=>{const sh=[...Q].sort(()=>Math.random()-.5);draw(sh);setTimeout(()=>draw(sorted),reduce?0:1100)});
}

/* claims tabs */
const ct=$('#ctabs');
if(ct){const C=JSON.parse($('#claimdata').textContent);
 ct.innerHTML=C.map((c,i)=>`<button class="ctab" role="tab" data-i="${i}" aria-selected="false"><small>${esc(c[0])}</small><b>${esc(c[1])}</b></button>`).join('');
 const sh=i=>{$$('.ctab').forEach(b=>b.setAttribute('aria-selected',+b.dataset.i===i));const c=C[i];$('#cpanel').innerHTML=`<div><h3>${esc(c[1])}</h3><p style="margin-top:10px">${esc(c[2])}</p></div><div><b>What to have ready</b><ol>${c[3].map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>`};
 ct.addEventListener('click',e=>{const b=e.target.closest('.ctab');if(b)sh(+b.dataset.i)});sh(0)}

/* contact form */
const form=$('#form');
if(form){const sel=$('#ftopic');const want=new URLSearchParams(location.search).get('topic');if(want)[...sel.options].forEach(o=>{if(o.value===want)sel.value=want});
 form.addEventListener('submit',e=>{e.preventDefault();const n=$('#fname').value.trim(),em=$('#femail').value.trim(),ph=$('#fphone').value.trim();
  if(!n||(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)&&!ph)){$('#ferr').textContent='Please add your name and an email address or phone number.';return}
  $('#ferr').textContent='';const body=`Name: ${n}\nEmail: ${em}\nPhone: ${ph}\nTopic: ${sel.value}\n\n${$('#fmsg').value.trim()}`;
  $('#pre').textContent=body;$('#mailto').href='mailto:support@sorplos.com?subject='+encodeURIComponent('Sorplos enquiry: '+sel.value)+'&body='+encodeURIComponent(body);
  $('#wa').href='https://wa.me/2349036476406?text='+encodeURIComponent(body);$('#sent').classList.add('show')});
 $('#copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#pre').textContent);$('#copy').textContent='Copied'}catch(_){$('#copy').textContent='Select the text to copy'}})}

/* reveal + counters on scroll */
if('IntersectionObserver' in window&&!reduce){
 const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');en.target.querySelectorAll('[data-count]').forEach(runCount);if(en.target.matches('[data-count]'))runCount(en.target);io.unobserve(en.target)}}),{rootMargin:'0px 0px -8% 0px'});
 $$('.rv').forEach(el=>{const r=el.getBoundingClientRect();if(r.top<innerHeight){el.classList.add('in');el.querySelectorAll('[data-count]').forEach(runCount)}else{el.classList.add('pre');io.observe(el)}});
 $$('.step').forEach(el=>io.observe(el));
}else{counters.forEach(runCount);$$('.step').forEach(el=>el.classList.add('in'))}
}
