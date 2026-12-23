/* Portrait game view: hide cloud & export buttons (merge export into 3-dot menu) + proportional board resize down to 0 */
(function(){
  'use strict';
  const gm=document.getElementById('game');
  const bw=document.getElementById('bw');
  const bd=document.getElementById('bd');
  const sp=document.getElementById('split');
  if(!gm||!bw||!bd||!sp)return;

  const isPortrait=()=>window.matchMedia('(orientation: portrait)').matches;

  const css=document.createElement('style');
  css.textContent=''
    +'@media(orientation:portrait){'
    +'  body.kl-game-on #cs,body.kl-game-on #expb{display:none!important}'
    +'  #game.kl-bhide #bw{height:0!important;min-height:0!important;padding:0!important;margin:0!important;border-width:0!important;opacity:0!important;overflow:hidden!important;pointer-events:none!important;box-shadow:none!important}'
    +'  #game.kl-bscale #bw{overflow:hidden!important;align-items:flex-start!important;justify-content:center!important}'
    +'  #game.kl-bhide #split{height:34px!important;cursor:pointer}'
    +'  #game.kl-bhide #split span{display:none!important}'
    +'  #game.kl-bhide #split::after{content:"盤面を表示 ⌄";display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;color:var(--ac);padding:4px 14px;border-radius:999px;background:var(--lg-surface);border:1px solid var(--lg-border);box-shadow:var(--lg-shadow-sm)}'
    +'}';
  document.head.appendChild(css);

  /* Proportional board resize down to completely hidden (0px) in portrait mode */
  const MIN_NATIVE=150;
  let curPx=null;
  let baseScaleW=MIN_NATIVE,baseScaleH=0;

  function resetScaleStyles(){
    gm.classList.remove('kl-bhide','kl-bscale');
    bw.style.height='';
    bw.style.padding='';
    [...bw.children].forEach(ch=>{
      ch.style.transform='';
      ch.style.transformOrigin='';
    });
  }

  function applyBoardSize(px){
    curPx=px;
    resetScaleStyles();
    if(px==null){
      gm.classList.remove('us');
      gm.style.removeProperty('--bsz');
      requestAnimationFrame(()=>{
        const w=bd.clientWidth;
        if(w)bw.style.setProperty('--cs',((w-14)/9)+'px');
        if(typeof drawArrows==='function')try{drawArrows()}catch(e){}
      });
      return;
    }
    if(px<=12){
      gm.classList.add('us','kl-bhide');
      gm.style.setProperty('--bsz','0px');
      return;
    }
    if(px>=MIN_NATIVE){
      gm.classList.add('us');
      gm.style.setProperty('--bsz',Math.round(px)+'px');
      const w=bd.clientWidth;
      if(w)bw.style.setProperty('--cs',((w-14)/9)+'px');
      if(typeof drawArrows==='function')try{drawArrows()}catch(e){}
      return;
    }
    /* Below MIN_NATIVE: keep board + hands at MIN_NATIVE layout and scale proportionally down to 0 */
    gm.classList.add('us','kl-bscale');
    gm.style.setProperty('--bsz',MIN_NATIVE+'px');
    const w=bd.clientWidth||MIN_NATIVE;
    bw.style.setProperty('--cs',((w-14)/9)+'px');
    if(!baseScaleH){
      bw.style.height='';
      baseScaleH=bw.scrollHeight||bw.offsetHeight||(MIN_NATIVE+20);
      baseScaleW=MIN_NATIVE;
    }
    const ratio=Math.max(0.05,px/baseScaleW);
    bw.style.height=Math.round(baseScaleH*ratio)+'px';
    bw.style.padding=Math.round(6*ratio)+'px 4px';
    [...bw.children].forEach(ch=>{
      ch.style.transformOrigin='top center';
      ch.style.transform='scale('+ratio.toFixed(4)+')';
    });
    if(typeof drawArrows==='function')try{drawArrows()}catch(e){}
  }

  /* Track whether #game is active; auto-restore board if it was completely hidden when leaving a kifu */
  const syncBodyClass=()=>{
    const active=gm.classList.contains('on');
    document.body.classList.toggle('kl-game-on',active);
    if(!active&&gm.classList.contains('kl-bhide')){
      baseScaleH=0;
      applyBoardSize(null);
    }
  };
  new MutationObserver(syncBodyClass).observe(gm,{attributes:true,attributeFilter:['class']});
  syncBodyClass();

  /* Merge "書き出し・コピー" into the 3-dot menu when viewing a kifu in portrait mode */
  function hookSheet(){
    if(typeof window.sheet!=='function'||window.sheet._klPortraitHooked)return;
    const oSheet=window.sheet;
    window.sheet=function(items){
      try{
        if(isPortrait()&&typeof view!=='undefined'&&view==='game'&&Array.isArray(items)
          &&typeof exportMenu==='function'
          &&items.some(i=>i&&i[0]==='名前を変更')
          &&!items.some(i=>i&&i[0]==='書き出し・コピー')){
          const idx=items.findIndex(i=>i&&i[0]==='名前を変更');
          const copy=items.slice();
          copy.splice(idx>=0?idx+1:copy.length,0,['書き出し・コピー',exportMenu]);
          items=copy;
        }
      }catch(e){}
      return oSheet.call(this,items);
    };
    window.sheet._klPortraitHooked=true;
  }
  hookSheet();
  setTimeout(hookSheet,600);

  let drag=null,lastTap=0;
  sp.addEventListener('pointerdown',e=>{
    if(!isPortrait()||!gm.classList.contains('on'))return;
    e.stopImmediatePropagation();
    e.preventDefault();
    const wasHidden=gm.classList.contains('kl-bhide');
    const now=Date.now();
    if(!wasHidden&&now-lastTap<320){
      lastTap=0;
      baseScaleH=0;
      applyBoardSize(null);
      return;
    }
    lastTap=now;
    const startW=curPx!=null?curPx:(bd.clientWidth||260);
    const maxW=Math.max(240,Math.min(window.innerWidth-60,Math.round(window.innerHeight*0.66)));
    drag={y:e.clientY,w:startW,max:maxW,id:e.pointerId,moved:false,wasHidden:wasHidden};
    sp.classList.add('on');
    try{sp.setPointerCapture(e.pointerId)}catch(x){}
  },true);

  sp.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if(Math.abs(e.clientY-drag.y)>8)drag.moved=true;
    const next=Math.max(0,Math.min(drag.max,drag.w+(e.clientY-drag.y)));
    applyBoardSize(next);
  },true);

  const endDrag=e=>{
    if(!drag||(e&&e.pointerId!==drag.id))return;
    if(e)e.stopImmediatePropagation();
    const d=drag;
    drag=null;
    sp.classList.remove('on');
    if(d.wasHidden&&!d.moved){
      baseScaleH=0;
      applyBoardSize(null);
      return;
    }
    if(curPx!=null&&curPx<=18)applyBoardSize(0);
  };
  sp.addEventListener('pointerup',endDrag,true);
  sp.addEventListener('pointercancel',endDrag,true);

  window.addEventListener('resize',()=>{
    if(!isPortrait()){
      baseScaleH=0;
      resetScaleStyles();
    }
  });
})();
