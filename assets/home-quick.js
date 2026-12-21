try{const s=document.createElement('script');s.src='assets/engine-ui.js';s.defer=true;document.head.appendChild(s)}catch(x){}
try{const s=document.createElement('script');s.src='assets/header-play.js';s.defer=true;document.head.appendChild(s)}catch(x){}
try{const s=document.createElement('script');s.src='assets/analysis-fix.js';s.defer=true;document.head.appendChild(s)}catch(x){}
try{['icon','shortcut icon','apple-touch-icon'].forEach(r=>document.querySelectorAll('link[rel="'+r+'"]').forEach(e=>e.remove()));[['icon','image/png'],['apple-touch-icon','']].forEach(a=>{const l=document.createElement('link');l.rel=a[0];if(a[1])l.type=a[1];l.href='assets/icon.png';document.head.appendChild(l)})}catch(x){}
try{const s=document.createElement('script');s.src='assets/position-editor.js';s.defer=true;document.head.appendChild(s)}catch(x){}
/* Home quick bar: continue card + quick actions above the kifu list */
(function(){
  'use strict';
  const APP_VER=4;
  const list=document.getElementById('list');
  if(!list||!list.parentNode)return;
  const LS='kl_last_open';
  const css=document.createElement('style');
  css.textContent='#hq{width:100%;max-width:980px;margin:0 auto;align-self:center;box-sizing:border-box;padding:2px 12px 8px;display:flex;flex-direction:column;gap:8px;flex:none}'
    +'#hq .hq-cont{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:20px;cursor:pointer;background:var(--lg-surface);backdrop-filter:var(--lg-blur);-webkit-backdrop-filter:var(--lg-blur);border:1px solid var(--lg-border);box-shadow:var(--lg-shadow-sm);transition:transform .2s var(--spring)}'
    +'#hq .hq-cont:active{transform:scale(.98)}'
    +'#hq .hq-lab{font-size:11px;font-weight:700;color:var(--ac)}'
    +'#hq .hq-ti{font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    +'#hq .hq-dt{font-size:11.5px;color:var(--sub);margin-top:1px}'
    +'#hq .hq-tx{flex:1;min-width:0}#hq .hq-go{font-size:20px;color:var(--ac);flex:none}'
    +'#hq .hq-row{display:flex;gap:6px;flex-wrap:wrap}#hq .hq-row .ab{margin:0;flex:1 1 0;min-width:72px;padding:8px 6px}'
    +'#hq .hq-ver{align-self:flex-end;font-size:11px;font-weight:700;color:var(--sub);opacity:.85;letter-spacing:.03em}';
  document.head.appendChild(css);

  const bar=document.createElement('div');
  bar.id='hq';
  bar.innerHTML='<div class="hq-cont" id="hq-c" style="display:none"><div class="hq-tx"><div class="hq-lab">前回の続き</div><div class="hq-ti" id="hq-t"></div><div class="hq-dt" id="hq-d"></div></div><div class="hq-go">›</div></div>'
    +'<div class="hq-row"><button type="button" class="ab sm" data-q="fa1">新規</button><button type="button" class="ab sm" data-q="fa2">貼り付け</button><button type="button" class="ab sm" data-q="fa3">ファイル</button><button type="button" class="ab sm" data-q="fa6">AIと対局</button></div>'
    +'<div class="hq-ver">Ver. '+APP_VER+'</div>';
  list.parentNode.insertBefore(bar,list);

  bar.querySelectorAll('[data-q]').forEach(b=>{
    b.onclick=()=>{
      const t=document.getElementById(b.dataset.q);
      if(t)t.click();
      else if(typeof toast==='function')toast('この機能は今使えません');
    };
  });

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
    window.openGame=function(o){
      try{if(o&&o.id)localStorage.setItem(LS,o.id)}catch(e){}
      return oOpen.apply(this,arguments);
    };
  }
  refresh();
  setInterval(refresh,1000);
})();
