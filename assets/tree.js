/* Branch tree: slim columns + summary view (shows only the head of each variation) */
(function(){
  if(typeof rTree!=='function')return;
  if(!document.getElementById('senri-tree-perf')){
    const st=document.createElement('style');
    st.id='senri-tree-perf';
    st.textContent=''
      +'#tr .tn{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;contain:layout style paint;transition:none!important;background:rgba(250,253,254,.96);box-shadow:0 2px 6px rgba(14,38,48,.10)}'
      +'#tr .tn.v{background:rgba(225,239,254,.96)}'
      +'#tr .tn.cu{background:rgba(214,240,243,.98)}'
      +'@media(prefers-color-scheme:dark){'
      +':root:not([data-theme="light"]) #tr .tn{background:rgba(30,44,54,.96);box-shadow:0 2px 8px rgba(0,0,0,.34)}'
      +':root:not([data-theme="light"]) #tr .tn.v{background:rgba(32,58,86,.96)}'
      +':root:not([data-theme="light"]) #tr .tn.cu{background:rgba(24,68,76,.98)}'
      +'}'
      +':root[data-theme="dark"] #tr .tn{background:rgba(30,44,54,.96);box-shadow:0 2px 8px rgba(0,0,0,.34)}'
      +':root[data-theme="dark"] #tr .tn.v{background:rgba(32,58,86,.96)}'
      +':root[data-theme="dark"] #tr .tn.cu{background:rgba(24,68,76,.98)}';
    document.head.appendChild(st);
  }
  const HEAD=3,CKEY='kl_tcompact';
  let compact=true;
  try{compact=localStorage.getItem(CKEY)!=='0'}catch(e){}
  const FO=new WeakSet(),BO=new WeakSet();
  const sym=()=>{try{return JSON.parse(localStorage.getItem('kl_disp')||'{}').evmark==='sym'}catch(e){return false}};

  function newTree(ks){
    const TAL=TA;TA=null;
    const t=$('#tr'),sl=t.scrollLeft,sy=t.scrollTop;
    t.innerHTML='';
    if(!g.root.ch.length){t.textContent='指し手がありません';return}
    const keep=tfKeep(),vk=n=>COLS.has(n)?[]:n.ch.filter(c=>!keep||keep.has(c));
    tfInfo(keep);
    if(keep&&!keep.size){t.textContent='条件に合う手がありません';return}
    const CP=compact,W=100,H=50,BW=92,BH=36,L=[];
    let nx=0,mr=1;
    const pathSet=new Set(),mainSet=new Set();
    for(let x=cur;x&&x!==g.root;x=x.par)pathSet.add(x);
    for(let x=vk(g.root)[0];x;x=vk(x)[0])mainSet.add(x);
    const near=x=>x===cur||x.par===cur||x===cur.par;
    const hot=x=>{if(x.sg||x.ax)return true;const jd=judgeOf(x);return !!(jd&&(jd.kind==='bad'||jd.kind==='big'))};
    const isF=x=>CP&&x.par!==g.root&&!FO.has(x)&&vk(x).length===1&&vk(x.par).length===1&&!near(x)&&!hot(x);
    const below=n=>{let s=0;const f=x=>x.ch.forEach(k=>{if(!keep||keep.has(k)){s++;f(k)}});f(n);return s};
    const add=o=>{L.push(o);nx=Math.max(nx,o.c);mr=Math.max(mr,o.r);return o};

    function kids(n,dep,r,c,p,op,h,v){
      const cs=vk(n),opn=op||BO.has(n);
      cs.forEach((k,i)=>{
        const fk=opn||mainSet.has(k)||pathSet.has(k);
        const hk=fk?0:((h>0&&i===0)?h+1:1);
        node(k,dep+1,r,i?++nx:c,p,opn,hk,v||i>0);
      });
    }
    function node(n,dep,r,c,p,op,h,v){
      if(!h&&isF(n)){
        const run=[n];let x=n;
        for(;;){
          const cs=vk(x);
          if(cs.length!==1)break;
          const y=cs[0];
          if(!isF(y))break;
          run.push(y);x=y;
        }
        if(run.length>=2){
          const o=add({t:'e',n,run,d:dep,r,c,p,v});
          node(vk(x)[0],dep+run.length,r+1,c,o,op,0,v);
          return;
        }
      }
      const o=add({t:'n',n,d:dep,r,c,p,v});
      n._o=o;
      if(CP&&h>=HEAD&&!BO.has(n)&&vk(n).length){
        add({t:'s',n,d:dep+1,r:r+1,c,p:o,v,cnt:below(n)});
        return;
      }
      kids(n,dep,r+1,c,o,op,h,v);
    }
    g.root._o=null;
    kids(g.root,0,1,0,null,false,0,false);

    const w=(nx+1)*W,hh=(mr-1)*H+BH+4,cx=c=>c*W+W/2,ty=r=>(r-1)*H+2;
    let sv='';
    L.forEach(o=>{
      const p=o.p,x2=cx(o.c),y2=ty(o.r),ym=y2-(H-BH)/2;
      if(p){const x1=cx(p.c),y1=ty(p.r)+BH;sv+=x1==x2?`M${x1} ${y1}V${y2}`:`M${x1} ${y1}V${ym}H${x2}V${y2}`}
      else if(o.c>0){sv+=`M${cx(0)} ${ym}H${x2}V${y2}`}
    });
    t.innerHTML=`<div style="position:relative;width:${w}px;height:${hh}px"><svg width="${w}" height="${hh}" style="position:absolute;left:0;top:0"><path d="${sv}" fill="none" style="stroke:var(--sub);stroke-width:1.5;opacity:.6"/></svg></div>`;
    const box=t.firstChild;
    L.forEach(o=>{
      const b=document.createElement('div');
      const pos=`left:${o.c*W+(W-BW)/2}px;top:${ty(o.r)}px;width:${BW}px;height:${BH}px;font-size:12px`;
      if(o.t==='e'){
        b.className='tn'+(o.v?' v':'');
        b.style.cssText=pos+';border-style:dashed;color:var(--sub)';
        b.textContent='… '+o.run.length+'手';
        b.title=o.d+'〜'+(o.d+o.run.length-1)+'手目を省略中（タップで展開）';
        b.onclick=()=>{o.run.forEach(x=>FO.add(x));window.rTree(true)};
        box.append(b);return;
      }
      if(o.t==='s'){
        b.className='tn'+(o.v?' v':'');
        b.style.cssText=pos+';border-style:dashed;color:var(--sub)';
        b.textContent='▸ +'+o.cnt+'手';
        b.title='この変化の続きを表示';
        b.onclick=()=>{BO.add(o.n);window.rTree(true)};
        box.append(b);return;
      }
      b.className='tn'+(o.v?' v':'')+(o.n.sg?' sg':'')+(o.n.ax?' ax':'')+(TFS&&!TFS.has(o.n)?' dim':'')+(o.n===cur?' cu':'');
      b.style.cssText=pos;
      if(TAL&&(TAL.all||TAL.set.has(o.n))){b.classList.add('grow');b.style.animationDelay=Math.max(0,(o.d-TAL.base)*35)+'ms'}
      b.textContent=o.d+'.'+o.n.lab;
      {const jd=judgeOf(o.n);if(jd&&jd.kind){const e=document.createElement('em');e.className='jb '+jd.kind;e.textContent=JL[jd.kind];b.append(e)}if(o.n.nw){const e=document.createElement('em');e.className='jb nw';e.textContent='初見';b.append(e)}}
      {const ev=nodeEv(o.n);if(EVC.on&&ev!=null){
        const dt=document.createElement('b');
        dt.className='dot';
        dt.style.cssText='background:'+evColor(ev)+';position:absolute;left:3px;top:3px;margin-top:0';
        if(sym()){
          dt.textContent=ev>200?'+':ev<-200?'\u2212':'=';
          dt.style.cssText+=';width:14px;height:14px;left:2px;top:2px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:11px;font-weight:700;line-height:1;font-style:normal;text-shadow:0 0 2px rgba(0,0,0,.6)';
        }
        b.append(dt);
      }}
      {const nb=o.n.ch.filter(c=>!keep||keep.has(c)).length,cl=COLS.has(o.n);
        if(nb>1||cl){
          const tg=document.createElement('span');
          tg.className='tgl';
          tg.textContent=cl?'▸'+tfCnt(o.n,keep):'▾';
          tg.title=cl?'分岐を開く':'分岐を閉じる';
          tg.style.cssText='right:-6px;top:auto;bottom:-9px;margin-top:0';
          tg.onclick=e=>{
            e.stopPropagation();
            if(cl){
              COLS.delete(o.n);
              if(TANIM()){const ss=new Set(),f=x=>x.ch.forEach(k=>{ss.add(k);f(k)});f(o.n);TA={set:ss,base:o.d}}
            }else COLS.add(o.n);
            window.rTree(true);
          };
          b.append(tg);
        }
      }
      b.onclick=()=>{cur=o.n;sel=null;show('game')};
      box.append(b);
    });
    const wr=document.createElement('div');t.append(wr);wr.append(box);
    box.style.transformOrigin='0 0';
    TZ={box,wr,w,h:hh};applyZ();
    t.classList.toggle('tanim',!!TAL);
    if(TAL)setTimeout(()=>t.classList.remove('tanim'),Math.max(900,(mr-TAL.base)*35+600));
    if(ks){t.scrollLeft=sl;t.scrollTop=sy}
    else{const c=box.querySelector('.cu');if(c)c.scrollIntoView({block:'center',inline:'center'})}
  }
  window.rTree=newTree;

  const tb=document.getElementById('tbar');
  if(tb&&!document.getElementById('tfsum')){
    const btn=document.createElement('button');
    btn.type='button';btn.id='tfsum';btn.className='ab sm';
    btn.title='分岐の先頭だけ表示し、まっすぐな区間は「…」にまとめます';
    const paint=()=>{btn.textContent=compact?'要約表示：オン':'要約表示：オフ';btn.classList.toggle('btn-start',compact)};
    paint();
    btn.onclick=()=>{
      compact=!compact;
      try{localStorage.setItem(CKEY,compact?'1':'0')}catch(e){}
      paint();
      const tr=document.getElementById('tree');
      if(tr&&tr.classList.contains('on'))window.rTree(true);
    };
    const fn=document.getElementById('tfn');
    if(fn&&fn.parentNode===tb)tb.insertBefore(btn,fn);else tb.appendChild(btn);
  }
})();
