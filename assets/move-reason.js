/* 5-factor move reason analyzer: explains blunders & good moves via PV comparison */
(function(){
  'use strict';

  const USI_P={P:'歩',L:'香',N:'桂',S:'銀',G:'金',B:'角',R:'飛',K:'玉'};
  const VAL={
    '歩':100,'香':330,'桂':380,'銀':540,'金':600,'角':850,'飛':980,
    'と':500,'杏':480,'圭':500,'全':560,'馬':1080,'龍':1220,'玉':0
  };
  const HVAL={'歩':110,'香':350,'桂':400,'銀':570,'金':630,'角':900,'飛':1040};

  const css=document.createElement('style');
  css.textContent=''
    +'#mr-box{margin:8px 0 6px;padding:11px 12px;border-radius:16px;background:var(--lg-surface,rgba(128,128,128,.08));border:1px solid var(--lg-border,rgba(128,128,128,.18));display:flex;flex-direction:column;gap:8px;font-size:12px;line-height:1.45}'
    +'#mr-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}'
    +'#mr-title{font-size:12.5px;font-weight:800;display:inline-flex;align-items:center;gap:6px}'
    +'.mr-pill{font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:999px;white-space:nowrap}'
    +'.mr-pill.bad{background:rgba(229,57,53,.16);color:#d32f2f}'
    +'.mr-pill.good{background:rgba(34,181,126,.18);color:#14835a}'
    +'.mr-pill.q{background:rgba(245,158,11,.18);color:#b45309}'
    +'#mr-sum{font-size:12px;color:var(--fg,#111)}'
    +'#mr-grid{display:flex;flex-direction:column;gap:5px}'
    +'.mr-row{display:grid;grid-template-columns:92px 1fr 66px;align-items:center;gap:7px}'
    +'.mr-lbl{font-size:11.5px;font-weight:700;color:var(--fg,#111);white-space:nowrap}'
    +'.mr-bar-wrap{position:relative;height:8px;border-radius:999px;background:var(--lg-surface-thin,rgba(128,128,128,.16));overflow:hidden}'
    +'.mr-bar-mid{position:absolute;left:50%;top:0;bottom:0;width:1px;background:rgba(128,128,128,.45)}'
    +'.mr-bar-fill{position:absolute;top:0;bottom:0;border-radius:999px}'
    +'.mr-bar-fill.pos{left:50%;background:#1fa872}'
    +'.mr-bar-fill.neg{right:50%;background:#e04844}'
    +'.mr-val{font-size:11px;font-weight:700;text-align:right;white-space:nowrap}'
    +'.mr-val.pos{color:#15855c}'
    +'.mr-val.neg{color:#c62828}'
    +'.mr-val.neu{color:var(--sub,#666)}'
    +'#mr-ft{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:2px}'
    +'#mr-note{font-size:11px;color:var(--sub,#666)}'
    +'#mr-memo{border:0;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:700;cursor:pointer;background:var(--lg-surface-thin,rgba(128,128,128,.16));color:var(--fg,#111)}';
  document.head.appendChild(css);

  function usiToMove(u){
    if(!u||typeof u!=='string')return null;
    const s=u.trim();
    const dm=s.match(/^([PLNSGBR])\*([1-9])([a-i])$/);
    if(dm){
      const p=USI_P[dm[1]];
      if(!p)return null;
      return {drop:p,tx:+dm[2],ty:dm[3].charCodeAt(0)-96};
    }
    const mm=s.match(/^([1-9])([a-i])([1-9])([a-i])(\+)?$/);
    if(mm){
      return {fx:+mm[1],fy:mm[2].charCodeAt(0)-96,tx:+mm[3],ty:mm[4].charCodeAt(0)-96,pro:!!mm[5]};
    }
    return null;
  }

  function safeApply(st,mv){
    if(!st||!mv||typeof apply!=='function')return null;
    try{
      if(!mv.drop&&!(st.b[mv.fy]&&st.b[mv.fy][mv.fx]))return null;
      return apply(st,mv);
    }catch(e){return null}
  }

  /* Simulate a PV (array of USI strings) from a starting state */
  function simLine(startSt,usiList,maxPlies){
    const states=[startSt];
    const moves=[];
    let st=startSt;
    const lim=Math.min(maxPlies||6,(usiList||[]).length);
    for(let i=0;i<lim;i++){
      const mv=usiToMove(usiList[i]);
      if(!mv)break;
      const cap=(!mv.drop&&st.b[mv.ty]&&st.b[mv.ty][mv.tx])?st.b[mv.ty][mv.tx]:null;
      const next=safeApply(st,mv);
      if(!next)break;
      moves.push({mv,side:st.side,cap,stBefore:st,stAfter:next});
      states.push(next);
      st=next;
    }
    return {states,moves,endSt:st};
  }

  /* Generate attack map (count of attackers per square) for side s */
  function attackMap(st,s){
    const dir=s===0?-1:1;
    const atk=Array.from({length:10},()=>new Uint8Array(10));
    const add=(x,y)=>{if(x>=1&&x<=9&&y>=1&&y<=9)atk[y][x]++};
    const slide=(x,y,dx,dy)=>{
      let nx=x+dx,ny=y+dy;
      while(nx>=1&&nx<=9&&ny>=1&&ny<=9){
        atk[ny][nx]++;
        if(st.b[ny][nx])break;
        nx+=dx;ny+=dy;
      }
    };
    let sliderMobility=0;
    for(let y=1;y<=9;y++){
      for(let x=1;x<=9;x++){
        const pc=st.b[y][x];
        if(!pc||pc.s!==s)continue;
        const p=pc.p;
        if(p==='歩'){add(x,y+dir)}
        else if(p==='香'){slide(x,y,0,dir)}
        else if(p==='桂'){add(x-1,y+dir*2);add(x+1,y+dir*2)}
        else if(p==='銀'){
          add(x-1,y+dir);add(x,y+dir);add(x+1,y+dir);
          add(x-1,y-dir);add(x+1,y-dir);
        }else if(p==='金'||p==='と'||p==='杏'||p==='圭'||p==='全'){
          add(x-1,y+dir);add(x,y+dir);add(x+1,y+dir);
          add(x-1,y);add(x+1,y);add(x,y-dir);
        }else if(p==='玉'){
          for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)add(x+dx,y+dy);
        }else if(p==='角'||p==='馬'){
          const before=sumMob(atk);
          slide(x,y,1,1);slide(x,y,1,-1);slide(x,y,-1,1);slide(x,y,-1,-1);
          if(p==='馬'){add(x+1,y);add(x-1,y);add(x,y+1);add(x,y-1)}
          sliderMobility+=sumMob(atk)-before;
        }else if(p==='飛'||p==='龍'){
          const before=sumMob(atk);
          slide(x,y,1,0);slide(x,y,-1,0);slide(x,y,0,1);slide(x,y,0,-1);
          if(p==='龍'){add(x+1,y+1);add(x+1,y-1);add(x-1,y+1);add(x-1,y-1)}
          sliderMobility+=sumMob(atk)-before;
        }
      }
    }
    return {atk,sliderMobility};
  }

  function sumMob(atk){
    let t=0;
    for(let y=1;y<=9;y++)for(let x=1;x<=9;x++)t+=atk[y][x];
    return t;
  }

  function findKing(st,s){
    for(let y=1;y<=9;y++){
      for(let x=1;x<=9;x++){
        const pc=st.b[y][x];
        if(pc&&pc.s===s&&pc.p==='玉')return {x,y};
      }
    }
    return null;
  }

  /* Compute 5 factors from mover's perspective */
  function eval5(sim,mover,mateScore){
    const st=sim.endSt;
    const opp=1-mover;

    /* 1. Material (駒の損得) */
    let mat=0;
    for(let y=1;y<=9;y++){
      for(let x=1;x<=9;x++){
        const pc=st.b[y][x];
        if(!pc)continue;
        const v=VAL[pc.p]||0;
        mat+=pc.s===mover?v:-v;
      }
    }
    [0,1].forEach(s=>{
      const hd=st.h&&st.h[s]?st.h[s]:{};
      for(const k in hd){
        const v=(HVAL[k]||VAL[k]||0)*(hd[k]||0);
        mat+=s===mover?v:-v;
      }
    });

    /* Attack maps */
    const myAtk=attackMap(st,mover);
    const opAtk=attackMap(st,opp);

    /* 2. Piece activity (駒の働き) */
    let act=(myAtk.sliderMobility-opAtk.sliderMobility)*16;
    for(let y=1;y<=9;y++){
      for(let x=1;x<=9;x++){
        const pc=st.b[y][x];
        if(!pc)continue;
        const sign=pc.s===mover?1:-1;
        const p=pc.p;
        if(p==='馬'||p==='龍')act+=sign*90;
        else if(p==='と'||p==='全'||p==='圭'||p==='杏')act+=sign*55;
        /* Unmoved minor pieces on home rank */
        const homeY=pc.s===0?9:1;
        if((p==='銀'||p==='桂')&&y===homeY)act-=sign*25;
        /* Advancing pieces toward center/enemy camp */
        const adv=pc.s===0?(9-y):(y-1);
        if(p==='銀'||p==='桂'||p==='歩')act+=sign*adv*4;
      }
    }

    /* 3. King safety (玉の堅さ) */
    const myK=findKing(st,mover);
    const opK=findKing(st,opp);
    const kingScore=(k,side,defAtk,eneAtk)=>{
      if(!k)return -1500;
      let sc=0;
      for(let dy=-2;dy<=2;dy++){
        for(let dx=-2;dx<=2;dx++){
          const nx=k.x+dx,ny=k.y+dy;
          if(nx<1||nx>9||ny<1||ny>9)continue;
          const dist=Math.max(Math.abs(dx),Math.abs(dy));
          const pc=st.b[ny][nx];
          if(pc&&pc.s===side&&(pc.p==='金'||pc.p==='銀'||pc.p==='全'||pc.p==='と')){
            sc+=dist===1?95:40;
          }
          if(dist<=1){
            sc-=eneAtk.atk[ny][nx]*85;
            sc+=defAtk.atk[ny][nx]*22;
          }
        }
      }
      if(eneAtk.atk[k.y][k.x]>0)sc-=220;
      return sc;
    };
    let safety=kingScore(myK,mover,myAtk,opAtk)-kingScore(opK,opp,opAtk,myAtk)*0.35;
    if(mateScore!=null&&mateScore<0)safety-=900;

    /* 4. Attack speed (攻めのスピード) */
    let speed=0;
    const enemyZone=s=>s===0?[1,2,3]:[7,8,9];
    const myEZ=enemyZone(mover),opEZ=enemyZone(opp);
    for(let y=1;y<=9;y++){
      for(let x=1;x<=9;x++){
        const pc=st.b[y][x];
        if(!pc)continue;
        if(pc.s===mover&&myEZ.includes(y)){
          speed+=(pc.p==='馬'||pc.p==='龍')?120:(pc.p==='と'||pc.p==='金'||pc.p==='銀'||pc.p==='飛'||pc.p==='角')?70:25;
        }else if(pc.s===opp&&opEZ.includes(y)){
          speed-=(pc.p==='馬'||pc.p==='龍')?120:(pc.p==='と'||pc.p==='金'||pc.p==='銀'||pc.p==='飛'||pc.p==='角')?70:25;
        }
      }
    }
    if(opK){
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const nx=opK.x+dx,ny=opK.y+dy;
        if(nx>=1&&nx<=9&&ny>=1&&ny<=9)speed+=myAtk.atk[ny][nx]*70;
      }
    }
    if(myK){
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const nx=myK.x+dx,ny=myK.y+dy;
        if(nx>=1&&nx<=9&&ny>=1&&ny<=9)speed-=opAtk.atk[ny][nx]*55;
      }
    }
    if(mateScore!=null&&mateScore>0)speed+=900;

    /* 5. Tempo / initiative (手得・手損) */
    let tempo=0;
    const movedFrom={0:new Set(),1:new Set()};
    sim.moves.forEach((step,idx)=>{
      const sign=step.side===mover?1:-1;
      const w=Math.max(1,4-Math.floor(idx/2));
      /* Promotion in PV gains tempo */
      if(step.mv.pro)tempo+=sign*55*w;
      /* Check in PV gains initiative */
      const ek=findKing(step.stAfter,1-step.side);
      if(ek){
        const am=attackMap(step.stAfter,step.side);
        if(am.atk[ek.y][ek.x]>0)tempo+=sign*70*w;
      }
      /* Re-moving the same piece back to previous square is a tempo loss */
      if(!step.mv.drop){
        const dstKey=step.mv.tx+','+step.mv.ty;
        const srcKey=step.mv.fx+','+step.mv.fy;
        if(movedFrom[step.side].has(dstKey))tempo-=sign*45;
        movedFrom[step.side].add(srcKey);
      }
    });

    return {material:mat,activity:act,kingSafety:safety,attackSpeed:speed,tempo};
  }

  function levelLabel(v){
    const a=Math.abs(v);
    if(a<45)return {txt:'ほぼ互角',cls:'neu'};
    if(v>0)return a>=180?{txt:'大きくプラス',cls:'pos'}:{txt:'ややプラス',cls:'pos'};
    return a>=180?{txt:'大きくマイナス',cls:'neg'}:{txt:'ややマイナス',cls:'neg'};
  }

  function analyzeCurrentMove(node){
    if(!node||!node.par||!node.m)return null;
    if(typeof judgeOf!=='function'||typeof toUsi!=='function'||typeof getSt!=='function')return null;
    const j=judgeOf(node);
    const pa=(typeof AN!=='undefined'&&AN&&AN.node===node.par&&AN.sc)?AN:node.par.an;
    if(!pa||!pa.sc)return null;

    const u=toUsi(node.m);
    const bestUsi=(pa.best&&/^[1-9][a-i][1-9][a-i]\+?$|^[PLNSGBR]\*[1-9][a-i]$/.test(pa.best))
      ?pa.best
      :(pa.pv&&pa.pv[0])||(pa.lines&&pa.lines[1]&&pa.lines[1].pv&&pa.lines[1].pv[0]);
    if(!bestUsi)return null;

    const isGood=j&&(j.k==='g'||j.lab==='好手');
    const isBad=j&&!isGood&&(j.loss>=100||j.k==='q'||j.k==='b'||j.k==='x');
    if(!isGood&&!isBad)return null;

    const pSt=getSt(node.par);
    if(!pSt)return null;
    const mover=pSt.side;

    let actualPv=[],refPv=[],refLabel='',actualMate=null,refMate=null;

    if(isGood){
      /* Compare best move (line 1) vs 2nd best move (line 2) */
      const l1=(pa.lines&&pa.lines[1]&&pa.lines[1].pv)?pa.lines[1].pv:(pa.pv||[bestUsi]);
      const l2=(pa.lines&&pa.lines[2]&&pa.lines[2].pv)?pa.lines[2].pv:null;
      if(!l2||!l2.length)return null;
      actualPv=l1;
      refPv=l2;
      const m2=usiToMove(l2[0]);
      refLabel=m2&&typeof label==='function'?label(pSt,m2):l2[0];
      if(pa.lines&&pa.lines[1]&&pa.lines[1].sc&&pa.lines[1].sc.mate!=null)actualMate=pa.lines[1].sc.mate;
      if(pa.lines&&pa.lines[2]&&pa.lines[2].sc&&pa.lines[2].sc.mate!=null)refMate=pa.lines[2].sc.mate;
    }else{
      /* Compare actual played move vs best move */
      const ca=(typeof AN!=='undefined'&&AN&&AN.node===node&&AN.sc)?AN:node.an;
      let playedLine=null;
      if(pa.lines){
        for(const k in pa.lines){
          const L=pa.lines[k];
          if(L&&L.pv&&L.pv[0]===u){
            playedLine=L.pv;
            if(L.sc&&L.sc.mate!=null)actualMate=L.sc.mate;
            break;
          }
        }
      }
      if(!playedLine){
        playedLine=[u].concat(ca&&ca.pv?ca.pv:[]);
        if(ca&&ca.sc&&ca.sc.mate!=null)actualMate=-ca.sc.mate;
      }
      const bestLine=(pa.lines&&pa.lines[1]&&pa.lines[1].pv)?pa.lines[1].pv:(pa.pv&&pa.pv.length?pa.pv:[bestUsi]);
      if(pa.sc&&pa.sc.mate!=null)refMate=pa.sc.mate;
      actualPv=playedLine;
      refPv=bestLine;
      const mb=usiToMove(bestUsi);
      refLabel=mb&&typeof label==='function'?label(pSt,mb):bestUsi;
    }

    const simA=simLine(pSt,actualPv,6);
    const simR=simLine(pSt,refPv,6);
    const eA=eval5(simA,mover,actualMate);
    const eR=eval5(simR,mover,refMate);

    const factors=[
      {key:'material',name:'駒の損得',diff:Math.round(eA.material-eR.material)},
      {key:'activity',name:'駒の働き',diff:Math.round(eA.activity-eR.activity)},
      {key:'kingSafety',name:'玉の堅さ',diff:Math.round(eA.kingSafety-eR.kingSafety)},
      {key:'attackSpeed',name:'攻めのスピード',diff:Math.round(eA.attackSpeed-eR.attackSpeed)},
      {key:'tempo',name:'手得・手損',diff:Math.round(eA.tempo-eR.tempo)}
    ];

    /* Build concise Japanese summary */
    const sorted=factors.slice().sort((a,b)=>isGood?(b.diff-a.diff):(a.diff-b.diff));
    const mains=sorted.filter(f=>isGood?f.diff>=55:f.diff<=-55).slice(0,2);
    let summary='';
    if(isGood){
      if(mains.length){
        summary='次善の '+refLabel+' に比べ、'+node.lab+' は「'+mains.map(m=>m.name).join('」「')+'」で優位に立てる好手です。';
      }else{
        summary='次善の '+refLabel+' と比べ、全体のバランスと将来の含みで大きく勝る唯一の好手です。';
      }
    }else{
      if(mains.length){
        summary='最善の '+refLabel+' に比べ、実戦の '+node.lab+' は「'+mains.map(m=>m.name).join('」「')+'」で不利になりやすい手です。';
      }else{
        summary='最善の '+refLabel+' と比べ、複数の細かな要素（全体バランス）の積み重ねで評価値が下がっています。';
      }
    }

    return {
      isGood,
      judge:j,
      moveLab:node.lab,
      refLabel,
      factors,
      summary
    };
  }

  function esc(s){
    return String(s==null?'':s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  }

  let lastKey='';
  function renderReason(){
    const an=document.getElementById('an');
    if(!an)return;
    const node=typeof cur!=='undefined'?cur:null;
    const cg=typeof g!=='undefined'?g:null;
    const pa=node&&node.par?((typeof AN!=='undefined'&&AN&&AN.node===node.par&&AN.sc)?AN:node.par.an):null;
    const ca=node?((typeof AN!=='undefined'&&AN&&AN.node===node&&AN.sc)?AN:node.an):null;
    const key=(cg?cg.id:'')+'|'+(node?node.lab:'')+'|'+(pa?pa.depth+':'+(pa.sc&&pa.sc.cp):'')+'|'+(ca?ca.depth+':'+(ca.sc&&ca.sc.cp):'');
    if(key===lastKey&&document.getElementById('mr-box'))return;
    lastKey=key;

    const old=document.getElementById('mr-box');
    const res=analyzeCurrentMove(node);
    if(!res){
      if(old)old.remove();
      return;
    }

    const box=old||document.createElement('div');
    box.id='mr-box';
    const badgeCls=res.isGood?'good':(res.judge&&res.judge.k==='q'?'q':'bad');
    const badgeTxt=res.isGood
      ?'好手理由'+(res.judge&&res.judge.gap?' (+'+res.judge.gap+')':'')
      :(res.judge&&res.judge.lab?res.judge.lab+'の理由':'悪手の理由')+(res.judge&&res.judge.loss?' (-'+res.judge.loss+')':'');

    const rowsHtml=res.factors.map(f=>{
      const lv=levelLabel(f.diff);
      const pct=Math.min(50,Math.round(Math.abs(f.diff)/7));
      const fill=pct>2?'<div class="mr-bar-fill '+(f.diff>=0?'pos':'neg')+'" style="width:'+pct+'%"></div>':'';
      return '<div class="mr-row">'
        +'<div class="mr-lbl">'+f.name+'</div>'
        +'<div class="mr-bar-wrap"><div class="mr-bar-mid"></div>'+fill+'</div>'
        +'<div class="mr-val '+lv.cls+'">'+lv.txt+'</div>'
        +'</div>';
    }).join('');

    box.innerHTML=''
      +'<div id="mr-hd"><div id="mr-title"><span class="mr-pill '+badgeCls+'">'+esc(badgeTxt)+'</span><span>5要素の分析</span></div></div>'
      +'<div id="mr-sum">'+esc(res.summary)+'</div>'
      +'<div id="mr-grid">'+rowsHtml+'</div>'
      +'<div id="mr-ft"><span id="mr-note">※最善/次善の読み筋比較による推定</span><button type="button" id="mr-memo">コメントにメモ</button></div>';

    box.querySelector('#mr-memo').onclick=()=>{
      if(!node)return;
      const topLine=res.factors.map(f=>f.name+':'+levelLabel(f.diff).txt).join(' / ');
      const memo='【'+badgeTxt+'】'+res.summary+'\n('+topLine+')';
      node.c=node.c?(node.c+'\n'+memo):memo;
      const cm=document.getElementById('cm');
      if(cm)cm.value=node.c;
      if(typeof saveGame==='function'&&cg)saveGame(cg);
      if(typeof toast==='function')toast('理由をコメントに追記しました');
    };

    if(!old){
      const anr=document.getElementById('anr');
      if(anr&&anr.parentNode===an)anr.insertAdjacentElement('afterend',box);
      else an.appendChild(box);
    }
  }

  window.analyzeMoveReason=analyzeCurrentMove;
  setInterval(renderReason,450);
})();
