/* Shogi Analyzer PC Custom Layout & Resize Controller */
(function(){
  const KEY='kl_layout_v1';
  const MQ=window.matchMedia('(min-width:820px) and (min-height:560px) and (orientation:landscape)');
  const def=()=>({colBd:null,colMl:220,hBd:null,hAng:135,hCm:110,angDock:'rt',cmDock:'rt'});
  let cfg=def();
  try{cfg=Object.assign(def(),JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}};

  const $=s=>document.querySelector(s);
  const game=$('#game'),bw=$('#bw'),bd=$('#bd'),mid=$('#mid'),ml=$('#ml'),rt=$('#rt'),an=$('#an'),ang=$('#ang'),cm=$('#cm'),ctl=$('#ctl');
  if(!game||!bw||!mid||!ml||!rt||!an||!ang||!cm)return;

  // Create left-bottom dock (under board)
  const dockBw=document.createElement('div');
  dockBw.id='dock-bw';
  dockBw.className='dock-zone';
  dockBw.dataset.dock='bw';
  game.appendChild(dockBw);

  // Wrap #ang and #cm with draggable panel shells
  function mkPanel(id,title,el,key){
    const w=document.createElement('div');
    w.className='lp-wrap';
    w.id=id;
    const h=document.createElement('div');
    h.className='lp-head';
    h.draggable=true;
    h.innerHTML='<span class="lp-grip">⠿</span><span class="lp-ttl">'+title+'</span><button type="button" class="lp-mv" title="盤面の下 / 右パネルを切替">⇄</button>';
    el.parentNode.insertBefore(w,el);
    w.appendChild(h);
    w.appendChild(el);
    h.addEventListener('dragstart',e=>{
      e.dataTransfer.setData('text/plain',key);
      w.classList.add('dragging');
      document.body.classList.add('lp-dragging');
    });
    h.addEventListener('dragend',()=>{
      w.classList.remove('dragging');
      document.body.classList.remove('lp-dragging');
      document.querySelectorAll('.dock-over').forEach(x=>x.classList.remove('dock-over'));
    });
    h.querySelector('.lp-mv').onclick=()=>{
      cfg[key+'Dock']=cfg[key+'Dock']==='bw'?'rt':'bw';
      save();applyLayout();
    };
    return w;
  }
  const pAng=mkPanel('lp-ang','評価値グラフ',ang,'ang');
  const pCm=mkPanel('lp-cm','コメント',cm,'cm');

  // Drop zones: dockBw and rt
  function bindDrop(zone,name){
    zone.addEventListener('dragover',e=>{if(!MQ.matches)return;e.preventDefault();zone.classList.add('dock-over')});
    zone.addEventListener('dragleave',()=>zone.classList.remove('dock-over'));
    zone.addEventListener('drop',e=>{
      e.preventDefault();zone.classList.remove('dock-over');
      const k=e.dataTransfer.getData('text/plain');
      if(k==='ang'||k==='cm'){cfg[k+'Dock']=name;save();applyLayout()}
    });
  }
  bindDrop(dockBw,'bw');
  bindDrop(rt,'rt');

  // Resize handles
  function mkHandle(cls,title){
    const d=document.createElement('div');
    d.className='rsz '+cls;
    d.title=title+'（ダブルクリックで初期化）';
    return d;
  }
  const hCol1=mkHandle('rsz-v rsz-col1','盤面エリアの幅を調節');
  const hCol2=mkHandle('rsz-v rsz-col2','指し手リストの幅を調節');
  const hBd=mkHandle('rsz-h rsz-bd','盤面の高さを調節');
  const hAng=mkHandle('rsz-h rsz-ang','グラフの高さを調節');
  const hCm=mkHandle('rsz-h rsz-cm','コメント欄の高さを調節');

  game.appendChild(hCol1);
  mid.insertBefore(hCol2,rt);
  bw.appendChild(hBd);
  pAng.appendChild(hAng);
  pCm.appendChild(hCm);

  function syncBoard(){
    if(!bd)return;
    const w=bd.clientWidth;
    if(w){bw.style.setProperty('--cs',((w-14)/9)+'px');if(typeof drawArrows==='function')drawArrows()}
  }

  function applyLayout(){
    if(!MQ.matches){
      if(pAng.parentNode!==an)an.insertBefore(pAng,an.firstChild);
      if(pCm.parentNode!==rt)rt.insertBefore(pCm,an);
      dockBw.classList.remove('has-items');
      return;
    }
    // Dock placement
    if(cfg.angDock==='bw'){dockBw.appendChild(pAng)}else{an.insertBefore(pAng,an.firstChild)}
    if(cfg.cmDock==='bw'){dockBw.appendChild(pCm)}else{rt.insertBefore(pCm,an)}
    dockBw.classList.toggle('has-items',dockBw.children.length>0);

    // Apply CSS custom properties
    if(cfg.colBd)game.style.setProperty('--col-bd',cfg.colBd+'px');else game.style.removeProperty('--col-bd');
    if(cfg.colMl)game.style.setProperty('--col-ml',cfg.colMl+'px');else game.style.removeProperty('--col-ml');
    if(cfg.hBd)game.style.setProperty('--h-bd',cfg.hBd+'px');else game.style.removeProperty('--h-bd');
    if(cfg.hAng)game.style.setProperty('--h-ang',cfg.hAng+'px');else game.style.removeProperty('--h-ang');
    if(cfg.hCm)game.style.setProperty('--h-cm',cfg.hCm+'px');else game.style.removeProperty('--h-cm');
    requestAnimationFrame(syncBoard);
  }

  function bindDrag(handle,axis,getStart,onMove,onReset){
    handle.addEventListener('dblclick',()=>{onReset();save();applyLayout()});
    handle.addEventListener('pointerdown',e=>{
      if(!MQ.matches)return;
      e.preventDefault();
      handle.setPointerCapture(e.pointerId);
      handle.classList.add('active');
      const sPos=axis==='x'?e.clientX:e.clientY;
      const sVal=getStart();
      const move=ev=>{
        const d=(axis==='x'?ev.clientX:ev.clientY)-sPos;
        onMove(sVal+d);
        applyLayout();
      };
      const up=()=>{
        handle.classList.remove('active');
        handle.removeEventListener('pointermove',move);
        handle.removeEventListener('pointerup',up);
        handle.removeEventListener('pointercancel',up);
        save();
      };
      handle.addEventListener('pointermove',move);
      handle.addEventListener('pointerup',up);
      handle.addEventListener('pointercancel',up);
    });
  }

  bindDrag(hCol1,'x',()=>bw.getBoundingClientRect().width,v=>{cfg.colBd=Math.max(280,Math.min(window.innerWidth-420,Math.round(v)))},()=>{cfg.colBd=null});
  bindDrag(hCol2,'x',()=>ml.getBoundingClientRect().width,v=>{cfg.colMl=Math.max(140,Math.min(420,Math.round(v)))},()=>{cfg.colMl=220});
  bindDrag(hBd,'y',()=>bd.getBoundingClientRect().height,v=>{cfg.hBd=Math.max(220,Math.min(window.innerHeight-180,Math.round(v)))},()=>{cfg.hBd=null});
  bindDrag(hAng,'y',()=>pAng.getBoundingClientRect().height,v=>{cfg.hAng=Math.max(70,Math.min(420,Math.round(v)))},()=>{cfg.hAng=135});
  bindDrag(hCm,'y',()=>pCm.getBoundingClientRect().height,v=>{cfg.hCm=Math.max(60,Math.min(420,Math.round(v)))},()=>{cfg.hCm=110});

  // Reset button in #ctl
  if(ctl&&!$('#lprst')){
    const b=document.createElement('button');
    b.id='lprst';b.type='button';b.title='レイアウトを初期状態に戻す';
    b.style.cssText='font-size:12px;font-weight:700;flex:0 0 auto;padding:0 10px';
    b.textContent='配置戻す';
    b.onclick=()=>{cfg=def();save();applyLayout()};
    ctl.appendChild(b);
  }

  MQ.addEventListener('change',applyLayout);
  window.addEventListener('resize',()=>requestAnimationFrame(syncBoard));
  applyLayout();
})();
