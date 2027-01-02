/* Plan B: Position-based cross-reference, best-move response merge & Home Mistake Review tab */
(function(){
  'use strict';
  const LS_DONE='kl_mistake_done_v1';
  const USI_P={P:'歩',L:'香',N:'桂',S:'銀',G:'金',B:'角',R:'飛',K:'玉'};

  const css=document.createElement('style');
  css.textContent=''
    +'#lp-ref{width:auto;padding:0 11px;height:34px;font-size:12px;font-weight:700;white-space:nowrap;gap:5px;display:inline-flex;align-items:center;justify-content:center;border-radius:999px;transition:background .15s,color .15s}'
    +'#lp-ref.has-hit{background:var(--ac);color:#fff}'
    +'#lp-ref .rf-cnt{display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 5px;border-radius:999px;font-size:11px;font-weight:800;background:rgba(255,255,255,.24);color:inherit}'
    +'#rf-ov{position:fixed;inset:0;z-index:20040;background:rgba(0,0,0,.42);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:flex-end;justify-content:center;padding:12px;box-sizing:border-box}'
    +'@media(min-width:720px){#rf-ov{align-items:center}}'
    +'#rf-box{width:100%;max-width:580px;max-height:84dvh;display:flex;flex-direction:column;border-radius:24px;overflow:hidden;background:var(--bg,#fff);color:var(--fg,#111);border:1px solid var(--lg-border,rgba(128,128,128,.22));box-shadow:0 18px 48px rgba(0,0,0,.28)}'
    +'#rf-hd{display:flex;align-items:center;gap:8px;padding:14px 16px 10px;border-bottom:1px solid var(--lg-border,rgba(128,128,128,.16))}'
    +'#rf-hd h3{margin:0;font-size:15px;font-weight:800;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    +'#rf-x{border:0;background:var(--lg-surface-thin,rgba(128,128,128,.14));color:var(--fg,#111);width:32px;height:32px;border-radius:999px;font-size:16px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}'
    +'#rf-tabs{display:flex;gap:6px;padding:10px 14px 8px;border-bottom:1px solid var(--lg-border,rgba(128,128,128,.14))}'
    +'#rf-tabs button{flex:1;border:0;border-radius:999px;padding:8px 8px;font-size:12px;font-weight:700;cursor:pointer;background:var(--lg-surface-thin,rgba(128,128,128,.12));color:var(--sub,#666);transition:background .15s,color .15s;display:inline-flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap}'
    +'#rf-tabs button.on{background:var(--ac,#007aff);color:#fff}'
    +'#rf-bd{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 14px 18px;display:flex;flex-direction:column;gap:12px}'
    +'.rf-sec{font-size:11.5px;font-weight:800;color:var(--sub,#666);letter-spacing:.03em;margin:2px 2px -4px}'
    +'.rf-card{border-radius:16px;padding:11px 13px;background:var(--lg-surface,rgba(128,128,128,.08));border:1px solid var(--lg-border,rgba(128,128,128,.16));display:flex;flex-direction:column;gap:7px}'
    +'.rf-card.done{opacity:.62}'
    +'.rf-top{display:flex;align-items:center;gap:7px;flex-wrap:wrap}'
    +'.rf-ti{font-size:14px;font-weight:700;flex:1;min-width:120px;word-break:break-word}'
    +'.rf-tag{font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px;white-space:nowrap}'
    +'.rf-tag.pr{background:rgba(255,149,0,.16);color:#c96a00}'
    +'.rf-tag.jo{background:rgba(0,122,255,.15);color:var(--ac,#007aff)}'
    +'.rf-tag.st{background:rgba(128,128,128,.15);color:var(--sub,#666)}'
    +'.rf-tag.ng{background:rgba(229,57,53,.16);color:#d32f2f}'
    +'.rf-tag.ok{background:rgba(34,181,126,.16);color:#15855c}'
    +'.rf-meta{font-size:12px;color:var(--sub,#666);line-height:1.45}'
    +'.rf-moves{display:flex;flex-wrap:wrap;gap:5px}'
    +'.rf-mv{font-size:11.5px;font-weight:600;padding:3px 8px;border-radius:8px;background:var(--lg-surface-thin,rgba(128,128,128,.12));color:var(--fg,#111)}'
    +'.rf-mv.bad{background:rgba(229,57,53,.14);color:#c62828}'
    +'.rf-mv.good{background:rgba(34,181,126,.16);color:#15855c}'
    +'.rf-mv.quiz{cursor:pointer;border:1px dashed var(--ac,#007aff);background:transparent;color:var(--ac,#007aff)}'
    +'.rf-act{display:flex;gap:7px;flex-wrap:wrap;margin-top:2px}'
    +'.rf-btn{border:0;border-radius:999px;padding:7px 13px;font-size:12px;font-weight:700;cursor:pointer;background:var(--lg-surface-thin,rgba(128,128,128,.15));color:var(--fg,#111)}'
    +'.rf-btn.pri{background:var(--ac,#007aff);color:#fff}'
    +'.rf-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 10px;border-radius:14px;background:var(--lg-surface,rgba(128,128,128,.08));border:1px solid var(--lg-border,rgba(128,128,128,.14))}'
    +'.rf-seg{display:inline-flex;gap:3px;padding:2px;border-radius:999px;background:var(--lg-surface-thin,rgba(128,128,128,.12))}'
    +'.rf-seg button{border:0;border-radius:999px;padding:5px 11px;font-size:11.5px;font-weight:700;cursor:pointer;background:transparent;color:var(--sub,#666)}'
    +'.rf-seg button.on{background:var(--ac,#007aff);color:#fff}'
    +'.rf-empty{text-align:center;color:var(--sub,#666);font-size:13px;padding:28px 14px;line-height:1.65}'
    /* Home Mistake Review Tab */
    +'#nmistake .rf-bdg{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;margin-left:4px;border-radius:999px;font-size:10px;font-weight:800;background:#e53935;color:#fff;vertical-align:middle}'
    +'#p-mistake{display:none;flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 14px 96px;box-sizing:border-box}'
    +'#p-mistake .rf-wrap{max-width:760px;margin:0 auto;display:flex;flex-direction:column;gap:12px}'
    +'#home[data-mistake="1"] #homeSlider{display:none!important}'
    +'#home[data-mistake="1"] #p-mistake{display:block!important}'
    +'#home[data-subtab] #p-mistake{display:none!important}';
  document.head.appendChild(css);

  function loadDoneMap(){
    try{return JSON.parse(localStorage.getItem(LS_DONE)||'{}')||{}}catch(e){return{}}
  }
  function saveDoneMap(m){
    try{localStorage.setItem(LS_DONE,JSON.stringify(m))}catch(e){}
  }

  /* Position key: board + side + hands (ignores move number for transposition matching) */
  function posKey(st){
    if(!st||typeof toSfen!=='function')return '';
    try{
      const parts=String(toSfen(st,1)).trim().split(/\s+/);
      return parts.length>=3?parts[0]+' '+parts[1]+' '+parts[2]:'';
    }catch(e){return ''}
  }

  /* Convert USI move string (e.g. 7g7f, 2b8h+, P*5e) to internal move object */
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
      return {
        fx:+mm[1],
        fy:mm[2].charCodeAt(0)-96,
        tx:+mm[3],
        ty:mm[4].charCodeAt(0)-96,
        pro:!!mm[5]
      };
    }
    return null;
  }

  /* Extract best response move from a node's analysis result */
  function getBestResponseFor(node){
    if(!node)return null;
    let pa=node.an||null;
    try{
      if(typeof AN!=='undefined'&&AN&&AN.node===node&&AN.sc)pa=AN;
    }catch(e){}
    if(!pa)return null;
    const u=(pa.best&&/^[1-9][a-i][1-9][a-i]\+?$|^[PLNSGBR]\*[1-9][a-i]$/.test(pa.best))
      ?pa.best
      :(pa.pv&&pa.pv[0])||(pa.lines&&pa.lines[1]&&pa.lines[1].pv&&pa.lines[1].pv[0])||null;
    if(!u)return null;
    const mv=usiToMove(u);
    if(!mv)return null;
    try{
      const st=typeof getSt==='function'?getSt(node):node.st;
      if(!st)return null;
      if(!mv.drop&&!(st.b[mv.fy]&&st.b[mv.fy][mv.fx]))return null;
      const lab=typeof label==='function'?label(st,mv):'';
      if(!lab)return null;
      return {m:mv,lab,usi:u};
    }catch(e){return null}
  }

  /* Per-game position index cache keyed by game.id and updated timestamp */
  const cache=new Map();
  function ensureGameIndex(o){
    if(!o||!o.root)return null;
    const sig=(o.t||0)+'|'+(o.title||'')+'|'+(o.kind||'')+'|'+(o.me==null?'':o.me);
    const prev=cache.get(o.id);
    if(prev&&prev.sig===sig)return prev;
    const byKey=new Map();
    try{
      if(typeof relink==='function')relink(o.root,null);
      if(!o.root.st&&typeof init==='function')o.root.st=init();
      const walk=(node,depth,path)=>{
        if(!node)return;
        let st=null;
        try{st=typeof getSt==='function'?getSt(node):node.st}catch(e){return}
        if(depth>=1&&st){
          const k=posKey(st);
          if(k){
            let arr=byKey.get(k);
            if(!arr){arr=[];byKey.set(k,arr)}
            const nexts=(node.ch||[]).filter(c=>c&&!c.sg).map(c=>c.lab).filter(Boolean);
            arr.push({depth,path:path.slice(),lab:node.lab||'',nexts});
          }
        }
        const ch=node.ch||[];
        for(let i=0;i<ch.length;i++){
          if(ch[i]&&!ch[i].sg){
            path.push(i);
            walk(ch[i],depth+1,path);
            path.pop();
          }
        }
      };
      walk(o.root,0,[]);
    }catch(e){}
    const entry={sig,byKey};
    cache.set(o.id,entry);
    return entry;
  }

  function activeGames(){
    try{return Array.isArray(G)?G.filter(o=>o&&!o.del&&o.root):[]}catch(e){return[]}
  }

  function nodeDepth(n){
    let d=0,p=n;
    while(p&&p.par){d++;p=p.par}
    return d;
  }

  function nodeAtPath(root,path){
    let n=root;
    for(let i=0;i<path.length;i++){
      if(!n||!n.ch||!n.ch[path[i]])return null;
      n=n.ch[path[i]];
    }
    return n;
  }

  function jumpTo(targetGame,path){
    try{
      closeModal();
      openGame(targetGame);
      const n=nodeAtPath(targetGame.root,path);
      if(n)cur=n;
      if(typeof rGame==='function')rGame();
    }catch(e){}
  }

  function saveTarget(base){
    try{
      if(typeof touch==='function')touch(base);
      else if(typeof saveGame==='function')saveGame(base);
      cache.delete(base.id);
    }catch(e){}
  }

  /* Add opponent's new move + AI best response */
  function mergeWithBestResponse(base,basePath,srcChild,srcGameTitle){
    try{
      if(typeof relink==='function')relink(base.root,null);
      const bNode=nodeAtPath(base.root,basePath);
      if(!bNode||!srcChild)return null;

      let oppNode=(bNode.ch||[]).find(c=>c&&!c.sg&&c.lab===srcChild.lab);
      if(!oppNode){
        const note=srcGameTitle?'実戦「'+srcGameTitle+'」の相手の変化':'相手の変化';
        oppNode={
          m:srcChild.m?{...srcChild.m}:undefined,
          lab:srcChild.lab,
          c:note,
          ch:[],
          par:bNode,
          nw:true
        };
        if(srcChild.an)try{oppNode.an=JSON.parse(JSON.stringify(srcChild.an))}catch(e){}
        bNode.ch.push(oppNode);
      }

      const best=getBestResponseFor(srcChild);
      let bestNode=null;
      if(best){
        bestNode=(oppNode.ch||[]).find(c=>c&&!c.sg&&c.lab===best.lab);
        if(!bestNode){
          bestNode={
            m:{...best.m},
            lab:best.lab,
            c:'相手の変化（'+srcChild.lab+'）に対するAI最善手',
            ch:[],
            par:oppNode
          };
          oppNode.ch.push(bestNode);
        }
      }

      saveTarget(base);
      return {oppNode,bestNode,best};
    }catch(e){return null}
  }

  /* Find all other games containing the exact current position */
  function findPosHits(curGame,curNode){
    if(!curGame||!curNode)return[];
    if(nodeDepth(curNode)<1)return[];
    let st=null;
    try{st=typeof getSt==='function'?getSt(curNode):curNode.st}catch(e){return[]}
    const k=posKey(st);
    if(!k)return[];
    const hits=[];
    for(const o of activeGames()){
      if(o===curGame||o.id===curGame.id)continue;
      const idx=ensureGameIndex(o);
      if(!idx)continue;
      const list=idx.byKey.get(k);
      if(list&&list.length){
        hits.push({game:o,matches:list});
      }
    }
    hits.sort((a,b)=>(b.game.t||0)-(a.game.t||0));
    return hits;
  }

  /* Auto-match a game's mainline against all study (non-practice) games */
  function autoMatchStudyGames(srcGame){
    if(!srcGame||!srcGame.root)return[];
    try{
      if(typeof relink==='function')relink(srcGame.root,null);
      if(!srcGame.root.st&&typeof init==='function')srcGame.root.st=init();
    }catch(e){}
    const line=[];
    let n=srcGame.root,d=0;
    const p=[];
    while(n){
      let st=null;
      try{st=typeof getSt==='function'?getSt(n):n.st}catch(e){}
      const k=d>=1?posKey(st):'';
      const nextIdx=(n.ch||[]).findIndex(c=>c&&!c.sg);
      const next=nextIdx>=0?n.ch[nextIdx]:null;
      line.push({node:n,depth:d,key:k,next,path:p.slice(),side:st?st.side:(d%2)});
      if(nextIdx>=0)p.push(nextIdx);
      n=next;d++;
    }
    const studies=activeGames().filter(o=>o!==srcGame&&o.id!==srcGame.id&&o.kind!=='practice');
    const results=[];
    for(const b of studies){
      const idx=ensureGameIndex(b);
      if(!idx)continue;
      let best=null;
      for(let i=line.length-1;i>=1;i--){
        const item=line[i];
        if(!item.key)continue;
        const m=idx.byKey.get(item.key);
        if(m&&m.length){
          const hit=m[0];
          const nextLab=item.next?item.next.lab:'';
          const already=nextLab&&hit.nexts.indexOf(nextLab)>=0;
          best={
            base:b,
            srcDepth:item.depth,
            srcPath:item.path,
            baseDepth:hit.depth,
            basePath:hit.path,
            nextNode:item.next,
            nextLab:nextLab,
            baseNexts:hit.nexts||[],
            side:item.side,
            already:already,
            transposed:item.depth!==hit.depth
          };
          break;
        }
      }
      if(best)results.push(best);
    }
    results.sort((a,b)=>{
      if(b.srcDepth!==a.srcDepth)return b.srcDepth-a.srcDepth;
      return (b.base.t||0)-(a.base.t||0);
    });
    return results;
  }

  /* Find all positions where a practical game deviated from study (joseki) games on player's own turn */
  function findJosekiMistakesForGame(srcGame,studies){
    if(!srcGame||!srcGame.root)return[];
    const mySide=srcGame.me===1?1:0;
    try{
      if(typeof relink==='function')relink(srcGame.root,null);
      if(!srcGame.root.st&&typeof init==='function')srcGame.root.st=init();
    }catch(e){}
    const line=[];
    let n=srcGame.root,d=0;
    const p=[];
    while(n){
      let st=null;
      try{st=typeof getSt==='function'?getSt(n):n.st}catch(e){}
      const k=d>=1?posKey(st):'';
      const nextIdx=(n.ch||[]).findIndex(c=>c&&!c.sg);
      const next=nextIdx>=0?n.ch[nextIdx]:null;
      line.push({node:n,depth:d,key:k,next,path:p.slice(),side:st?st.side:(d%2)});
      if(nextIdx>=0)p.push(nextIdx);
      n=next;d++;
    }
    const byMove=new Map();

    for(const item of line){
      if(!item.key||!item.next)continue;
      if(item.side!==mySide)continue;
      for(const b of studies){
        if(b===srcGame||b.id===srcGame.id)continue;
        const idx=ensureGameIndex(b);
        if(!idx)continue;
        const m=idx.byKey.get(item.key);
        if(!m||!m.length)continue;
        const hit=m[0];
        if(!hit.nexts||!hit.nexts.length)continue;
        if(hit.nexts.indexOf(item.next.lab)>=0)continue;

        const key=(srcGame.id||srcGame.title)+'|'+item.depth+'|'+item.next.lab;
        let rec=byMove.get(key);
        if(!rec){
          rec={
            id:key,
            srcGame,
            mySide,
            moveNum:item.depth+1,
            srcPath:item.path,
            playedLab:item.next.lab,
            refs:[]
          };
          byMove.set(key,rec);
        }
        rec.refs.push({
          base:b,
          basePath:hit.path,
          baseDepth:hit.depth,
          expected:hit.nexts.slice()
        });
      }
    }
    return Array.from(byMove.values()).sort((a,b)=>a.moveNum-b.moveNum);
  }

  function findAllHomeMistakes(){
    const games=activeGames();
    const studies=games.filter(o=>o.kind!=='practice');
    const practices=games.filter(o=>o.kind==='practice').sort((a,b)=>(b.t||0)-(a.t||0));
    const all=[];
    for(const pr of practices){
      const list=findJosekiMistakesForGame(pr,studies);
      for(const item of list)all.push(item);
    }
    return {all,practicesCount:practices.length,studiesCount:studies.length};
  }

  function tagHtml(o){
    if(o.kind==='practice'){
      const side=o.me!=null?'・'+(o.me?'後手':'先手'):'';
      return '<span class="rf-tag pr">実戦'+side+'</span>';
    }
    if(o.kind==='joseki')return '<span class="rf-tag jo">定跡</span>';
    return '<span class="rf-tag st">研究</span>';
  }

  function esc(s){
    return String(s==null?'':s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  }

  function closeModal(){
    const el=document.getElementById('rf-ov');
    if(el)el.remove();
  }

  /* Game-view Reference Modal (2 tabs: current position & study match) */
  function openRefModal(defaultTab,targetGame){
    closeModal();
    const cg=targetGame||(typeof g!=='undefined'?g:null);
    if(!cg){if(typeof toast==='function')toast('棋譜を開いてください');return}
    const cn=(targetGame&&targetGame!==g)?null:(typeof cur!=='undefined'?cur:null);
    let activeTab=defaultTab||'pos';
    if(!cn&&activeTab==='pos')activeTab='match';

    const ov=document.createElement('div');
    ov.id='rf-ov';
    ['click','pointerdown','touchstart'].forEach(ev=>{
      ov.addEventListener(ev,e=>{if(e.target!==ov)e.stopPropagation()});
    });
    ov.onclick=e=>{if(e.target===ov){e.stopPropagation();closeModal()}};
    ov.innerHTML='<div id="rf-box">'
      +'<div id="rf-hd"><h3>局面参照・研究照合</h3><button type="button" id="rf-x" aria-label="閉じる">✕</button></div>'
      +'<div id="rf-tabs">'
      +(cn?'<button type="button" data-t="pos">この局面の参照</button>':'')
      +'<button type="button" data-t="match">研究棋譜と照合</button>'
      +'</div><div id="rf-bd"></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('#rf-x').onclick=e=>{e.stopPropagation();closeModal()};

    const bd=ov.querySelector('#rf-bd');
    const tabs=[...ov.querySelectorAll('#rf-tabs button')];

    function renderPosTab(){
      bd.innerHTML='';
      const d=nodeDepth(cn);
      if(d<1){
        bd.innerHTML='<div class="rf-empty">1手以上進めると、他の研究棋譜・実戦棋譜から<br>同じ局面（手順前後を含む）を自動で参照できます。</div>';
        return;
      }
      const hits=findPosHits(cg,cn);
      if(!hits.length){
        bd.innerHTML='<div class="rf-empty">この局面と一致する他の棋譜はまだありません。<br>「研究棋譜と照合」タブから、実戦全体の一致確認ができます。</div>';
        return;
      }
      const curNexts=(cn.ch||[]).filter(c=>c&&!c.sg);
      const studies=hits.filter(h=>h.game.kind!=='practice');
      const practices=hits.filter(h=>h.game.kind==='practice');

      const renderGroup=(title,arr)=>{
        if(!arr.length)return;
        const sec=document.createElement('div');
        sec.className='rf-sec';
        sec.textContent=title+'（'+arr.length+'件）';
        bd.appendChild(sec);
        arr.forEach(h=>{
          const m=h.matches[0];
          const card=document.createElement('div');
          card.className='rf-card';
          const trNote=m.depth!==d?'（手順前後で合流）':'';
          const mvHtml=m.nexts.length
            ?'<div class="rf-moves">'+m.nexts.slice(0,5).map(x=>'<span class="rf-mv">次: '+esc(x)+'</span>').join('')+'</div>'
            :'<div class="rf-meta">この局面で終了</div>';
          card.innerHTML='<div class="rf-top">'+tagHtml(h.game)+'<div class="rf-ti">'+esc(h.game.title||'(無題)')+'</div></div>'
            +'<div class="rf-meta">'+m.depth+'手目で一致'+trNote+'</div>'
            +mvHtml
            +'<div class="rf-act"></div>';
          const act=card.querySelector('.rf-act');

          const goBtn=document.createElement('button');
          goBtn.type='button';
          goBtn.className='rf-btn pri';
          goBtn.textContent='この局面へ移動';
          goBtn.onclick=()=>jumpTo(h.game,m.path);
          act.appendChild(goBtn);

          if(h.game.kind!=='practice'&&curNexts.length){
            const missing=curNexts.find(c=>m.nexts.indexOf(c.lab)<0);
            if(missing){
              const best=getBestResponseFor(missing);
              const mgBtn=document.createElement('button');
              mgBtn.type='button';
              mgBtn.className='rf-btn';
              mgBtn.textContent=best
                ?'「'+missing.lab+'」＋最善手「'+best.lab+'」を追加'
                :'「'+missing.lab+'」を定跡に追加（未解析）';
              mgBtn.onclick=()=>{
                const res=mergeWithBestResponse(h.game,m.path,missing,cg.title);
                if(res){
                  if(typeof toast==='function'){
                    toast(res.bestNode
                      ?'相手の変化「'+missing.lab+'」と最善手「'+res.best.lab+'」を追加しました'
                      :'「'+missing.lab+'」を追加しました（最善手を追加するには解析を実行してください）');
                  }
                  renderPosTab();
                }
              };
              act.appendChild(mgBtn);
            }
          }
          bd.appendChild(card);
        });
      };

      if(cg.kind==='practice'){
        renderGroup('一致した研究棋譜',studies);
        renderGroup('一致した他の実戦',practices);
      }else{
        renderGroup('この局面が現れた実戦',practices);
        renderGroup('一致した他の研究棋譜',studies);
      }
    }

    function renderMatchTab(){
      bd.innerHTML='';
      const matches=autoMatchStudyGames(cg);
      if(!matches.length){
        bd.innerHTML='<div class="rf-empty">一致する研究棋譜が見つかりませんでした。<br>区分が「実戦」以外の棋譜（定跡・研究）が照合対象になります。</div>';
        return;
      }
      const sec=document.createElement('div');
      sec.className='rf-sec';
      sec.textContent='「'+(cg.title||'(無題)')+'」と一致した研究棋譜（一致手数順）';
      bd.appendChild(sec);

      matches.forEach(item=>{
        const card=document.createElement('div');
        card.className='rf-card';
        const trNote=item.transposed?'（研究側は'+item.baseDepth+'手目で合流）':'';
        const best=item.nextNode?getBestResponseFor(item.nextNode):null;
        let status='';
        if(!item.nextNode){
          status='最終手（'+item.srcDepth+'手目）まで研究棋譜に含まれています。';
        }else if(item.already){
          status=item.srcDepth+'手目まで一致（次の「'+item.nextLab+'」も登録済み）';
        }else{
          status=item.srcDepth+'手目まで一致'+trNote+' → 次の <b>'+esc(item.nextLab)+'</b> から初見の変化'
            +(best?'<br>AI最善応手：<b>'+esc(best.lab)+'</b>':'<br><span style="opacity:.8">※相手の変化局面を解析しておくと最善手も同時に追加できます</span>');
        }
        card.innerHTML='<div class="rf-top">'+tagHtml(item.base)+'<div class="rf-ti">'+esc(item.base.title||'(無題)')+'</div></div>'
          +'<div class="rf-meta">'+status+'</div>'
          +'<div class="rf-act"></div>';
        const act=card.querySelector('.rf-act');

        if(item.nextNode&&!item.already){
          const addBtn=document.createElement('button');
          addBtn.type='button';
          addBtn.className='rf-btn pri';
          addBtn.textContent=best
            ?'「'+item.nextLab+'」＋最善手「'+best.lab+'」を追加'
            :'「'+item.nextLab+'」を追加（未解析）';
          addBtn.onclick=()=>{
            const res=mergeWithBestResponse(item.base,item.basePath,item.nextNode,cg.title);
            if(res){
              if(typeof toast==='function'){
                toast(res.bestNode
                  ?'相手の変化「'+item.nextLab+'」と最善手「'+res.best.lab+'」を研究棋譜に追加しました'
                  :'「'+item.nextLab+'」を研究棋譜に追加しました（最善手を追加するには解析を実行してください）');
              }
              const bNode=nodeAtPath(item.base.root,item.basePath);
              const idx=bNode&&bNode.ch?bNode.ch.indexOf(res.oppNode):-1;
              let destPath=idx>=0?item.basePath.concat([idx]):item.basePath;
              if(res.bestNode&&res.oppNode&&res.oppNode.ch){
                const bIdx=res.oppNode.ch.indexOf(res.bestNode);
                if(bIdx>=0)destPath=destPath.concat([bIdx]);
              }
              act.innerHTML='';
              const openBtn=document.createElement('button');
              openBtn.type='button';
              openBtn.className='rf-btn pri';
              openBtn.textContent='追加した最善手を開く';
              openBtn.onclick=()=>jumpTo(item.base,destPath);
              act.appendChild(openBtn);
            }
          };
          act.appendChild(addBtn);
        }

        const goBtn=document.createElement('button');
        goBtn.type='button';
        goBtn.className='rf-btn';
        goBtn.textContent='一致局面を開く';
        goBtn.onclick=()=>jumpTo(item.base,item.basePath);
        act.appendChild(goBtn);

        bd.appendChild(card);
      });
    }

    function setTab(t){
      activeTab=t;
      tabs.forEach(b=>b.classList.toggle('on',b.dataset.t===t));
      if(t==='pos'&&cn)renderPosTab();
      else renderMatchTab();
    }
    tabs.forEach(b=>{b.onclick=()=>setTab(b.dataset.t)});
    setTab(activeTab);
  }

  /* Home Mistake Review Tab */
  let homeQuizMode=false;
  let homeOnlyUndone=true;

  function renderHomeMistakePane(){
    const pane=document.getElementById('p-mistake');
    if(!pane)return;
    const {all,practicesCount,studiesCount}=findAllHomeMistakes();
    const doneMap=loadDoneMap();
    const undoneCount=all.filter(m=>!doneMap[m.id]).length;
    updateHomeMistakeBadge(undoneCount);

    const list=homeOnlyUndone?all.filter(m=>!doneMap[m.id]):all;

    pane.innerHTML='<div class="rf-wrap"></div>';
    const wrap=pane.querySelector('.rf-wrap');

    const bar=document.createElement('div');
    bar.className='rf-bar';
    bar.innerHTML='<div class="rf-seg">'
      +'<button type="button" data-f="undone" class="'+(homeOnlyUndone?'on':'')+'">未復習 ('+undoneCount+')</button>'
      +'<button type="button" data-f="all" class="'+(!homeOnlyUndone?'on':'')+'">すべて ('+all.length+')</button>'
      +'</div>'
      +'<button type="button" class="rf-btn" id="hm-quiz">'+(homeQuizMode?'クイズ中：正解を隠す':'クイズ：正解を隠す')+'</button>';
    bar.querySelectorAll('[data-f]').forEach(b=>{
      b.onclick=()=>{
        homeOnlyUndone=b.dataset.f==='undone';
        renderHomeMistakePane();
      };
    });
    bar.querySelector('#hm-quiz').onclick=()=>{
      homeQuizMode=!homeQuizMode;
      renderHomeMistakePane();
    };
    wrap.appendChild(bar);

    if(!practicesCount||!studiesCount){
      const empty=document.createElement('div');
      empty.className='rf-empty';
      empty.innerHTML='実戦棋譜と定跡・研究棋譜がそろうと、定跡との間違えがここに自動で集まります。<br>'
        +'（現在：実戦 '+practicesCount+'件 ／ 定跡・研究 '+studiesCount+'件）';
      wrap.appendChild(empty);
      return;
    }

    if(!list.length){
      const empty=document.createElement('div');
      empty.className='rf-empty';
      empty.innerHTML=all.length
        ?'未復習の間違えはありません！すべて復習済みです。<br>「すべて」に切り替えると過去の復習記録も見られます。'
        :'実戦棋譜と定跡（研究棋譜）の食い違いは見つかりませんでした。';
      wrap.appendChild(empty);
      return;
    }

    const sec=document.createElement('div');
    sec.className='rf-sec';
    sec.textContent='定跡との間違え復習（表示 '+list.length+'件 ／ 全 '+all.length+'件）';
    wrap.appendChild(sec);

    list.forEach(mk=>{
      const isDone=!!doneMap[mk.id];
      const card=document.createElement('div');
      card.className='rf-card'+(isDone?' done':'');
      const mainRef=mk.refs[0];
      const allExpected=[];
      mk.refs.forEach(r=>r.expected.forEach(x=>{if(allExpected.indexOf(x)<0)allExpected.push(x)}));

      const ansHtml=homeQuizMode
        ?'<span class="rf-mv quiz" data-reveal="1">タップして定跡の正解を表示</span>'
        :allExpected.slice(0,4).map(x=>'<span class="rf-mv good">定跡: '+esc(x)+'</span>').join('');

      card.innerHTML='<div class="rf-top">'
        +'<span class="rf-tag '+(isDone?'ok':'ng')+'">'+mk.moveNum+'手目'+(isDone?'・復習済':'・間違え')+'</span>'
        +tagHtml(mk.srcGame)
        +'<div class="rf-ti">'+esc(mk.srcGame.title||'(無題)')+'</div>'
        +'</div>'
        +'<div class="rf-meta">対象定跡：'+esc(mainRef.base.title||'(無題)')+(mk.refs.length>1?' ほか'+(mk.refs.length-1)+'件':'')+'</div>'
        +'<div class="rf-moves">'
        +'<span class="rf-mv bad">実戦: '+esc(mk.playedLab)+'</span>'
        +ansHtml
        +'</div>'
        +'<div class="rf-act"></div>';

      const rev=card.querySelector('[data-reveal]');
      if(rev){
        rev.onclick=()=>{
          rev.outerHTML=allExpected.slice(0,4).map(x=>'<span class="rf-mv good">定跡: '+esc(x)+'</span>').join('');
        };
      }

      const act=card.querySelector('.rf-act');

      const retryBtn=document.createElement('button');
      retryBtn.type='button';
      retryBtn.className='rf-btn pri';
      retryBtn.textContent='この局面で復習（1手前へ）';
      retryBtn.onclick=()=>jumpTo(mk.srcGame,mk.srcPath);
      act.appendChild(retryBtn);

      const baseBtn=document.createElement('button');
      baseBtn.type='button';
      baseBtn.className='rf-btn';
      baseBtn.textContent='定跡の正解を見る';
      baseBtn.onclick=()=>jumpTo(mainRef.base,mainRef.basePath);
      act.appendChild(baseBtn);

      const doneBtn=document.createElement('button');
      doneBtn.type='button';
      doneBtn.className='rf-btn';
      doneBtn.textContent=isDone?'未復習に戻す':'復習済みにする';
      doneBtn.onclick=()=>{
        const m=loadDoneMap();
        if(m[mk.id])delete m[mk.id];
        else m[mk.id]=Date.now();
        saveDoneMap(m);
        renderHomeMistakePane();
      };
      act.appendChild(doneBtn);

      wrap.appendChild(card);
    });
  }

  function updateHomeMistakeBadge(cnt){
    const tab=document.getElementById('nmistake');
    if(!tab)return;
    tab.innerHTML='間違え復習'+(cnt>0?'<span class="rf-bdg">'+cnt+'</span>':'');
  }

  function setHomeMistakeMode(on){
    const home=document.getElementById('home');
    const tabs=document.getElementById('homeTabs');
    const tab=document.getElementById('nmistake');
    if(!home||!tabs||!tab)return;
    if(on){
      home.dataset.mistake='1';
      tabs.querySelectorAll('.pill').forEach(p=>p.classList.toggle('on',p===tab));
      renderHomeMistakePane();
    }else{
      delete home.dataset.mistake;
      tab.classList.remove('on');
    }
  }

  function ensureHomeMistakeTab(){
    const home=document.getElementById('home');
    const tabs=document.getElementById('homeTabs');
    const slider=document.getElementById('homeSlider');
    if(!home||!tabs||!slider)return;

    if(!document.getElementById('nmistake')){
      const btn=document.createElement('button');
      btn.type='button';
      btn.className='pill';
      btn.id='nmistake';
      btn.textContent='間違え復習';
      btn.onclick=e=>{
        e.stopPropagation();
        setHomeMistakeMode(true);
      };
      const ntr=document.getElementById('ntr');
      if(ntr&&ntr.parentNode===tabs)ntr.insertAdjacentElement('afterend',btn);
      else tabs.appendChild(btn);

      tabs.addEventListener('click',e=>{
        const p=e.target&&e.target.closest?e.target.closest('.pill'):null;
        if(p&&p.id!=='nmistake'){
          setHomeMistakeMode(false);
        }
      },true);
    }

    if(!document.getElementById('p-mistake')){
      const pane=document.createElement('div');
      pane.id='p-mistake';
      slider.insertAdjacentElement('afterend',pane);
    }
  }

  /* Replace legacy mergePick with the new auto-matching modal */
  window.mergePick=function(o){
    const target=o||(typeof g!=='undefined'?g:null);
    if(!target)return;
    openRefModal('match',target);
  };

  /* Header button in game view showing live hit count for the current position */
  const hd=document.querySelector('header');
  if(!hd||document.getElementById('lp-ref'))return;
  const btn=document.createElement('button');
  btn.type='button';
  btn.className='ib';
  btn.id='lp-ref';
  btn.innerHTML='参照';
  btn.onclick=()=>openRefModal('pos');

  let lastSig='';
  let lastHomeSig='';
  function syncUI(){
    ensureHomeMistakeTab();
    const ref=document.getElementById('lp-play')||document.getElementById('lp-eng')||document.getElementById('cs')||document.getElementById('mn');
    if(ref&&ref.parentNode===hd){
      if(btn.nextSibling!==ref||btn.parentNode!==hd)hd.insertBefore(btn,ref);
    }else if(!btn.parentNode){
      hd.appendChild(btn);
    }
    let v='home';
    try{v=view}catch(e){}

    if(v==='home'){
      const games=activeGames();
      const hSig=games.length+'|'+games.reduce((a,o)=>a+(o.t||0),0)+'|'+Object.keys(loadDoneMap()).length;
      if(hSig!==lastHomeSig){
        lastHomeSig=hSig;
        const {all}=findAllHomeMistakes();
        const doneMap=loadDoneMap();
        updateHomeMistakeBadge(all.filter(m=>!doneMap[m.id]).length);
        const home=document.getElementById('home');
        if(home&&home.dataset.mistake==='1')renderHomeMistakePane();
      }
    }

    const show=(v==='game'&&typeof g!=='undefined'&&!!g);
    btn.style.display=show?'inline-flex':'none';
    if(!show){lastSig='';return}
    const cn=typeof cur!=='undefined'?cur:null;
    const sig=(g.id||'')+'|'+(g.t||0)+'|'+(cn?nodeDepth(cn)+':'+(cn.lab||''):'0')+'|'+activeGames().length;
    if(sig===lastSig)return;
    lastSig=sig;
    const hits=findPosHits(g,cn);
    if(hits.length>0){
      btn.classList.add('has-hit');
      btn.innerHTML='参照<span class="rf-cnt">'+hits.length+'</span>';
    }else{
      btn.classList.remove('has-hit');
      btn.textContent='参照';
    }
  }

  syncUI();
  setInterval(syncUI,600);
})();
