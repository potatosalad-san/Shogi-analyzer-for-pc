/* Engine UI: unified engine settings dialog, no in-panel engine select, resizable analysis list, graph fit, visible resize bars */
(function(){
  'use strict';
  const say=m=>{if(typeof toast==='function')toast(m)};
  const css=document.createElement('style');
  css.textContent='details.an-fold{display:none!important}'
    +'#lp-anr{flex:none!important;height:var(--h-anr,360px);min-height:140px;display:flex;flex-direction:column}'
    +'#lp-anr>*{order:0}'
    +'#lp-anr #anr{order:1;flex:1 1 0!important;min-height:0!important;overflow-y:auto}'
    +'#lp-anr>.anr-rsz{order:2}'
    +'#game.am #lp-anr #anr{flex:1 1 0!important;min-height:0!important}'
    +'.anr-rsz{flex:none;height:18px;width:100%;cursor:row-resize;display:flex;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none}'
    +'.anr-rsz,.rsz-h{background:linear-gradient(var(--ln-dark),var(--ln-dark)) center/100% 1px no-repeat}'
    +'.rsz-v{background:linear-gradient(var(--ln-dark),var(--ln-dark)) center/1px 100% no-repeat}'
    +'.anr-rsz::after,.rsz-h::after,.rsz-v::after{content:"";border-radius:999px;background:var(--sub)!important;opacity:.85;transition:opacity .15s,width .15s,height .15s,background .15s}'
    +'.anr-rsz::after,.rsz-h::after{height:6px!important;width:84px}'
    +'.rsz-v::after{width:6px!important;height:84px}'
    +'.anr-rsz:hover::after,.anr-rsz.active::after,.rsz-h:hover::after,.rsz-h.active::after{background:var(--ac)!important;opacity:1;width:120px}'
    +'.rsz-v:hover::after,.rsz-v.active::after{background:var(--ac)!important;opacity:1;height:120px}'
    +'#lp-ang #ang{min-height:0}'
    +'.sh .eg-sec{font-size:12px;font-weight:700;color:var(--ac);padding:10px 22px 2px!important;cursor:default!important;background:transparent!important}'
    +'.sh .eg-wrap{padding:4px 20px 8px!important;cursor:default!important;background:transparent!important}'
    +'.sh .eg-wrap div{padding:0!important;margin:0 0 6px!important;background:transparent!important;cursor:default!important;font-size:13px}'
    +'.sh .eg-wrap div:hover{background:transparent!important}'
    +'.sh .eg-wrap select{margin:0!important;width:auto!important;max-width:100%}'
    +'.sh .eg-wrap input[type=text],.sh .eg-wrap input[type=number]{margin:0!important}'
    +'.sh .eg-wrap label{display:inline-flex;padding:0;margin:0 4px 4px 0}'
    +'.sh .eg-wrap .ab{margin:0 4px 4px 0}';
  document.head.appendChild(css);

  const findFold=()=>[...document.querySelectorAll('details.an-fold')].find(d=>{
    const s=d.querySelector('summary');
    return /エンジン|評価関数/.test((s||d).textContent.slice(0,60));
  });

  function openEng(){
    if(typeof aiDlg!=='function'){say('エンジン設定を開けませんでした');return}
    const fold=findFold();
    const before=document.querySelectorAll('.ov').length;
    aiDlg();
    const ovs=document.querySelectorAll('.ov');
    const ov=ovs[ovs.length-1];
    const sh=ov&&ov.querySelector('.sh');
    if(!sh||ovs.length<=before)return;
    const title=sh.firstElementChild;
    if(title)title.textContent='エンジン・探索の設定';
    if(!fold)return;
    const sum=fold.querySelector('summary');
    const wrap=document.createElement('div');
    wrap.className='eg-wrap';
    [...fold.childNodes].forEach(n=>{if(n!==sum)wrap.appendChild(n)});
    const s1=document.createElement('div');
    s1.className='eg-sec';
    s1.textContent='エンジン・評価関数の選択';
    const s2=document.createElement('div');
    s2.className='eg-sec';
    s2.textContent='思考・探索の設定';
    const anchor=title?title.nextSibling:sh.firstChild;
    sh.insertBefore(s1,anchor);
    sh.insertBefore(wrap,s1.nextSibling);
    sh.insertBefore(s2,wrap.nextSibling);
    const mo=new MutationObserver(()=>{
      if(!ov.isConnected){
        [...wrap.childNodes].forEach(n=>fold.appendChild(n));
        mo.disconnect();
      }
    });
    mo.observe(document.body,{childList:true});
  }

  document.addEventListener('click',e=>{
    const b=e.target&&e.target.closest?e.target.closest('#lp-eng'):null;
    if(!b)return;
    e.stopImmediatePropagation();
    e.preventDefault();
    openEng();
  },true);

  const KEY='kl_h_anr';
  const root=document.documentElement;
  const clamp=v=>Math.max(140,Math.min(1400,Math.round(v)));
  try{const v=+localStorage.getItem(KEY);if(v>=140)root.style.setProperty('--h-anr',clamp(v)+'px')}catch(x){}

  function addHandle(){
    const box=document.getElementById('lp-anr');
    if(!box||box.querySelector('.anr-rsz'))return;
    const h=document.createElement('div');
    h.className='anr-rsz';
    h.title='ドラッグで解析一覧の高さを変更（ダブルクリックで標準に戻す）';
    box.appendChild(h);
    h.addEventListener('dblclick',()=>{
      root.style.removeProperty('--h-anr');
      try{localStorage.removeItem(KEY)}catch(x){}
    });
    h.addEventListener('pointerdown',e=>{
      e.preventDefault();
      try{h.setPointerCapture(e.pointerId)}catch(x){}
      h.classList.add('active');
      const sy=e.clientY,sh=box.getBoundingClientRect().height;
      const move=ev=>{root.style.setProperty('--h-anr',clamp(sh+ev.clientY-sy)+'px')};
      const up=()=>{
        h.classList.remove('active');
        h.removeEventListener('pointermove',move);
        h.removeEventListener('pointerup',up);
        h.removeEventListener('pointercancel',up);
        try{localStorage.setItem(KEY,String(clamp(box.getBoundingClientRect().height)))}catch(x){}
      };
      h.addEventListener('pointermove',move);
      h.addEventListener('pointerup',up);
      h.addEventListener('pointercancel',up);
    });
  }
  addHandle();
  setInterval(addHandle,800);

  /* Evaluation graph: stretch to the full panel height after every redraw (axis labels keep their size, markers stay at top/bottom) */
  const PCQ=window.matchMedia('(min-width:820px) and (min-height:560px) and (orientation:landscape)');
  const PAIR=/(-?[\d.]+)[ ,]+(-?[\d.]+)/g;
  function fitGraph(){
    const e=document.getElementById('ang');
    if(!e||!PCQ.matches||!e.closest('#lp-ang'))return;
    const sv=e.querySelector('svg');
    if(!sv)return;
    const vb=(sv.getAttribute('viewBox')||'').trim().split(/\s+/).map(Number);
    if(vb.length<4||!(vb[2]>0)||!(vb[3]>0))return;
    const W=vb[2],H=vb[3],H2=Math.round(e.clientHeight);
    if(!(H2>=60)||Math.abs(H2-H)<2)return;
    const k=(H2/2-10)/(H/2-10);
    const Y=y=>H2/2+(y-H/2)*k;
    const sh=H2-H;
    const anchor=y=>y<H/2?y:y+sh;
    const f1=v=>(+v).toFixed(1);
    sv.querySelectorAll('line').forEach(l=>{
      const y1=+l.getAttribute('y1'),y2=+l.getAttribute('y2');
      if(isNaN(y1)||isNaN(y2))return;
      const vert=l.getAttribute('x1')===l.getAttribute('x2');
      if(l.id==='gcur'||(vert&&Math.abs(y1-2)<0.6&&Math.abs(y2-(H-2))<0.6)){
        l.setAttribute('y1','2');l.setAttribute('y2',String(H2-2));return;
      }
      if(l.hasAttribute('stroke')&&vert){
        l.setAttribute('y1',f1(anchor(y1)));l.setAttribute('y2',f1(Y(y2)));return;
      }
      l.setAttribute('y1',f1(Y(y1)));l.setAttribute('y2',f1(Y(y2)));
    });
    sv.querySelectorAll('circle').forEach(c=>{
      const cy=+c.getAttribute('cy');
      if(!isNaN(cy))c.setAttribute('cy',f1(Y(cy)));
    });
    sv.querySelectorAll('path').forEach(p=>{
      const d=p.getAttribute('d');
      if(!d)return;
      const isEval=String(p.getAttribute('stroke')||'').toLowerCase()==='#1e40ff';
      let fn=Y;
      if(!isEval){
        PAIR.lastIndex=0;
        const m=PAIR.exec(d);
        const y0=m?+m[2]:H/2;
        fn=y0<H/2?(y=>y):(y=>y+sh);
      }
      p.setAttribute('d',d.replace(PAIR,(m,a,b)=>a+' '+f1(fn(+b))));
    });
    sv.querySelectorAll('text').forEach(t=>{
      const y=+t.getAttribute('y');
      if(isNaN(y))return;
      if(t.getAttribute('x')==='2'){t.setAttribute('y',f1(Y(y-3)+3));return}
      if(Math.abs(y-12)<0.6)return;
      if(y>H-8){t.setAttribute('y',f1(y+sh));return}
      t.setAttribute('y',f1(Y(y+4)-4));
    });
    sv.setAttribute('viewBox','0 0 '+W+' '+H2);
    sv.setAttribute('preserveAspectRatio','none');
    sv.style.height='100%';
  }
  let fq=false;
  function queueFit(){
    if(fq)return;
    fq=true;
    requestAnimationFrame(()=>{fq=false;try{fitGraph()}catch(x){}});
  }
  let gq=false;
  function regraph(){
    if(gq)return;
    gq=true;
    requestAnimationFrame(()=>{
      gq=false;
      try{if(typeof rGraph==='function')rGraph()}catch(x){}
    });
  }
  function watchGraph(){
    const e=document.getElementById('ang');
    if(!e||e.dataset.ro)return;
    e.dataset.ro='1';
    new MutationObserver(()=>{try{fitGraph()}catch(x){}}).observe(e,{childList:true});
    if(typeof ResizeObserver!=='undefined')new ResizeObserver(regraph).observe(e);
    queueFit();
  }
  watchGraph();
  setInterval(watchGraph,1000);
  setInterval(queueFit,1500);
})();
