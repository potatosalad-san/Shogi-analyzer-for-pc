/* Notices / survey links delivered from Firestore collection "notices" (public read via REST) */
(function(){
  'use strict';
  const LS_READ='nt_read_v1',LS_CACHE='nt_cache_v1',LS_LAST='nt_last_v1';
  const ua=navigator.userAgent||'';

  function fbCfg(){
    const ss=document.scripts;
    for(let i=0;i<ss.length;i++){
      const t=ss[i].textContent||'';
      if(t.indexOf('firebaseConfig')<0)continue;
      const p=t.match(/projectId\s*:\s*"([^"]+)"/),k=t.match(/apiKey\s*:\s*"([^"]+)"/);
      if(p&&!/^__/.test(p[1]))return{pid:p[1],key:k&&!/^__/.test(k[1])?k[1]:''};
    }
    return null;
  }
  const CFG=fbCfg();
  if(!CFG)return;

  function plat(){
    if(/Android/i.test(ua))return'android';
    if(/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))return'ios';
    if(/Electron/i.test(ua)||window.nativeEngine)return'desktop';
    return'web';
  }
  const jget=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
  const jset=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};

  function val(v){
    if(!v)return null;
    if('stringValue' in v)return v.stringValue;
    if('integerValue' in v)return +v.integerValue;
    if('doubleValue' in v)return v.doubleValue;
    if('booleanValue' in v)return v.booleanValue;
    if('timestampValue' in v)return v.timestampValue;
    if('arrayValue' in v)return(v.arrayValue.values||[]).map(val);
    return null;
  }
  async function fetchAll(){
    const url='https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(CFG.pid)+'/databases/(default)/documents/notices?pageSize=100'+(CFG.key?'&key='+encodeURIComponent(CFG.key):'');
    const r=await fetch(url);
    if(!r.ok)throw new Error('notices '+r.status);
    const j=await r.json();
    return(j.documents||[]).map(d=>{
      const f={};
      for(const k in(d.fields||{}))f[k]=val(d.fields[k]);
      f.id=d.name.split('/').pop();
      f._ct=d.createTime;
      return f;
    });
  }

  let ALL=jget(LS_CACHE,[]);
  const tms=v=>{const t=Date.parse(v);return isNaN(t)?null:t};
  function visible(n){
    if(n.active===false)return false;
    const now=Date.now(),s=tms(n.start),e=tms(n.end);
    if(s!==null&&s>now)return false;
    if(e!==null&&e<now)return false;
    if(Array.isArray(n.platforms)&&n.platforms.length&&n.platforms.indexOf('all')<0&&n.platforms.indexOf(plat())<0)return false;
    const li=!!window.fbUser;
    if(n.login==='in'&&!li)return false;
    if(n.login==='out'&&li)return false;
    return true;
  }
  function list(){
    return ALL.filter(visible).sort((a,b)=>{
      if(!!b.pinned!==!!a.pinned)return b.pinned?1:-1;
      return(tms(b.date||b._ct)||0)-(tms(a.date||a._ct)||0);
    });
  }
  const readSet=()=>new Set(jget(LS_READ,[]));
  function markRead(ids){
    const s=readSet();
    ids.forEach(i=>s.add(i));
    jset(LS_READ,Array.from(s).slice(-300));
    updateDot();
  }

  const css=document.createElement('style');
  css.textContent='#nt-bell{position:relative}#nt-bell i{position:absolute;top:5px;right:6px;width:9px;height:9px;border-radius:50%;background:#e53935;box-shadow:0 0 0 2px rgba(255,255,255,.7);display:none}#nt-bell.has i{display:block}'
    +'.nt-item{padding:10px 4px 12px;border-bottom:1px solid var(--ln)}.nt-item:last-child{border-bottom:0}'
    +'.nt-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.nt-t{font-weight:700;font-size:15px}'
    +'.nt-tag{font-size:10.5px;font-weight:700;padding:1px 8px;border-radius:999px;background:var(--lg-tint-soft);color:var(--ac)}'
    +'.nt-new{background:#e53935;color:#fff}.nt-d{font-size:11.5px;color:var(--sub);margin-top:2px}'
    +'.nt-b{white-space:pre-wrap;word-break:break-word;font-size:13.5px;line-height:1.7;margin:6px 0 0}';
  document.head.appendChild(css);

  const hd=document.querySelector('header');
  const bell=document.createElement('button');
  bell.type='button';bell.className='ib';bell.id='nt-bell';bell.title='お知らせ';
  bell.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg><i></i>';
  if(hd){
    const mn=document.getElementById('mn');
    if(mn&&mn.parentNode===hd)hd.insertBefore(bell,mn);else hd.appendChild(bell);
  }

  function updateDot(){
    const rs=readSet();
    bell.classList.toggle('has',list().some(n=>!rs.has(n.id)));
  }

  function open(){
    const items=list(),rs=readSet();
    const ov=document.createElement('div');ov.className='ov';
    const sh=document.createElement('div');sh.className='sh';
    sh.style.cssText='max-height:80vh;overflow:auto';
    const head=document.createElement('div');
    head.className='st';
    head.innerHTML='<span style="font-weight:700">お知らせ</span>';
    sh.appendChild(head);
    if(!items.length){
      const e=document.createElement('div');e.className='st';
      e.innerHTML='<span style="color:var(--sub);font-size:13px">現在お知らせはありません</span>';
      sh.appendChild(e);
    }
    items.forEach(n=>{
      const w=document.createElement('div');w.className='st';
      const it=document.createElement('span');it.className='nt-item';it.style.display='block';
      const h=document.createElement('span');h.className='nt-h';h.style.display='flex';
      if(!rs.has(n.id)){const x=document.createElement('span');x.className='nt-tag nt-new';x.textContent='NEW';h.appendChild(x)}
      const k=document.createElement('span');k.className='nt-tag';k.textContent=n.kind==='survey'?'アンケート':(n.pinned?'重要':'お知らせ');h.appendChild(k);
      const t=document.createElement('span');t.className='nt-t';t.textContent=n.title||'(無題)';h.appendChild(t);
      it.appendChild(h);
      const tt=tms(n.date||n._ct);
      if(tt){const d=document.createElement('span');d.className='nt-d';d.style.display='block';d.textContent=new Date(tt).toLocaleDateString('ja-JP');it.appendChild(d)}
      if(n.body){const b=document.createElement('span');b.className='nt-b';b.style.display='block';b.textContent=n.body;it.appendChild(b)}
      if(n.url&&/^https:\/\//i.test(n.url)){
        const a=document.createElement('button');a.type='button';a.className='ab';a.style.marginTop='8px';
        a.textContent=n.urlLabel||(n.kind==='survey'?'アンケートに答える':'詳しく見る');
        a.onclick=e=>{e.stopPropagation();markRead([n.id]);window.open(n.url,'_blank','noopener')};
        it.appendChild(a);
      }
      w.appendChild(it);sh.appendChild(w);
    });
    ov.appendChild(sh);
    ov.onclick=e=>{if(e.target===ov)ov.remove()};
    document.body.appendChild(ov);
    markRead(items.map(n=>n.id));
  }
  bell.onclick=open;

  let busy=false;
  async function refresh(){
    if(busy)return;
    busy=true;
    try{
      ALL=await fetchAll();
      jset(LS_CACHE,ALL);
      jset(LS_LAST,Date.now());
      updateDot();
      const rs=readSet();
      if(!sessionStorage.getItem('nt_popup')&&list().some(n=>n.popup&&!rs.has(n.id))){
        sessionStorage.setItem('nt_popup','1');
        open();
      }
    }catch(e){}
    busy=false;
  }
  updateDot();
  setTimeout(refresh,1500);
  setInterval(()=>{updateDot();if(Date.now()-jget(LS_LAST,0)>15*60*1000)refresh()},60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-jget(LS_LAST,0)>10*60*1000)refresh()});
})();
