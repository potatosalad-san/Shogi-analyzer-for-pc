try{const s=document.createElement('script');s.src='assets/engine-ui.js';s.defer=true;document.head.appendChild(s)}catch(x){}
try{const s=document.createElement('script');s.src='assets/header-play.js';s.defer=true;document.head.appendChild(s)}catch(x){}
try{const s=document.createElement('script');s.src='assets/analysis-fix.js';s.defer=true;document.head.appendChild(s)}catch(x){}
try{const s=document.createElement('script');s.src='assets/ref-system.js';s.defer=true;document.head.appendChild(s)}catch(x){}
try{const s=document.createElement('script');s.src='assets/glass-select.js';s.defer=true;document.head.appendChild(s)}catch(x){}
try{const s=document.createElement('script');s.src='assets/portrait-game.js';s.defer=true;document.head.appendChild(s)}catch(x){}
try{['icon','shortcut icon','apple-touch-icon'].forEach(r=>document.querySelectorAll('link[rel="'+r+'"]').forEach(e=>e.remove()));[['icon','image/png'],['apple-touch-icon','']].forEach(a=>{const l=document.createElement('link');l.rel=a[0];if(a[1])l.type=a[1];l.href='assets/icon.png';document.head.appendChild(l)})}catch(x){}
try{const s=document.createElement('script');s.src='assets/position-editor.js';s.defer=true;document.head.appendChild(s)}catch(x){}
/* Home quick bar: continue card + search + filter + quick actions above the kifu list */
(function(){
  'use strict';
  const APP_VER=28;
  const list=document.getElementById('list');
  if(!list||!list.parentNode)return;
  const LS='kl_last_open';
  const PK='kl_pins';
  const FK='kl_home_filter';
  const PIN_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>';
  let curFilter='all';
  try{const saved=localStorage.getItem(FK);if(saved==='study'||saved==='practice')curFilter=saved}catch(e){}
  const css=document.createElement('style');
  css.textContent='#hq{width:100%;max-width:980px;margin:0 auto;align-self:center;box-sizing:border-box;padding:2px 12px 8px;display:flex;flex-direction:column;gap:8px;flex:none}'
    +'#hq .hq-cont{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:20px;cursor:pointer;background:var(--lg-surface);backdrop-filter:var(--lg-blur);-webkit-backdrop-filter:var(--lg-blur);border:1px solid var(--lg-border);box-shadow:var(--lg-shadow-sm);transition:opacity .15s}'
    +'#hq .hq-cont:active{opacity:.85}'
    +'#hq .hq-lab{font-size:11px;font-weight:700;color:var(--ac)}'
    +'#hq .hq-ti{font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    +'#hq .hq-dt{font-size:11.5px;color:var(--sub);margin-top:1px}'
    +'#hq .hq-tx{flex:1;min-width:0}#hq .hq-go{font-size:20px;color:var(--ac);flex:none}'
    +'#hq .hq-row{display:flex;gap:6px;flex-wrap:wrap}#hq .hq-row .ab{margin:0;flex:1 1 0;min-width:72px;padding:8px 6px}'
    +'#hq .hq-s{width:100%;box-sizing:border-box;padding:10px 16px;border-radius:999px;border:1px solid var(--lg-border);background:var(--lg-surface-strong);color:var(--fg);font-size:14px;outline:none;-webkit-appearance:none;appearance:none}'
    +'#hq .hq-s:focus{border-color:var(--ac)}'
    +'#hq .hq-flt{display:flex;gap:6px;padding:3px;border-radius:999px;background:var(--lg-surface-thin);border:1px solid var(--lg-border)}'
    +'#hq .hq-flt button{flex:1;border:0;border-radius:999px;padding:6px 8px;font-size:12px;font-weight:700;cursor:pointer;background:transparent;color:var(--sub);transition:background .15s,color .15s;white-space:nowrap}'
    +'#hq .hq-flt button.on{background:var(--ac);color:#fff}'
    +'#hq .hq-ver{align-self:flex-end;font-size:11px;font-weight:700;color:var(--sub);opacity:.85;letter-spacing:.03em}'
    +'#hq.kl-empty #hq-s,#hq.kl-empty #hq-flt{display:none!important}'
    +'#homeTabs{flex-wrap:nowrap!important;justify-content:center}'
    +'#nhint,#nst,#nlic{display:none!important}'
    +'#home:not([data-subtab]) #p-hint,#home:not([data-subtab]) #p-settings,#home:not([data-subtab]) #p-license{display:none!important}'
    +'#home[data-subtab] .hbar,#home[data-subtab] #fabwrap,#home[data-subtab] #fabbg{display:none!important}'
    +'#home[data-subtab] #p-list,#home[data-subtab] #p-practice,#home[data-subtab] #p-trash{display:none!important}'
    +'#home[data-subtab="hint"] #p-settings,#home[data-subtab="hint"] #p-license{display:none!important}'
    +'#home[data-subtab="settings"] #p-hint,#home[data-subtab="settings"] #p-license{display:none!important}'
    +'#home[data-subtab="license"] #p-hint,#home[data-subtab="license"] #p-settings{display:none!important}'
    +'#list.kl-hide,#list .it.kl-fhide{display:none!important}'
    +'#hq-res{display:grid;grid-template-columns:repeat(auto-fill,minmax(268px,1fr));gap:12px;padding:8px 12px 28px;max-width:980px;width:100%;margin:0 auto;box-sizing:border-box;align-content:start}'
    +'#hq-res .hq-none{grid-column:1/-1;text-align:center;color:var(--sub);padding:24px 0;font-size:14px}'
    +'#homeSlider{min-height:0!important;scroll-snap-type:x proximity!important}'
    +'.home-panel{min-height:0!important;overflow-y:auto!important;-webkit-overflow-scrolling:touch;overscroll-behavior-y:contain;touch-action:pan-x pan-y}'
    +'#list,#hq,#hq-res,#list .it,#hq-res .it{touch-action:pan-x pan-y}'
    +'#list .it,#hq-res .it{position:relative;-webkit-tap-highlight-color:transparent;transition:opacity .12s,background .12s}'
    +'#list .it:hover,#list .it:active,#hq-res .it:hover,#hq-res .it:active{transform:none!important}'
    +'#list .it.kl-press,#hq-res .it.kl-press{opacity:.88;background:var(--lg-surface-thin)}'
    +'#list .it>*,#hq-res .it>*{pointer-events:none}'
    +'#list .it>.ib,#hq-res .it>.ib{position:relative;width:44px;height:44px;flex:none;display:inline-flex;align-items:center;justify-content:center;pointer-events:auto!important;touch-action:manipulation;z-index:2}'
    +'#list .it>.ib.kl-ibp,#hq-res .it>.ib.kl-ibp{background:var(--lg-tint-soft)}'
    +'#list .it.kl-pin,#hq-res .it.kl-pin{border-color:var(--ac)!important;box-shadow:inset 4px 0 0 var(--ac),var(--lg-shadow-sm)}'
    +'.kl-pin-badge{display:inline-flex;align-items:center;gap:3px;font-size:10.5px;font-weight:800;line-height:1;padding:3px 8px 3px 6px;border-radius:999px;background:var(--ac);color:#fff;flex:none;margin-right:2px;pointer-events:none}'
    +'.kl-pin-badge svg{width:11px;height:11px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}'
    +'#fabbg{z-index:200!important}#fabwrap{z-index:201!important;pointer-events:none!important}'
    +'#fab,#fabwrap.open #fabmenu,#fabwrap.open .fabi{pointer-events:auto!important}';
  document.head.appendChild(css);

  /* Isolate hint/settings/license panels with dedicated back arrow & header title */
  const homeSec=document.getElementById('home');
  const homeSlider=document.getElementById('homeSlider');
  const bkBtn=document.getElementById('bk');
  const ttlEl=document.getElementById('ttl');
  const SUB_TITLES={hint:'ヒント',settings:'設定',license:'ライセンス'};
  let lastMainTab='list';

  function syncSubHeader(sub){
    if(typeof view!=='undefined'&&view!=='home')return;
    if(sub&&SUB_TITLES[sub]){
      if(bkBtn)bkBtn.style.display='';
      if(ttlEl)ttlEl.textContent=SUB_TITLES[sub];
    }else{
      if(bkBtn)bkBtn.style.display='none';
      if(ttlEl)ttlEl.textContent='棋譜ラボ';
    }
  }
  if(typeof window.setHomeTab==='function'&&!window.setHomeTab._klSubHooked){
    const oSetHomeTab=window.setHomeTab;
    window.setHomeTab=function(t,smooth){
      if(homeSec){
        if(SUB_TITLES[t]){
          homeSec.setAttribute('data-subtab',t);
          if(homeSlider)homeSlider.scrollLeft=0;
          syncSubHeader(t);
        }else{
          lastMainTab=t||'list';
          homeSec.removeAttribute('data-subtab');
          syncSubHeader(null);
        }
      }
      return oSetHomeTab.apply(this,arguments);
    };
    window.setHomeTab._klSubHooked=true;
  }
  if(bkBtn){
    bkBtn.addEventListener('click',e=>{
      if(typeof view!=='undefined'&&view==='home'&&homeSec&&homeSec.hasAttribute('data-subtab')){
        e.stopImmediatePropagation();
        e.preventDefault();
        if(typeof setHomeTab==='function')setHomeTab(lastMainTab||'list',false);
      }
    },true);
  }

  /* Home top-right three-dot menu: include Settings, Hint, License (moved from tab bar) */
  const mnBtn=document.getElementById('mn');
  if(mnBtn){
    const origMn=mnBtn.onclick;
    mnBtn.onclick=function(e){
      if(typeof view!=='undefined'&&view==='home'&&typeof sheet==='function'){
        const items=[
          ['設定',()=>{if(typeof setHomeTab==='function')setHomeTab('settings',false)}],
          ['ヒント',()=>{if(typeof setHomeTab==='function')setHomeTab('hint',false)}],
          ['ライセンス',()=>{if(typeof setHomeTab==='function')setHomeTab('license',false)}]
        ];
        if(typeof aiDlg==='function')items.push(['探索の設定（AI）',()=>aiDlg()]);
        sheet(items);
        return;
      }
      if(typeof origMn==='function')return origMn.apply(this,arguments);
    };
  }

  /* Logout confirmation + pre-logout cloud sync + reset local state; re-login restores on sync completion */
  function clearLocalUserData(){
    try{if(Array.isArray(G))G.length=0}catch(e){}
    try{g=null;cur=null;sel=null;HF=null}catch(e){}
    try{
      localStorage.removeItem('kifu');
      localStorage.removeItem('kfld');
      localStorage.removeItem(LS);
      localStorage.removeItem(PK);
    }catch(e){}
    try{if(typeof show==='function'&&typeof view!=='undefined'&&view!=='home')show('home')}catch(e){}
    try{if(typeof setHomeTab==='function')setHomeTab('list',false)}catch(e){}
    try{if(typeof render==='function')render()}catch(e){}
    try{refresh();applyPins();renderRes(true)}catch(e){}
  }
  function restoreFoldersFromGames(){
    try{
      if(!Array.isArray(G)||typeof addFolder!=='function')return;
      G.forEach(o=>{if(o&&!o.del&&o.fd)addFolder(o.fd)});
    }catch(e){}
  }
  function afterSyncRestore(){
    restoreFoldersFromGames();
    try{if(typeof render==='function')render()}catch(e){}
    try{refresh();applyPins();renderRes(true)}catch(e){}
  }
  function hookAuth(){
    if(typeof window.sync==='function'&&!window.sync._klHooked){
      const oSync=window.sync;
      window.sync=function(){
        const p=oSync.apply(this,arguments);
        return Promise.resolve(p).finally(()=>{afterSyncRestore()});
      };
      window.sync._klHooked=true;
    }
    if(typeof window.fbLogout==='function'&&!window.fbLogout._klHooked){
      const oLogout=window.fbLogout;
      const doLogout=async()=>{
        try{
          if(navigator.onLine&&typeof window.sync==='function'){
            if(typeof toast==='function')toast('同期してからログアウトしています…');
            await Promise.race([Promise.resolve(window.sync()),new Promise(r=>setTimeout(r,3000))]);
          }
        }catch(e){}
        const p=oLogout.apply(window,[]);
        Promise.resolve(p).finally(()=>{
          clearLocalUserData();
          if(typeof toast==='function')toast('ログアウトしました（初期状態にリセットされました）');
        });
        return p;
      };
      window.fbLogout=function(){
        if(typeof sheet==='function'){
          sheet([
            ['ログアウトしますか？（端末の棋譜は初期状態に戻ります）',()=>{}],
            ['同期してログアウト',()=>doLogout(),'dg'],
            ['キャンセル',()=>{}]
          ]);
          return;
        }
        return doLogout();
      };
      window.fbLogout._klHooked=true;
    }
  }
  hookAuth();
  const authTimer=setInterval(()=>{
    hookAuth();
    if(window.fbLogout&&window.fbLogout._klHooked&&window.sync&&window.sync._klHooked)clearInterval(authTimer);
  },500);

  const bar=document.createElement('div');
  bar.id='hq';
  bar.innerHTML='<div class="hq-cont" id="hq-c" style="display:none"><div class="hq-tx"><div class="hq-lab">前回の続き</div><div class="hq-ti" id="hq-t"></div><div class="hq-dt" id="hq-d"></div></div><div class="hq-go">›</div></div>'
    +'<input type="search" class="hq-s" id="hq-s" placeholder="棋譜の名前で検索" autocomplete="off" enterkeyhint="search">'
    +'<div class="hq-flt" id="hq-flt"><button type="button" data-f="all">すべて</button><button type="button" data-f="study">研究</button><button type="button" data-f="practice">実戦</button></div>'
    +'<div class="hq-row"><button type="button" class="ab sm" data-q="fa1">新規</button><button type="button" class="ab sm" data-q="fa2">貼り付け</button><button type="button" class="ab sm" data-q="fa3">ファイル</button><button type="button" class="ab sm" data-q="fa6">AIと対局</button></div>'
    +'<div class="hq-ver">Ver. '+APP_VER+'</div>';
  list.parentNode.insertBefore(bar,list);
  const res=document.createElement('div');
  res.id='hq-res';
  res.style.display='none';
  list.parentNode.insertBefore(res,list);
  const inp=document.getElementById('hq-s');
  const fltBtns=[...bar.querySelectorAll('#hq-flt button')];

  const matchFilter=o=>{
    if(!o)return true;
    if(curFilter==='practice')return o.kind==='practice';
    if(curFilter==='study')return o.kind!=='practice';
    return true;
  };
  function updateFilterUI(){
    let allC=0,stC=0,prC=0,totalActive=0;
    try{
      const allAct=G.filter(o=>!o.del);
      totalActive=allAct.length;
      const act=allAct.filter(o=>((o.fd||null)===(HF||null)));
      allC=act.length;
      prC=act.filter(o=>o.kind==='practice').length;
      stC=allC-prC;
    }catch(e){}
    bar.classList.toggle('kl-empty',totalActive===0);
    fltBtns.forEach(b=>{
      const f=b.dataset.f;
      b.classList.toggle('on',f===curFilter);
      if(f==='all')b.textContent='すべて '+allC;
      else if(f==='study')b.textContent='研究 '+stC;
      else if(f==='practice')b.textContent='実戦 '+prC;
    });
  }
  fltBtns.forEach(b=>{
    b.onclick=()=>{
      curFilter=b.dataset.f||'all';
      try{localStorage.setItem(FK,curFilter)}catch(e){}
      updateFilterUI();
      applyPins();
      renderRes(true);
    };
  });

  bar.querySelectorAll('[data-q]').forEach(b=>{
    b.onclick=()=>{
      const t=document.getElementById(b.dataset.q);
      if(t)t.click();
      else if(typeof toast==='function')toast('この機能は今使えません');
    };
  });

  /* Account-synced pins stored inside o.root.pin (synced automatically via cloudSave/push json) */
  const pinAt=o=>(o&&o.root&&o.root.pin)?Number(o.root.pin)||1:0;
  const isPin=o=>pinAt(o)>0;
  function migrateLocalPins(){
    try{
      const a=JSON.parse(localStorage.getItem(PK)||'[]');
      if(!Array.isArray(a)||!a.length||!Array.isArray(G)||!G.length)return;
      let changed=false;
      const now=Date.now();
      a.forEach((id,idx)=>{
        const o=G.find(x=>x&&!x.del&&x.id===id);
        if(o&&o.root&&!o.root.pin){
          o.root.pin=now-idx;
          if(typeof touch==='function')touch(o);
          else if(typeof saveGame==='function')saveGame(o);
          changed=true;
        }
      });
      if(changed)localStorage.removeItem(PK);
    }catch(e){}
  }
  function togglePin(o){
    if(!o||!o.root)return;
    const was=isPin(o);
    if(was)delete o.root.pin;
    else o.root.pin=Date.now();
    try{
      if(typeof touch==='function')touch(o);
      else if(typeof saveGame==='function')saveGame(o);
      else if(typeof persist==='function')persist();
    }catch(e){}
    applyPins();
    renderRes(true);
    if(typeof toast==='function')toast(was?'固定を解除しました':'棋譜を固定しました（アカウントに同期されます）');
  }

  function setPinBadge(card,pinned){
    const ex=card.querySelector('.kl-pin-badge');
    if(pinned){
      if(!ex){
        const b=document.createElement('span');
        b.className='kl-pin-badge';
        b.innerHTML=PIN_SVG+'<span>固定</span>';
        const ib=card.querySelector('.ib');
        if(ib)card.insertBefore(b,ib);
        else card.appendChild(b);
      }
    }else if(ex){
      ex.remove();
    }
  }

  function updateEmptyNotice(){
    [...list.children].forEach(el=>{
      if(!el.classList.contains('it')&&el.textContent&&el.textContent.indexOf('右下の「＋」から作成してください')>=0){
        el.textContent='棋譜がありません。上のボタン、または右下の「＋」から作成・取り込みできます。';
      }
    });
  }

  function applyPins(){
    migrateLocalPins();
    updateFilterUI();
    updateEmptyNotice();
    const cards=[...list.querySelectorAll('.it')];
    if(!cards.length)return;
    let exp=[];
    try{exp=G.filter(o=>!o.del&&((o.fd||null)===(HF||null))).sort((a,b)=>(b.t||0)-(a.t||0))}catch(e){}
    if(!cards.some(c=>c.dataset.kid)){
      const used=new Set();
      cards.forEach(c=>{
        const tb=c.querySelector('.t b');
        const t=tb?tb.textContent:'';
        const o=exp.find(x=>!used.has(x.id)&&((x.title||'')===t||(x.title||'(無題)')===t));
        if(o){used.add(o.id);c.dataset.kid=o.id}
      });
    }
    const byId=new Map(exp.map(o=>[o.id,o]));
    cards.forEach(c=>{
      const o=c.dataset.kid?byId.get(c.dataset.kid):null;
      c.classList.toggle('kl-fhide',!!o&&!matchFilter(o));
      const pinned=!!o&&isPin(o);
      c.classList.toggle('kl-pin',pinned);
      setPinBadge(c,pinned);
    });
    const pinnedCards=cards
      .filter(c=>{const o=c.dataset.kid?byId.get(c.dataset.kid):null;return !!o&&isPin(o)})
      .sort((a,b)=>pinAt(byId.get(b.dataset.kid))-pinAt(byId.get(a.dataset.kid)));
    if(!pinnedCards.length)return;
    const set=new Set(pinnedCards);
    const others=cards.filter(c=>!set.has(c));
    const want=pinnedCards.concat(others);
    let same=true;
    for(let i=0;i<cards.length;i++)if(cards[i]!==want[i]){same=false;break}
    if(same||!others.length)return;
    const first=others[0];
    pinnedCards.forEach(c=>{if(first.parentNode)first.parentNode.insertBefore(c,first)});
  }
  new MutationObserver(()=>{requestAnimationFrame(applyPins)}).observe(list,{childList:true});

  const norm=s=>String(s==null?'':s).normalize('NFKC').toLowerCase();
  let resSig='';
  function renderRes(force){
    const q=norm(inp.value.trim());
    if(!q){
      if(res.style.display!=='none'){res.style.display='none';res.innerHTML=''}
      list.classList.remove('kl-hide');
      resSig='';
      return;
    }
    let arr=[];
    try{arr=G.filter(o=>!o.del&&matchFilter(o)&&norm(o.title).indexOf(q)>=0)}catch(e){}
    arr.sort((a,b)=>{
      const pa=pinAt(a),pb=pinAt(b);
      if((pa>0)!==(pb>0))return pa>0?-1:1;
      if(pa>0&&pb>0)return pb-pa;
      return (b.t||0)-(a.t||0);
    });
    const sig=curFilter+'|'+q+'|'+arr.map(o=>o.id+':'+(o.title||'')+':'+(o.t||0)+':'+pinAt(o)).join(',');
    if(!force&&sig===resSig&&res.style.display!=='none')return;
    resSig=sig;
    list.classList.add('kl-hide');
    res.style.display='';
    res.innerHTML='';
    if(!arr.length){
      const n=document.createElement('div');
      n.className='hq-none';
      n.textContent='該当する棋譜がありません';
      res.appendChild(n);
      return;
    }
    arr.forEach(o=>{
      const d=document.createElement('div');
      const pinned=isPin(o);
      d.className='it'+(pinned?' kl-pin':'');
      const kc=o.kind==='practice'?' k-pr':o.kind==='joseki'?' k-jo':'';
      const ti=o.title||'(無題)';
      d.innerHTML='<span class="bk'+kc+'"></span><div class="t"><b></b><small></small></div><button type="button" class="ib" aria-label="メニュー">⋮</button>';
      d.querySelector('.bk').textContent=ti.charAt(0);
      d.querySelector('b').textContent=ti;
      let dt='';
      try{dt=typeof fmt==='function'?fmt(o.t):''}catch(e){}
      d.querySelector('small').textContent=dt;
      setPinBadge(d,pinned);
      d.onclick=()=>{try{openGame(o)}catch(e){}};
      d.querySelector('.ib').onclick=e=>{e.stopPropagation();try{g=o;gMenu(true)}catch(x){}};
      res.appendChild(d);
    });
  }
  inp.addEventListener('input',()=>renderRes(true));

  /* Pointer handling for cards (native click for 3-dot .ib) + vertical scroll fallback + full state reset on sheet close */
  let tdown=null,handledAt=0,syn=false,pressCard=null,tscroll=null,lastMenu=0;
  const inRect=(r,x,y,pad)=>x>=r.left-pad&&x<=r.right+pad&&y>=r.top-pad&&y<=r.bottom+pad;
  const isHome=()=>{try{return typeof view!=='undefined'&&view==='home'}catch(x){return false}};
  const isOverlayOpen=()=>!!(document.querySelector('.ov')||document.getElementById('rf-ov')||document.getElementById('gs-bg')||document.querySelector('#fabwrap.open,#fabbg.open'));
  const isTopControl=el=>!!(el&&el.closest&&el.closest('#fab,#fabwrap.open,#fabbg.open,.hbar,header,.ov,#rf-ov,#gs-menu,#gs-bg'));
  const cardAt=(x,y)=>{
    const topEl=document.elementFromPoint(x,y);
    if(isTopControl(topEl))return null;
    const root=res.style.display!=='none'?res:list;
    return [...root.querySelectorAll('.it')].find(c=>{const r=c.getBoundingClientRect();return r.width>0&&inRect(r,x,y,0)});
  };
  const zoneOf=(c,x,y)=>{
    const ib=c.querySelector('.ib');
    if(!ib)return 'card';
    const b=ib.getBoundingClientRect();
    return x>=b.left-14?'ib':'card';
  };
  const clearPress=()=>{
    if(pressCard)pressCard.classList.remove('kl-press');
    pressCard=null;
    document.querySelectorAll('.ib.kl-ibp').forEach(b=>b.classList.remove('kl-ibp'));
  };
  const resetMenuState=clearGame=>{
    tdown=null;
    tscroll=null;
    handledAt=0;
    lastMenu=0;
    clearPress();
    if(clearGame&&isHome()){try{g=null}catch(e){}}
  };

  /* Automatically reset tap/menu state whenever any .ov sheet is closed and removed */
  let hadOv=false;
  new MutationObserver(()=>{
    const hasOv=!!document.querySelector('.ov');
    if(hadOv&&!hasOv)resetMenuState(false);
    hadOv=hasOv;
  }).observe(document.body,{childList:true});

  function findScroller(startEl){
    let el=startEl;
    while(el&&el!==document.body&&el!==document.documentElement){
      if(el.scrollHeight>el.clientHeight+2){
        const oy=getComputedStyle(el).overflowY;
        if(oy==='auto'||oy==='scroll'||oy==='overlay')return el;
      }
      el=el.parentElement;
    }
    const p=document.getElementById('p-list');
    if(p&&p.scrollHeight>p.clientHeight+2)return p;
    if(list&&list.scrollHeight>list.clientHeight+2)return list;
    return document.scrollingElement||document.documentElement;
  }

  /* Non-passive touchmove fallback: yields if native vertical scroll moves, otherwise prevents horizontal snap hijack and scrolls directly */
  document.addEventListener('touchstart',e=>{
    tscroll=null;
    if(!e.touches||e.touches.length!==1)return;
    if(!isHome()||isOverlayOpen()||isTopControl(e.target))return;
    if(e.target&&e.target.closest&&e.target.closest('input,select,textarea'))return;
    const sc=findScroller(e.target);
    if(!sc||sc.scrollHeight<=sc.clientHeight+2)return;
    const t=e.touches[0];
    tscroll={sc:sc,sx:t.clientX,sy:t.clientY,y:t.clientY,lastST:sc.scrollTop,go:false,native:false};
  },{capture:true,passive:true});
  document.addEventListener('touchmove',e=>{
    if(!tscroll||!e.touches||e.touches.length!==1)return;
    const t=e.touches[0];
    if(!tscroll.go&&Math.abs(tscroll.sc.scrollTop-tscroll.lastST)>1){tscroll.native=true;return}
    if(tscroll.native)return;
    const dyAll=t.clientY-tscroll.sy,dxAll=t.clientX-tscroll.sx;
    if(!tscroll.go){
      if(Math.abs(dxAll)>14&&Math.abs(dxAll)>Math.abs(dyAll)){tscroll=null;return}
      if(Math.abs(dyAll)>6&&Math.abs(dyAll)>=Math.abs(dxAll)){
        tscroll.go=true;
        tscroll.y=t.clientY;
        tdown=null;
        clearPress();
      }else return;
    }
    const dy=t.clientY-tscroll.y;
    if(e.cancelable)e.preventDefault();
    tscroll.sc.scrollTop-=dy;
    tscroll.lastST=tscroll.sc.scrollTop;
    tscroll.y=t.clientY;
  },{capture:true,passive:false});
  document.addEventListener('touchend',()=>{tscroll=null},{capture:true,passive:true});
  document.addEventListener('touchcancel',()=>{tscroll=null},{capture:true,passive:true});

  document.addEventListener('pointerdown',e=>{
    clearPress();
    if(e.pointerType==='mouse'&&e.button!==0){tdown=null;return}
    if(!isHome()||isOverlayOpen()||isTopControl(e.target)){tdown=null;return}
    const c=cardAt(e.clientX,e.clientY);
    if(!c){tdown=null;return}
    const zone=zoneOf(c,e.clientX,e.clientY);
    if(zone==='ib'){
      const ib=c.querySelector('.ib');
      if(ib)ib.classList.add('kl-ibp');
      tdown=null;
      return;
    }
    tdown={x:e.clientX,y:e.clientY,t:Date.now(),card:c,zone:'card'};
    c.classList.add('kl-press');
    pressCard=c;
  },true);
  document.addEventListener('pointermove',e=>{
    if(tdown&&Math.hypot(e.clientX-tdown.x,e.clientY-tdown.y)>10){tdown=null;clearPress()}
  },true);
  document.addEventListener('pointercancel',()=>{tdown=null;clearPress()},true);
  document.addEventListener('pointerup',e=>{
    const d=tdown;tdown=null;
    clearPress();
    if(!d||!d.card||d.zone!=='card')return;
    if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>10||Date.now()-d.t>270)return;
    if(!isHome()||isOverlayOpen()||isTopControl(e.target))return;
    const c=cardAt(e.clientX,e.clientY);
    if(!c||c!==d.card)return;
    handledAt=Date.now();
    syn=true;
    try{c.click()}catch(x){}
    syn=false;
  },true);
  document.addEventListener('click',e=>{
    if(syn)return;
    if(isTopControl(e.target)||isOverlayOpen())return;
    const ibDirect=e.target&&e.target.closest?e.target.closest('#list .it>.ib,#hq-res .it>.ib'):null;
    if(ibDirect){
      clearPress();
      return;
    }
    if(Date.now()-handledAt<450){e.stopImmediatePropagation();e.preventDefault();return}
    const c=e.target&&e.target.closest?e.target.closest('#list .it,#hq-res .it'):null;
    if(!c)return;
    if((e.clientX||e.clientY)&&zoneOf(c,e.clientX,e.clientY)==='ib'){
      e.stopImmediatePropagation();
      e.preventDefault();
      const ib=c.querySelector('.ib');
      syn=true;
      try{if(ib)ib.click()}catch(x){}
      syn=false;
    }
  },true);

  /* Setting my side (sente/gote) from the menu must not turn the kifu into a "practice" one */
  let menuMeAt=0;
  try{
    if(typeof askMe==='function'&&typeof setMe==='function'){
      const oSetMe=setMe;
      const pickMe=(o,me,next,menu)=>{
        if(!menu)return oSetMe(o,me,next);
        o.me=me;
        saveGame(o);
        flip=me===1;
        render();
        if(typeof toast==='function')toast('手番を登録しました（'+(me?'後手':'先手')+'）');
        if(next)next();
      };
      window.askMe=function(next){
        const o=g;
        if(!o)return;
        const menu=Date.now()-menuMeAt<1500;
        sheet([['「'+o.title+'」: あなたの手番は？',()=>{}],['先手（▲）',()=>pickMe(o,0,next,menu)],['後手（△）',()=>pickMe(o,1,next,menu)]]);
      };
    }
  }catch(x){}

  if(typeof sheet==='function'){
    const oSheet=sheet;
    window.sheet=function(items){
      try{
        document.querySelectorAll('.ov').forEach(el=>el.remove());
        resetMenuState(false);
        if(Array.isArray(items)){
          items=items.map(i=>(i&&i[0]==='自分の手番を設定'&&typeof i[1]==='function')
            ?[i[0],function(){menuMeAt=Date.now();return i[1].apply(this,arguments)}].concat(i.slice(2)):i);
        }
        if(Array.isArray(items)&&typeof view!=='undefined'&&view==='home'
          &&items.some(i=>i&&i[0]==='ごみ箱へ移動')){
          items=items.filter(i=>!(i&&/^(設定|エンジン|AI設定)/.test(String(i[0]))));
          const o=(typeof g!=='undefined')?g:null;
          if(o&&o.id)items.unshift([isPin(o)?'固定を解除':'棋譜を固定',()=>togglePin(o)]);
        }
      }catch(x){}
      const ret=oSheet.call(this,items);
      try{
        const ovs=document.querySelectorAll('.ov');
        const ov=ovs[ovs.length-1];
        if(ov){
          const openedAt=Date.now();
          const origClose=ov.onclick;
          ov.onclick=function(e){
            if(Date.now()-openedAt<250)return;
            if(e.target===ov){
              ov.remove();
              resetMenuState(true);
              return;
            }
            if(typeof origClose==='function')return origClose.apply(this,arguments);
          };
        }
      }catch(x){}
      return ret;
    };
  }

  /* Prevent accidental double-open while allowing immediate reopen after closing */
  if(typeof gMenu==='function'){
    const oMenu=gMenu;
    window.gMenu=function(){
      const n=Date.now();
      if(document.querySelector('.ov')&&n-lastMenu<300)return;
      lastMenu=n;
      return oMenu.apply(this,arguments);
    };
  }

  function find(){
    try{
      const act=G.filter(o=>!o.del);
      if(!act.length)return null;
      let id=null;
      try{id=localStorage.getItem(LS)}catch(e){}
      const hit=id&&act.find(o=>o.id===id);
      return hit||act.slice().sort((a,b)=>(b.t||0)-(a.t||0))[0];
    }catch(e){return null}
  }
  let shown='';
  function refresh(){
    let inFolder=false;
    try{inFolder=!!HF}catch(e){}
    bar.style.display=inFolder?'none':'';
    if(inFolder)return;
    const o=find(),c=document.getElementById('hq-c');
    if(!o){c.style.display='none';shown='';return}
    const key=o.id+'|'+(o.t||0)+'|'+(o.title||'');
    c.style.display='';
    if(key===shown)return;
    shown=key;
    document.getElementById('hq-t').textContent=o.title||'(無題)';
    let d='';
    try{d=typeof fmt==='function'?fmt(o.t):''}catch(e){}
    document.getElementById('hq-d').textContent=d;
    c.onclick=()=>{try{openGame(o)}catch(e){}};
  }
  if(typeof openGame==='function'){
    const oOpen=openGame;
    let lastOpenId=null,lastOpenAt=0;
    window.openGame=function(o){
      const n=Date.now();
      if(o&&o.id&&o.id===lastOpenId&&n-lastOpenAt<600)return;
      lastOpenId=o&&o.id;lastOpenAt=n;
      try{if(o&&o.id)localStorage.setItem(LS,o.id)}catch(e){}
      return oOpen.apply(this,arguments);
    };
  }
  refresh();
  applyPins();
  setInterval(()=>{refresh();applyPins();renderRes(false)},1000);
})();
