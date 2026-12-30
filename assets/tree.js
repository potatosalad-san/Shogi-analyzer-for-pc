/* Branch tree: slim columns + summary view + viewport virtualization */
(function(){
  if(typeof rTree!=='function')return;
  if(!document.getElementById('senri-tree-perf')){
    const st=document.createElement('style');
    st.id='senri-tree-perf';
    st.textContent=''
      +'#tr .tn{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;contain:style;overflow:visible!important;z-index:1;transition:none!important;box-sizing:border-box;padding:0 10px;background:rgba(250,253,254,.96);box-shadow:0 2px 6px rgba(14,38,48,.10)}'
      +'#tr .tn.has-dot{padding-left:22px}'
      +'#tr .tn:has(.jb){z-index:5}'
      +'#tr .tn.cu{z-index:6;background:rgba(214,240,243,.98)}'
      +'#tr .tn .jb{position:absolute;top:-10px;left:4px;margin:0;z-index:20;pointer-events:none}'
      +'#tr .tn .jb.nw{left:auto;right:4px}'
      +'#tr .tn .tgl{z-index:20}'
      +'#tr .tn.v{background:rgba(225,239,254,.96)}'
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
  const HEAD=3,CKEY='kl_tcompact',W=128,H=66,BW=114,BH=44,TY0=12;
  let compact=true;
  try{compact=localStorage.getItem(CKEY)!=='0'}catch(e){}
  const FO=new WeakSet(),BO=new WeakSet();
  const sym=()=>{try{return JSON.parse(localStorage.getItem('kl_disp')||'{}').evmark==='sym'}catch(e){return false}};

  let VS=null,rafId=0;

  function renderViewport(force){
    if(!VS)return;
    const {t,box,svg,pathEl,L,E,w,hh,keep,useSym,jdMap,TAL,mounted,elToItem}=VS;
    const z=(typeof Z==='number'&&Z>0)?Z:1;
    const cw=t.clientWidth||window.innerWidth||400;
    const ch=t.clientHeight||window.innerHeight||700;
    const sx0=t.scrollLeft/z,sy0=t.scrollTop/z,sx1=(t.scrollLeft+cw)/z,sy1=(t.scrollTop+ch)/z;
    const padX=Math.max(240,(sx1-sx0)*0.55),padY=Math.max(240,(sy1-sy0)*0.55);

    if(!force&&VS.rect){
      const r=VS.rect,mx=padX*0.25,my=padY*0.25;
      const inX=(sx0>=r.x0+mx||r.x0<=0)&&(sx1<=r.x1-mx||r.x1>=w);
      const inY=(sy0>=r.y0+my||r.y0<=0)&&(sy1<=r.y1-my||r.y1>=hh);
      if(inX&&inY&&Math.abs(z-r.z)<0.08)return;
    }

    const rx0=Math.max(0,Math.floor(sx0-padX));
    const ry0=Math.max(0,Math.floor(sy0-padY));
    const rx1=Math.min(w,Math.ceil(sx1+padX));
    const ry1=Math.min(hh,Math.ceil(sy1+padY));
    VS.rect={x0:rx0,y0:ry0,x1:rx1,y1:ry1,z};

    const sw=Math.max(1,rx1-rx0),sh=Math.max(1,ry1-ry0);
    svg.style.left=rx0+'px';
    svg.style.top=ry0+'px';
    svg.setAttribute('width',sw);
    svg.setAttribute('height',sh);
    svg.setAttribute('viewBox',`${rx0} ${ry0} ${sw} ${sh}`);
    let sv='';
    for(let i=0;i<E.length;i++){
      const e=E[i];
      if(e.x1>=rx0&&e.x0<=rx1&&e.y1>=ry0&&e.y0<=ry1)sv+=e.d;
    }
    pathEl.setAttribute('d',sv);

    const visible=new Set();
    const frag=document.createDocumentFragment();

    for(let i=0;i<L.length;i++){
      const o=L[i];
      if(o.x+BW<rx0||o.x>rx1||o.y+BH<ry0||o.y>ry1)continue;
      visible.add(o);
      if(mounted.has(o))continue;
      const b=buildNode(o,keep,useSym,jdMap,TAL);
      mounted.set(o,b);
      elToItem.set(b,o);
      frag.appendChild(b);
    }

    mounted.forEach((el,o)=>{
      if(!visible.has(o)){
        el.remove();
        mounted.delete(o);
      }
    });
    if(frag.childNodes.length)box.appendChild(frag);
  }

  function scheduleRender(force){
    if(force){
      if(rafId){cancelAnimationFrame(rafId);rafId=0}
      renderViewport(true);
      return;
    }
    if(rafId)return;
    rafId=requestAnimationFrame(()=>{rafId=0;renderViewport(false)});
  }

  function buildNode(o,keep,useSym,jdMap,TAL){
    const b=document.createElement('div');
    const pos=`left:${o.x}px;top:${o.y}px;width:${BW}px;height:${BH}px;font-size:13px`;
    if(o.t==='e'){
      b.className='tn'+(o.v?' v':'');
      b.style.cssText=pos+';border-style:dashed;color:var(--sub)';
      b.textContent='… '+o.run.length+'手';
      b.title=o.d+'〜'+(o.d+o.run.length-1)+'手目を省略中（タップで展開）';
      return b;
    }
    if(o.t==='s'){
      b.className='tn'+(o.v?' v':'');
      b.style.cssText=pos+';border-style:dashed;color:var(--sub)';
      b.textContent='▸ +'+o.cnt+'手';
      b.title='この変化の続きを表示';
      return b;
    }
    const ev=nodeEv(o.n);
    const hasDot=EVC.on&&ev!=null;
    b.className='tn'+(o.v?' v':'')+(o.n.sg?' sg':'')+(o.n.ax?' ax':'')+(TFS&&!TFS.has(o.n)?' dim':'')+(o.n===cur?' cu':'')+(hasDot?' has-dot':'');
    b.style.cssText=pos;
    if(TAL&&(TAL.all||TAL.set.has(o.n))){b.classList.add('grow');b.style.animationDelay=Math.max(0,(o.d-TAL.base)*35)+'ms'}
    b.textContent=o.d+'.'+o.n.lab;
    const jd=jdMap.get(o.n);
    if(jd&&jd.kind){const e=document.createElement('em');e.className='jb '+jd.kind;e.textContent=JL[jd.kind];b.appendChild(e)}
    if(o.n.nw){const e=document.createElement('em');e.className='jb nw';e.textContent='初見';b.appendChild(e)}
    if(hasDot){
      const dt=document.createElement('b');
      dt.className='dot';
      dt.style.cssText='background:'+evColor(ev)+';position:absolute;left:7px;top:50%;transform:translateY(-50%);width:10px;height:10px;margin:0';
      if(useSym){
        dt.textContent=ev>200?'+':ev<-200?'\u2212':'=';
        dt.style.cssText='background:'+evColor(ev)+';position:absolute;left:5px;top:50%;transform:translateY(-50%);width:15px;height:15px;margin:0;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:11px;font-weight:700;line-height:1;font-style:normal;text-shadow:0 0 2px rgba(0,0,0,.6)';
      }
      b.appendChild(dt);
    }
    const nb=o.n.ch.filter(c=>!keep||keep.has(c)).length,cl=COLS.has(o.n);
    if(nb>1||cl){
      const tg=document.createElement('span');
      tg.className='tgl';
      tg.textContent=cl?'▸'+tfCnt(o.n,keep):'▾';
      tg.title=cl?'分岐を開く':'分岐を閉じる';
      tg.style.cssText='right:-6px;top:auto;bottom:-9px;margin-top:0';
      b.appendChild(tg);
    }
    return b;
  }

  const trEl=document.getElementById('tr');
  if(trEl&&!trEl._senriVScroll){
    trEl._senriVScroll=true;
    trEl.addEventListener('scroll',()=>scheduleRender(false),{passive:true});
  }
  if(typeof window.applyZ==='function'&&!window.applyZ._senriVWrap){
    const origApplyZ=window.applyZ;
    window.applyZ=function(){
      origApplyZ.apply(this,arguments);
      scheduleRender(false);
    };
    window.applyZ._senriVWrap=true;
  }

  function newTree(ks){
    const TAL=TA;TA=null;
    const t=$('#tr'),sl=t.scrollLeft,sy=t.scrollTop;
    VS=null;
    if(rafId){cancelAnimationFrame(rafId);rafId=0}
    t.innerHTML='';
    if(!g.root.ch.length){t.textContent='指し手がありません';return}
    const keep=tfKeep(),vk=n=>COLS.has(n)?[]:n.ch.filter(c=>!keep||keep.has(c));
    tfInfo(keep);
    if(keep&&!keep.size){t.textContent='条件に合う手がありません';return}

    const CP=compact,L=[],useSym=sym(),jdMap=new Map(),belowMap=new Map();
    const getJd=x=>{if(jdMap.has(x))return jdMap.get(x);const v=judgeOf(x);jdMap.set(x,v);return v};
    let nx=0,mr=1;
    const pathSet=new Set(),mainSet=new Set();
    for(let x=cur;x&&x!==g.root;x=x.par)pathSet.add(x);
    for(let x=vk(g.root)[0];x;x=vk(x)[0])mainSet.add(x);
    const near=x=>x===cur||x.par===cur||x===cur.par;
    const hot=x=>{if(x.sg||x.ax)return true;const jd=getJd(x);return !!(jd&&(jd.kind==='bad'||jd.kind==='big'))};
    const isF=x=>CP&&x.par!==g.root&&!FO.has(x)&&vk(x).length===1&&vk(x.par).length===1&&!near(x)&&!hot(x);
    const below=n=>{
      if(belowMap.has(n))return belowMap.get(n);
      let s=0;
      const ch=n.ch;
      for(let i=0;i<ch.length;i++){
        const k=ch[i];
        if(!keep||keep.has(k))s+=1+below(k);
      }
      belowMap.set(n,s);
      return s;
    };
    const add=o=>{
      o.x=o.c*W+(W-BW)/2;
      o.y=(o.r-1)*H+TY0;
      L.push(o);
      if(o.c>nx)nx=o.c;
      if(o.r>mr)mr=o.r;
      return o;
    };

    function kids(n,dep,r,c,p,op,h,v){
      const cs=vk(n),opn=op||BO.has(n);
      for(let i=0;i<cs.length;i++){
        const k=cs[i];
        const fk=opn||mainSet.has(k)||pathSet.has(k);
        const hk=fk?0:((h>0&&i===0)?h+1:1);
        node(k,dep+1,r,i?++nx:c,p,opn,hk,v||i>0);
      }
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
      getJd(n);
      if(CP&&h>=HEAD&&!BO.has(n)&&vk(n).length){
        add({t:'s',n,d:dep+1,r:r+1,c,p:o,v,cnt:below(n)});
        return;
      }
      kids(n,dep,r+1,c,o,op,h,v);
    }
    g.root._o=null;
    kids(g.root,0,1,0,null,false,0,false);

    const w=(nx+1)*W,hh=(mr-1)*H+BH+TY0+14,cx=c=>c*W+W/2,ty=r=>(r-1)*H+TY0;
    const E=[];
    for(let i=0;i<L.length;i++){
      const o=L[i],p=o.p,x2=cx(o.c),y2=ty(o.r),ym=y2-(H-BH)/2;
      if(p){
        const x1=cx(p.c),y1=ty(p.r)+BH;
        const d=x1===x2?`M${x1} ${y1}V${y2}`:`M${x1} ${y1}V${ym}H${x2}V${y2}`;
        E.push({x0:Math.min(x1,x2),x1:Math.max(x1,x2),y0:Math.min(y1,y2,ym),y1:Math.max(y1,y2,ym),d});
      }else if(o.c>0){
        const x1=cx(0);
        E.push({x0:Math.min(x1,x2),x1:Math.max(x1,x2),y0:Math.min(ym,y2),y1:Math.max(ym,y2),d:`M${x1} ${ym}H${x2}V${y2}`});
      }
    }

    const box=document.createElement('div');
    box.style.cssText=`position:relative;width:${w}px;height:${hh}px;transform-origin:0 0;will-change:transform`;
    const NS='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(NS,'svg');
    svg.style.cssText='position:absolute;left:0;top:0;z-index:0;pointer-events:none';
    const pathEl=document.createElementNS(NS,'path');
    pathEl.setAttribute('fill','none');
    pathEl.setAttribute('style','stroke:var(--sub);stroke-width:1.5;opacity:.6');
    svg.appendChild(pathEl);
    box.appendChild(svg);

    const elToItem=new WeakMap();
    box.addEventListener('click',e=>{
      const tg=e.target.closest('.tgl');
      const nd=e.target.closest('.tn');
      if(!nd)return;
      const o=elToItem.get(nd);
      if(!o)return;
      if(tg&&o.t==='n'){
        e.stopPropagation();
        const cl=COLS.has(o.n);
        if(cl){
          COLS.delete(o.n);
          if(TANIM()){const ss=new Set(),f=x=>x.ch.forEach(k=>{ss.add(k);f(k)});f(o.n);TA={set:ss,base:o.d}}
        }else COLS.add(o.n);
        window.rTree(true);
        return;
      }
      if(o.t==='e'){o.run.forEach(x=>FO.add(x));window.rTree(true);return}
      if(o.t==='s'){BO.add(o.n);window.rTree(true);return}
      cur=o.n;sel=null;show('game');
    });

    const wr=document.createElement('div');
    wr.appendChild(box);
    t.appendChild(wr);

    VS={t,box,svg,pathEl,L,E,w,hh,keep,useSym,jdMap,TAL,mounted:new Map(),elToItem,rect:null};
    TZ={box,wr,w,h:hh};
    window.applyZ();

    t.classList.toggle('tanim',!!TAL);
    if(TAL){
      const curVS=VS;
      setTimeout(()=>{
        t.classList.remove('tanim');
        if(curVS)curVS.TAL=null;
      },Math.max(900,(mr-TAL.base)*35+600));
    }

    if(ks){
      t.scrollLeft=sl;t.scrollTop=sy;
    }else if(cur&&cur._o){
      const z=(typeof Z==='number'&&Z>0)?Z:1;
      const cw=t.clientWidth||window.innerWidth||400;
      const ch=t.clientHeight||window.innerHeight||700;
      t.scrollLeft=Math.max(0,(cur._o.x+BW/2)*z-cw/2);
      t.scrollTop=Math.max(0,(cur._o.y+BH/2)*z-ch/2);
    }
    scheduleRender(true);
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
