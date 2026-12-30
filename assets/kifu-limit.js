/* Free-plan kifu cap guard: closes bypass routes (trash restore, photo import, AI game, any mkGame caller, login sync merge) */
(function(){
  'use strict';
  const MAX=15;

  function act(){
    try{return Array.isArray(G)?G.filter(o=>o&&!o.del).length:0}catch(e){return 0}
  }
  function loggedIn(){
    try{return typeof cuid!=='undefined'&&!!cuid}catch(e){return false}
  }
  function isPro(){
    try{
      const ov=localStorage.getItem('kl_plan_override');
      if(ov==='pro')return true;
      if(ov==='free')return false;
    }catch(e){}
    const pill=document.getElementById('kl-plan-pill');
    if(pill)return pill.classList.contains('pro');
    try{
      const c=JSON.parse(localStorage.getItem('kl_plan_cache_v1')||'{}');
      return !!(loggedIn()&&c&&c.uid===cuid&&c.plan==='pro'&&(!c.proUntil||c.proUntil>Date.now()));
    }catch(e){return false}
  }
  const blocked=()=>!isPro()&&act()>=MAX;

  function notify(){
    if(typeof toast==='function')toast('Freeプランの棋譜上限（'+MAX+'局）に達しています');
    const pill=document.getElementById('kl-plan-pill');
    if(pill)setTimeout(()=>{try{pill.click()}catch(e){}},0);
  }

  /* 1 & 2: trash restore and photo import button */
  document.addEventListener('click',e=>{
    const t=e.target;
    if(!t||!t.closest||!t.closest('#trshpane [data-res],#senri-photo-btn'))return;
    if(!blocked())return;
    e.stopImmediatePropagation();
    e.preventDefault();
    notify();
  },true);

  /* 3: every new kifu goes through mkGame (AI game from current board, position editor, duplicate, import, photo OK) */
  function wrapMk(){
    if(typeof window.mkGame!=='function'||window.mkGame._klLim)return;
    const orig=window.mkGame;
    const w=function(){
      if(blocked()){
        notify();
        throw new Error('棋譜の保存上限（'+MAX+'局）に達しています');
      }
      return orig.apply(this,arguments);
    };
    w._klLim=true;
    window.mkGame=w;
  }
  wrapMk();
  setTimeout(wrapMk,1500);

  /* 4: login / cloud sync merge */
  let watching=false;
  function watchPro(){
    if(watching)return;
    watching=true;
    let n=0,nudged=false;
    const iv=setInterval(()=>{
      n++;
      if(isPro()){
        clearInterval(iv);
        watching=false;
        try{if(typeof window.sync==='function')window.sync()}catch(e){}
        return;
      }
      if(n===3&&!nudged){
        nudged=true;
        const b=document.getElementById('pl-st-re');
        if(b&&loggedIn())b.click();
      }
      if(n>=15){clearInterval(iv);watching=false}
    },1000);
  }

  function enforce(pre){
    if(!pre||isPro())return;
    const preAct=[...pre.values()].filter(d=>!d).length;
    const allowed=Math.max(0,MAX-preAct);
    const added=G.filter(o=>o&&!o.del&&(!pre.has(o.id)||pre.get(o.id)));
    if(!added.length)return;
    added.sort((a,b)=>(b.t||0)-(a.t||0));
    const drop=added.slice(allowed);
    if(!drop.length)return;
    drop.forEach(o=>{
      if(!pre.has(o.id)){
        const i=G.indexOf(o);
        if(i>=0)G.splice(i,1);
      }else{
        o.del=pre.get(o.id);
        o.t=0;
      }
    });
    try{if(typeof save==='function')save()}catch(e){}
    try{if(typeof render==='function')render()}catch(e){}
    if(typeof toast==='function')toast('Freeプランの上限（'+MAX+'局）のため、クラウドの棋譜'+drop.length+'局は読み込んでいません（Proで全て利用できます）');
    watchPro();
  }

  function wrapSync(){
    if(typeof window.sync!=='function'||window.sync._klLim)return;
    const orig=window.sync;
    const w=async function(){
      let pre=null;
      try{pre=new Map(G.filter(Boolean).map(o=>[o.id,o.del||null]))}catch(e){}
      const r=await orig.apply(this,arguments);
      try{enforce(pre)}catch(e){}
      return r;
    };
    w._klLim=true;
    if(orig._klHooked)w._klHooked=true;
    window.sync=w;
  }
  wrapSync();
})();
