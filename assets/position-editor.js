/* Position editor: build a custom start position and open it as a new kifu */
(function(){
  'use strict';
  if(typeof init!=='function'||typeof mkGame!=='function'||typeof openGame!=='function')return;
  const KIND=['歩','香','桂','銀','金','角','飛','玉'];
  const HP=KIND.slice(0,7);
  const POOL={'歩':18,'香':4,'桂':4,'銀':4,'金':4,'角':2,'飛':2,'玉':2};
  const PRO=p=>{try{return P[p]}catch(e){return undefined}};
  const BASE=p=>{try{return U[p]||p}catch(e){return p}};
  const disp=(p,s)=>p==='玉'?(s?'玉':'王'):p;
  const RANK='一二三四五六七八九';
  const tt=m=>{if(typeof toast==='function')toast(m)};

  function cp(st){
    const b=[];
    for(let y=0;y<10;y++){b.push([]);for(let x=0;x<10;x++){const c=st.b[y]&&st.b[y][x];b[y].push(c?{p:c.p,s:c.s?1:0}:null)}}
    return{b,h:[Object.assign({},st.h[0]),Object.assign({},st.h[1])],side:st.side?1:0};
  }
  function toSetup(E){
    const c=[];
    for(let y=1;y<=9;y++)for(let x=1;x<=9;x++){const k=E.b[y][x];if(k)c.push([y,x,k.p,k.s])}
    const h=[{},{}];
    for(const s of[0,1])HP.forEach(p=>{const n=E.h[s][p]||0;if(n>0)h[s][p]=n});
    return{c,h,side:E.side};
  }
  function fromSetup(su){
    const st=init();
    for(let y=1;y<=9;y++)for(let x=1;x<=9;x++)st.b[y][x]=null;
    su.c.forEach(a=>{st.b[a[0]][a[1]]={p:a[2],s:a[3]?1:0}});
    st.h=[Object.assign({},su.h[0]),Object.assign({},su.h[1])];
    st.side=su.side?1:0;
    st.last=null;
    return st;
  }

  function validate(E){
    const cnt={};
    const add=(p,n)=>{const b=BASE(p);cnt[b]=(cnt[b]||0)+n};
    const kings=[0,0];
    const pawns={};
    for(let y=1;y<=9;y++)for(let x=1;x<=9;x++){
      const c=E.b[y][x];if(!c)continue;
      add(c.p,1);
      if(c.p==='玉')kings[c.s]++;
      if(c.p==='歩'){const k=c.s+'-'+x;pawns[k]=(pawns[k]||0)+1;if(pawns[k]>1)return'二歩になっています（'+x+'筋）'}
      const last=c.s?9:1,last2=c.s?8:2;
      if((c.p==='歩'||c.p==='香')&&y===last)return'行き所のない駒があります（'+x+'筋'+RANK[y-1]+'段）';
      if(c.p==='桂'&&(y===last||y===last2))return'行き所のない駒があります（'+x+'筋'+RANK[y-1]+'段）';
    }
    for(const s of[0,1])HP.forEach(p=>add(p,E.h[s][p]||0));
    if(kings[1]!==1)return'後手の玉を1枚置いてください';
    if(kings[0]>1)return'先手の王は1枚までです';
    for(const k of KIND)if((cnt[k]||0)>POOL[k])return k+'が多すぎます（最大'+POOL[k]+'枚）';
    return null;
  }

  const css=document.createElement('style');
  css.textContent='#pe{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;background:var(--bg);color:var(--fg);padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
    +'#pe .pe-top{display:flex;align-items:center;gap:10px;padding:8px 12px;flex:none}#pe .pe-top b{flex:1;font-size:17px}'
    +'#pe .pe-pill{font-size:12px;font-weight:700;padding:5px 12px;border-radius:999px;background:var(--lg-tint-soft);border:1px solid var(--lg-border);color:var(--ac)}'
    +'#pe .pe-body{flex:1;min-height:0;overflow:auto;padding:4px 10px 12px;display:flex;flex-direction:column;align-items:center}'
    +'#pe .pe-wrap{--c:max(26px,min(calc((100vw - 56px)/9),calc((100dvh - 380px)/9),64px));width:calc(var(--c)*9 + 16px);display:flex;flex-direction:column;gap:8px}'
    +'#pe .pe-gw{display:grid;grid-template-columns:calc(var(--c)*9) 16px;grid-template-rows:16px calc(var(--c)*9);font-size:11px;color:var(--sub)}'
    +'#pe .pe-fl{display:grid;grid-template-columns:repeat(9,1fr)}#pe .pe-rl{display:grid;grid-template-rows:repeat(9,1fr)}'
    +'#pe .pe-fl div,#pe .pe-rl div{display:flex;align-items:center;justify-content:center}'
    +'#pe .pe-bd{display:grid;grid-template-columns:repeat(9,1fr);grid-template-rows:repeat(9,1fr);position:relative;border-radius:10px;overflow:hidden;background-color:#edd69e}'
    +'#pe .pe-c{aspect-ratio:1;border:1px solid rgba(68,42,12,.65);margin:0 -.5px -.5px 0;display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;container-type:inline-size;user-select:none;-webkit-user-select:none;background:transparent}'
    +'#pe .pe-c.sel{background:rgba(14,148,160,.32);outline:2px solid var(--ac);z-index:1}'
    +'#pe .pe-mini{--cs:26px;display:inline-flex}#pe .pe-mini .pc{width:calc(var(--cs)*.92);height:calc(var(--cs)*1.02);font-size:calc(var(--cs)*.4);flex:none}'
    +'#pe .pe-zone{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-height:46px;padding:6px 10px;border-radius:16px;background:var(--lg-surface-thin);border:1px solid var(--lg-border);cursor:pointer}'
    +'#pe .pe-zl{font-size:11.5px;font-weight:700;color:var(--sub);width:100%}#pe .pe-hint{font-size:12px;color:var(--sub)}'
    +'#pe .pe-bz{border-style:dashed}'
    +'#pe .pe-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 10px 2px 4px;border-radius:999px;border:1px solid var(--lg-border);background:var(--lg-surface-strong);color:var(--fg);font-size:13px;cursor:pointer}'
    +'#pe .pe-chip b{min-width:12px;text-align:center}#pe .pe-chip.on{border-color:var(--ac);box-shadow:0 0 0 2px var(--ac);background:var(--lg-tint-soft)}#pe .pe-chip.z{opacity:.35}'
    +'#pe .pe-tip{font-size:11.5px;color:var(--sub);line-height:1.6}'
    +'#pe .pe-bar{flex:none;display:flex;gap:6px;padding:8px 10px;border-top:1px solid var(--ln)}'
    +'#pe .pe-bt{flex:1 1 0;min-width:0;height:44px;border-radius:14px;border:1px solid var(--lg-border);background:var(--lg-surface-strong);color:var(--fg);font-size:13px;font-weight:700;cursor:pointer;padding:0 4px}'
    +'#pe .pe-bt.main{background:var(--lg-tint);color:#fff;border-color:transparent}#pe .pe-bt.mo{flex:none;width:48px}'
    +'#pe #pe-menu{position:absolute;right:10px;bottom:66px;display:flex;flex-direction:column;gap:4px;padding:8px;border-radius:16px;background:var(--lg-surface-strong);border:1px solid var(--lg-border);box-shadow:var(--lg-shadow)}'
    +'#pe #pe-menu:empty{display:none}#pe #pe-menu button{border:0;background:transparent;color:var(--fg);font-size:14px;padding:10px 18px;border-radius:10px;cursor:pointer;text-align:left}#pe #pe-menu button:hover{background:var(--sel)}';
  document.head.appendChild(css);

  let E=null,S=null,MENU=false;
  function close(){const e=document.getElementById('pe');if(e)e.remove();E=null;S=null;MENU=false}

  const hirate=()=>cp(init());
  function tsume(){
    const e=cp(init());
    for(let y=1;y<=9;y++)for(let x=1;x<=9;x++)e.b[y][x]=null;
    e.h=[{},{}];
    e.b[1][5]={p:'玉',s:1};
    e.side=0;
    return e;
  }
  function clearAll(){
    for(let y=1;y<=9;y++)for(let x=1;x<=9;x++)E.b[y][x]=null;
    E.h=[{},{}];
  }
  function used(){
    const u={};
    for(let y=1;y<=9;y++)for(let x=1;x<=9;x++){const c=E.b[y][x];if(c){const b=BASE(c.p);u[b]=(u[b]||0)+1}}
    for(const s of[0,1])HP.forEach(p=>{u[p]=(u[p]||0)+(E.h[s][p]||0)});
    return u;
  }
  const boxN=p=>Math.max(0,POOL[p]-(used()[p]||0));
  function capture(c,s){
    const kind=BASE(c.p);
    if(kind!=='玉')E.h[s][kind]=(E.h[s][kind]||0)+1;
  }

  function tile(p,s){
    try{return pcEl(p,s,s===1).outerHTML}catch(e){
      return'<span class="pc'+(s?' w':'')+'">'+disp(p,s)+'</span>';
    }
  }
  function handZone(s){
    const chips=HP.filter(p=>(E.h[s][p]||0)>0).map(p=>{
      const on=S&&S.t==='h'&&S.s===s&&S.p===p;
      return'<button type="button" class="pe-chip'+(on?' on':'')+'" data-hc="'+s+'|'+p+'"><span class="pe-mini">'+tile(p,0)+'</span><b>'+E.h[s][p]+'</b></button>';
    }).join('');
    return'<div class="pe-zone" data-hz="'+s+'"><span class="pe-zl">'+(s?'後手':'先手')+'の持ち駒</span>'+(chips||'<span class="pe-hint">なし（駒を選んでここをタップで追加）</span>')+'</div>';
  }
  function boxZone(){
    const chips=KIND.map(p=>{
      const n=boxN(p),on=S&&S.t==='x'&&S.p===p;
      return'<button type="button" class="pe-chip'+(on?' on':'')+(n?'':' z')+'" data-xc="'+p+'"><span class="pe-mini">'+tile(p,0)+'</span><b>'+n+'</b></button>';
    }).join('');
    return'<div class="pe-zone pe-bz" data-bz="1"><span class="pe-zl">駒箱（残りの駒・ここへ置くと盤から外れます）</span>'+chips+'</div>';
  }
  function render(){
    const box=document.getElementById('pe-body');if(!box)return;
    let fl='',rl='',cells='';
    for(let x=9;x>=1;x--)fl+='<div>'+x+'</div>';
    for(let y=1;y<=9;y++){
      rl+='<div>'+RANK[y-1]+'</div>';
      for(let x=9;x>=1;x--){
        const c=E.b[y][x];
        const on=S&&S.t==='b'&&S.y===y&&S.x===x;
        cells+='<div class="pe-c'+(on?' sel':'')+'" data-y="'+y+'" data-x="'+x+'">'+(c?tile(c.p,c.s):'')+'</div>';
      }
    }
    box.innerHTML='<div class="pe-wrap">'+handZone(1)
      +'<div class="pe-gw"><div class="pe-fl">'+fl+'</div><div></div><div class="pe-bd">'+cells+'</div><div class="pe-rl">'+rl+'</div></div>'
      +handZone(0)+boxZone()
      +'<div class="pe-tip">駒をタップで選択 → 別のマスで移動（相手の駒の上なら取って持ち駒に）。選択中に同じ駒をもう一度タップすると、成り・向きが1段階変わって選択解除（自分の通常→自分のなり→相手の通常→相手のなり）。持ち駒や駒箱の駒もタップで選び、盤上へ置けます。</div></div>';
    try{
      const ref=document.getElementById('bd'),mine=box.querySelector('.pe-bd');
      if(ref&&mine){
        const cs=getComputedStyle(ref);
        if(cs.backgroundImage&&cs.backgroundImage!=='none')mine.style.backgroundImage=cs.backgroundImage;
        if(cs.backgroundColor)mine.style.backgroundColor=cs.backgroundColor;
        mine.style.boxShadow=cs.boxShadow;
        mine.style.borderRadius=cs.borderRadius;
      }
    }catch(e){}
    const t=document.getElementById('pe-turn');
    if(t)t.textContent='手番：'+(E.side?'後手':'先手');
    const m=document.getElementById('pe-menu');
    if(m){
      m.innerHTML=MENU?'<button type="button" data-act="clr">全部消す</button><button type="button" data-act="cls">閉じる</button>':'';
    }
  }

  function cycle(){
    const c=E.b[S.y][S.x];
    const b=BASE(c.p),pr=PRO(b);
    const ring=[{p:b,s:c.s}];
    if(pr)ring.push({p:pr,s:c.s});
    ring.push({p:b,s:1-c.s});
    if(pr)ring.push({p:pr,s:1-c.s});
    const i0=ring.findIndex(r=>r.p===c.p&&r.s===c.s);
    const r=ring[(i0+1)%ring.length];
    E.b[S.y][S.x]={p:r.p,s:r.s};
    S=null;
    render();
  }
  function tapCell(y,x){
    MENU=false;
    const c=E.b[y][x];
    if(!S){
      if(c)S={t:'b',y,x};
      render();return;
    }
    if(S.t==='b'){
      if(S.y===y&&S.x===x){cycle();return}
      const a=E.b[S.y][S.x];
      if(c&&c.s!==a.s){
        capture(c,a.s);
        E.b[y][x]=a;
        E.b[S.y][S.x]=null;
      }else{
        E.b[y][x]=a;
        E.b[S.y][S.x]=c||null;
      }
      S=null;render();return;
    }
    const p=S.p,s=S.t==='h'?S.s:0;
    if(S.t==='h'){
      if(!(E.h[S.s][p]>0)){S=null;render();return}
      E.h[S.s][p]--;
    }else if(boxN(p)<=0&&!(c&&c.s===s&&BASE(c.p)===p)){
      tt(p+'は駒箱にありません');S=null;render();return;
    }
    if(c&&c.s!==s)capture(c,s);
    E.b[y][x]={p,s};
    S=null;render();
  }
  function tapHand(s,p){
    MENU=false;
    if(!S){
      if(p&&E.h[s][p]>0){S={t:'h',s,p};render()}
      return;
    }
    if(S.t==='h'&&S.s===s&&S.p===p){S=null;render();return}
    let kind;
    if(S.t==='b'){
      const c=E.b[S.y][S.x];kind=BASE(c.p);
      if(kind==='玉'){tt('玉は持ち駒にできません');return}
      E.b[S.y][S.x]=null;
    }else if(S.t==='h'){
      kind=S.p;
      if(S.s===s){S=null;render();return}
      E.h[S.s][kind]--;
    }else{
      kind=S.p;
      if(kind==='玉'){tt('玉は持ち駒にできません');return}
      if(boxN(kind)<=0){tt(kind+'は駒箱にありません');S=null;render();return}
    }
    E.h[s][kind]=(E.h[s][kind]||0)+1;
    S=null;render();
  }
  function tapBox(p){
    MENU=false;
    if(!S){
      if(p&&boxN(p)>0){S={t:'x',p};render()}
      return;
    }
    if(S.t==='x'){S=null;render();return}
    if(S.t==='b')E.b[S.y][S.x]=null;
    else E.h[S.s][S.p]--;
    S=null;render();
  }

  function finish(){
    const err=validate(E);
    if(err){tt(err);return}
    let k0=false;
    for(let y=1;y<=9;y++)for(let x=1;x<=9;x++){const c=E.b[y][x];if(c&&c.p==='玉'&&!c.s)k0=true}
    const su=toSetup(E);
    const o=mkGame('局面作成 '+(typeof fmt==='function'?fmt(Date.now()):''));
    o.root.setup=su;
    close();
    openGame(o);
    try{save()}catch(e){}
    tt(k0?'局面を作成しました':'先手の王がない局面（詰将棋用）として作成しました');
  }

  function openEd(st){
    close();
    E=cp(st||init());
    const el=document.createElement('div');el.id='pe';
    el.innerHTML='<div class="pe-top"><button type="button" class="ab" id="pe-x" style="margin:0">閉じる</button><b>局面を作成</b><span class="pe-pill" id="pe-turn"></span></div>'
      +'<div class="pe-body" id="pe-body"></div><div id="pe-menu"></div>'
      +'<div class="pe-bar"><button type="button" class="pe-bt main" id="pe-ok">反映</button><button type="button" class="pe-bt" id="pe-side">手番変更</button><button type="button" class="pe-bt" id="pe-hira">平手配置</button><button type="button" class="pe-bt" id="pe-tsume">詰め配置</button><button type="button" class="pe-bt mo" id="pe-more">≡</button></div>';
    document.body.appendChild(el);
    document.getElementById('pe-x').onclick=close;
    document.getElementById('pe-ok').onclick=finish;
    document.getElementById('pe-side').onclick=()=>{E.side=E.side?0:1;MENU=false;render()};
    document.getElementById('pe-hira').onclick=()=>{E=hirate();S=null;MENU=false;render()};
    document.getElementById('pe-tsume').onclick=()=>{E=tsume();S=null;MENU=false;render()};
    document.getElementById('pe-more').onclick=()=>{MENU=!MENU;render()};
    document.getElementById('pe-menu').onclick=e=>{
      const a=e.target.closest('[data-act]');if(!a)return;
      if(a.dataset.act==='clr'){clearAll();S=null;MENU=false;render()}
      else close();
    };
    document.getElementById('pe-body').onclick=e=>{
      const t=e.target;
      const hc=t.closest('[data-hc]');
      if(hc){const a=hc.dataset.hc.split('|');tapHand(+a[0],a[1]);return}
      const hz=t.closest('[data-hz]');
      if(hz){tapHand(+hz.dataset.hz,null);return}
      const xc=t.closest('[data-xc]');
      if(xc){tapBox(xc.dataset.xc);return}
      if(t.closest('[data-bz]')){tapBox(null);return}
      const c=t.closest('.pe-c');
      if(c)tapCell(+c.dataset.y,+c.dataset.x);
    };
    render();
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('pe'))close()});

  const oOpen=openGame;
  window.openGame=function(o){
    const r=oOpen.apply(this,arguments);
    try{
      if(o&&o.root&&o.root.setup){
        o.root.st=fromSetup(o.root.setup);
        cur=o.root;sel=null;open=null;
        if(typeof rGame==='function')rGame();
      }
    }catch(e){}
    return r;
  };

  if(typeof sheet==='function'){
    const oSheet=sheet;
    window.sheet=function(items){
      try{
        if(Array.isArray(items)&&typeof view!=='undefined'&&view==='game'
          &&items.some(i=>i&&/^設定（/.test(String(i[0])))
          &&!items.some(i=>i&&i[0]==='局面を作成')){
          items=items.slice();
          const ix=items.findIndex(i=>i&&/^(AIと対局|AI対局を終了)/.test(String(i[0])));
          const at=ix>=0?ix+1:items.findIndex(i=>i&&/^設定（/.test(String(i[0])))+1;
          items.splice(at,0,['局面を作成',()=>openEd(getSt(cur))]);
        }
      }catch(x){}
      return oSheet.call(this,items);
    };
  }

  const FABIC={
    fa6:['AIと対局','<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v2M15 2v2M9 20v2M15 20v2M2 9h2M2 15h2M20 9h2M20 15h2"/></svg>'],
    fa7:['局面を作成','<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="13" height="13" rx="1.5"/><path d="M3 7.3h13M3 11.7h13M7.3 3v13M11.7 3v13"/><path d="M13 20.5l.8-3.3 6.7-6.7 2.5 2.5-6.7 6.7z"/></svg>']
  };
  function fixFab(){
    let done=true;
    Object.keys(FABIC).forEach(id=>{
      const b=document.getElementById(id);
      if(!b){done=false;return}
      if(b.dataset.fx)return;
      b.innerHTML='<span>'+FABIC[id][1]+'</span>'+FABIC[id][0];
      b.dataset.fx='1';
    });
    return done;
  }
  const fa4=document.getElementById('fa4');
  if(fa4&&!document.getElementById('fa7')){
    const c=fa4.cloneNode(true);
    c.id='fa7';
    c.onclick=()=>{if(typeof fabClose==='function')fabClose();openEd(init())};
    fa4.parentNode.insertBefore(c,fa4.nextSibling);
  }
  fixFab();
  let tries=0;
  const iv=setInterval(()=>{tries++;if(fixFab()||tries>40)clearInterval(iv)},500);
})();
