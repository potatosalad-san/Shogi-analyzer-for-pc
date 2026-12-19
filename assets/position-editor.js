/* Position editor: build a custom start position and open it as a new kifu */
(function(){
  'use strict';
  if(typeof init!=='function'||typeof mkGame!=='function'||typeof openGame!=='function')return;
  const KIND=['歩','香','桂','銀','金','角','飛','玉'];
  const HP=KIND.slice(0,7);
  const MAX={'歩':18,'香':4,'桂':4,'銀':4,'金':4,'角':2,'飛':2,'玉':2};
  const PRO=p=>{try{return P[p]}catch(e){return undefined}};
  const BASE=p=>{try{return U[p]||p}catch(e){return p}};
  const PROMOTED=['歩','香','桂','銀','角','飛'].map(PRO).filter(Boolean);
  const disp=c=>c.p==='玉'?(c.s?'玉':'王'):c.p;
  const tt=m=>{if(typeof toast==='function')toast(m)};

  function cp(st){
    const b=[];
    for(let y=0;y<10;y++){b.push([]);for(let x=0;x<10;x++){const c=st.b[y]&&st.b[y][x];b[y].push(c?{p:c.p,s:c.s?1:0}:null)}}
    return{b,h:[Object.assign({},st.h[0]),Object.assign({},st.h[1])],side:st.side?1:0,tool:null};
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
      if((c.p==='歩'||c.p==='香')&&y===last)return'行き所のない駒があります（'+x+'筋'+y+'段）';
      if(c.p==='桂'&&(y===last||y===last2))return'行き所のない駒があります（'+x+'筋'+y+'段）';
    }
    for(const s of[0,1])HP.forEach(p=>add(p,E.h[s][p]||0));
    if(kings[0]!==1||kings[1]!==1)return'玉と王を、それぞれ1枚ずつ置いてください';
    for(const k of KIND)if((cnt[k]||0)>MAX[k])return k+'が多すぎます（最大'+MAX[k]+'枚）';
    return null;
  }

  const css=document.createElement('style');
  css.textContent='#pe{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;background:var(--bg);color:var(--fg);padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
    +'#pe .pe-top{display:flex;align-items:center;gap:8px;padding:10px 14px;flex:none;border-bottom:1px solid var(--ln)}#pe .pe-top b{flex:1;font-size:17px}'
    +'#pe .pe-body{flex:1;min-height:0;overflow:auto;padding:8px 12px 24px;display:flex;flex-direction:column;align-items:center;gap:8px}'
    +'#pe .pe-in{width:100%;max-width:520px;display:flex;flex-direction:column;gap:8px}'
    +'#pe .pe-bd{--c:min(10.4vw,5.2vh,48px);display:grid;grid-template-columns:repeat(9,var(--c));grid-auto-rows:var(--c);align-self:center;border:2px solid #6b4b1f;border-radius:6px;overflow:hidden;background:#edd69e}'
    +'#pe .pe-c{border:1px solid rgba(68,42,12,.6);margin:0 -.5px -.5px 0;display:flex;align-items:center;justify-content:center;font-size:calc(var(--c)*.5);font-family:var(--pf,serif);color:#1c1006;cursor:pointer;position:relative;user-select:none}'
    +'#pe .pe-c.g{transform:none}#pe .pe-c .pp{display:block;line-height:1}#pe .pe-c .pp.g{transform:rotate(180deg)}#pe .pe-c .pp.r{color:#c62828}#pe .pe-c .pp.m{font-size:.78em}'
    +'#pe .pe-hands{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#pe .pe-hl{font-size:12px;font-weight:700;color:var(--sub);width:100%}'
    +'#pe .pe-h{display:inline-flex;align-items:center;gap:2px;padding:2px 4px 2px 8px;border-radius:999px;background:var(--lg-surface-thin);border:1px solid var(--lg-border);font-size:14px;font-weight:700}'
    +'#pe .pe-h b{min-width:14px;text-align:center;font-size:13px}#pe .pe-h button{width:24px;height:24px;border-radius:50%;border:1px solid var(--lg-border);background:var(--lg-surface-strong);color:var(--fg);font-size:14px;line-height:1;cursor:pointer;padding:0}'
    +'#pe .pe-pal{display:flex;flex-wrap:wrap;gap:4px;align-items:center}#pe .pe-pal .lb{font-size:12px;font-weight:700;color:var(--sub);width:100%}'
    +'#pe .pe-t{min-width:38px;height:38px;border-radius:10px;border:1px solid var(--lg-border);background:var(--lg-surface-thin);color:var(--fg);font-size:17px;font-family:var(--pf,serif);cursor:pointer;padding:0 6px}'
    +'#pe .pe-t.g span{display:inline-block;transform:rotate(180deg)}#pe .pe-t.r{color:#c62828}#pe .pe-t.on{background:var(--lg-tint-soft);border-color:var(--ac);box-shadow:0 0 0 2px var(--ac)}#pe .pe-t.sm{font-size:13px;font-family:inherit;font-weight:700}'
    +'#pe .pe-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}#pe .pe-row .ab{margin:0}#pe select{font-size:14px;padding:6px 10px;border-radius:999px;border:1px solid var(--lg-border);background:var(--lg-surface-strong);color:var(--fg)}';
  document.head.appendChild(css);

  let E=null;
  function close(){const e=document.getElementById('pe');if(e)e.remove();E=null}

  function hirate(){
    const st=init();
    return cp(st);
  }
  function clearAll(){
    for(let y=1;y<=9;y++)for(let x=1;x<=9;x++)E.b[y][x]=null;
    E.h=[{},{}];
  }

  function cellHtml(y,x){
    const c=E.b[y][x];
    if(!c)return'';
    const pr=BASE(c.p)!==c.p;
    const d=disp(c);
    return'<span class="pp'+(c.s?' g':'')+(pr?' r':'')+(d.length>1?' m':'')+'">'+d+'</span>';
  }
  function toolBtn(p,s){
    const on=E.tool&&E.tool!=='erase'&&E.tool!=='flip'&&E.tool.p===p&&E.tool.s===s;
    const pr=BASE(p)!==p;
    const d=p==='玉'?(s?'玉':'王'):p;
    return'<button type="button" class="pe-t'+(s?' g':'')+(pr?' r':'')+(on?' on':'')+'" data-tp="'+p+'" data-ts="'+s+'"><span>'+d+'</span></button>';
  }
  function handHtml(s){
    return HP.map(p=>'<span class="pe-h">'+p+'<b>'+(E.h[s][p]||0)+'</b><button type="button" data-hm="'+s+'|'+p+'">−</button><button type="button" data-hp="'+s+'|'+p+'">＋</button></span>').join('');
  }
  function render(){
    const box=document.getElementById('pe-body');if(!box)return;
    let cells='';
    for(let y=1;y<=9;y++)for(let x=9;x>=1;x--)cells+='<div class="pe-c" data-y="'+y+'" data-x="'+x+'">'+cellHtml(y,x)+'</div>';
    const pal=s=>KIND.concat(PROMOTED).map(p=>toolBtn(p,s)).join('');
    box.innerHTML='<div class="pe-in">'
      +'<div class="pe-hands"><div class="pe-hl">後手の持ち駒</div>'+handHtml(1)+'</div>'
      +'<div class="pe-bd">'+cells+'</div>'
      +'<div class="pe-hands"><div class="pe-hl">先手の持ち駒</div>'+handHtml(0)+'</div>'
      +'<div class="pe-pal"><div class="lb">置く駒（先手）</div>'+pal(0)+'</div>'
      +'<div class="pe-pal"><div class="lb">置く駒（後手）</div>'+pal(1)+'</div>'
      +'<div class="pe-pal"><div class="lb">その他の道具</div>'
      +'<button type="button" class="pe-t sm'+(E.tool==='erase'?' on':'')+'" data-tool="erase">消す</button>'
      +'<button type="button" class="pe-t sm'+(E.tool==='flip'?' on':'')+'" data-tool="flip">成/不成</button></div>'
      +'<div class="pe-row"><span style="font-size:13px;font-weight:700">手番</span><select id="pe-side"><option value="0"'+(E.side?'':' selected')+'>先手番</option><option value="1"'+(E.side?' selected':'')+'>後手番</option></select>'
      +'<button type="button" class="ab sm" id="pe-hira">平手に戻す</button><button type="button" class="ab sm" id="pe-clr">全部消す</button></div>'
      +'<div class="pe-row"><button type="button" class="ab btn-start" id="pe-go" style="flex:1">この局面で開始</button></div>'
      +'</div>';
    box.querySelectorAll('.pe-c').forEach(el=>el.onclick=()=>cellTap(+el.dataset.y,+el.dataset.x));
    box.querySelectorAll('[data-tp]').forEach(b=>b.onclick=()=>{E.tool={p:b.dataset.tp,s:+b.dataset.ts};render()});
    box.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{E.tool=b.dataset.tool;render()});
    box.querySelectorAll('[data-hp]').forEach(b=>b.onclick=()=>{const a=b.dataset.hp.split('|');E.h[+a[0]][a[1]]=(E.h[+a[0]][a[1]]||0)+1;render()});
    box.querySelectorAll('[data-hm]').forEach(b=>b.onclick=()=>{const a=b.dataset.hm.split('|');E.h[+a[0]][a[1]]=Math.max(0,(E.h[+a[0]][a[1]]||0)-1);render()});
    document.getElementById('pe-side').onchange=e=>{E.side=+e.target.value};
    document.getElementById('pe-hira').onclick=()=>{const t=E.tool;E=hirate();E.tool=t;render()};
    document.getElementById('pe-clr').onclick=()=>{clearAll();render()};
    document.getElementById('pe-go').onclick=finish;
  }
  function cellTap(y,x){
    const t=E.tool;
    if(!t){tt('先に下のパレットで駒を選んでください');return}
    const c=E.b[y][x];
    if(t==='erase'){E.b[y][x]=null}
    else if(t==='flip'){
      if(c){
        const b=BASE(c.p);
        if(b!==c.p)c.p=b;
        else{const pp=PRO(c.p);if(pp)c.p=pp}
      }
    }else{
      if(c&&c.p===t.p&&c.s===t.s)E.b[y][x]=null;
      else E.b[y][x]={p:t.p,s:t.s};
    }
    render();
  }

  function finish(){
    const err=validate(E);
    if(err){tt(err);return}
    const su=toSetup(E);
    const o=mkGame('局面作成 '+(typeof fmt==='function'?fmt(Date.now()):''));
    o.root.setup=su;
    close();
    openGame(o);
    try{save()}catch(e){}
    tt('局面を作成しました');
  }

  function openEd(st){
    close();
    E=cp(st||init());
    const el=document.createElement('div');el.id='pe';
    el.innerHTML='<div class="pe-top"><b>局面を作成</b><button type="button" class="ab" id="pe-x" style="margin:0">閉じる</button></div><div class="pe-body" id="pe-body"></div>';
    document.body.appendChild(el);
    document.getElementById('pe-x').onclick=close;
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

  const fa4=document.getElementById('fa4');
  if(fa4&&!document.getElementById('fa7')){
    const c=fa4.cloneNode(true);
    c.id='fa7';
    const sp=c.querySelectorAll('span');
    if(sp.length){sp[sp.length-1].textContent='局面を作成';if(sp.length>1)sp[0].textContent='☖'}else c.textContent='局面を作成';
    c.onclick=()=>{if(typeof fabClose==='function')fabClose();openEd(init())};
    fa4.parentNode.insertBefore(c,fa4.nextSibling);
  }
})();
