/* Plan B: Position-based cross-reference & auto-matching merge system */
(function(){
  'use strict';
  const css=document.createElement('style');
  css.textContent=''
    +'#lp-ref{width:auto;padding:0 11px;height:34px;font-size:12px;font-weight:700;white-space:nowrap;gap:5px;display:inline-flex;align-items:center;justify-content:center;border-radius:999px;transition:background .15s,color .15s}'
    +'#lp-ref.has-hit{background:var(--ac);color:#fff}'
    +'#lp-ref .rf-cnt{display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 5px;border-radius:999px;font-size:11px;font-weight:800;background:rgba(255,255,255,.24);color:inherit}'
    +'#rf-ov{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.42);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:flex-end;justify-content:center;padding:12px;box-sizing:border-box}'
    +'@media(min-width:720px){#rf-ov{align-items:center}}'
    +'#rf-box{width:100%;max-width:560px;max-height:82dvh;display:flex;flex-direction:column;border-radius:24px;overflow:hidden;background:var(--bg,#fff);color:var(--fg,#111);border:1px solid var(--lg-border,rgba(128,128,128,.22));box-shadow:0 18px 48px rgba(0,0,0,.28)}'
    +'#rf-hd{display:flex;align-items:center;gap:8px;padding:14px 16px 10px;border-bottom:1px solid var(--lg-border,rgba(128,128,128,.16))}'
    +'#rf-hd h3{margin:0;font-size:15px;font-weight:800;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    +'#rf-x{border:0;background:var(--lg-surface-thin,rgba(128,128,128,.14));color:var(--fg,#111);width:32px;height:32px;border-radius:999px;font-size:16px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}'
    +'#rf-tabs{display:flex;gap:6px;padding:10px 14px 8px;border-bottom:1px solid var(--lg-border,rgba(128,128,128,.14))}'
    +'#rf-tabs button{flex:1;border:0;border-radius:999px;padding:8px 10px;font-size:12.5px;font-weight:700;cursor:pointer;background:var(--lg-surface-thin,rgba(128,128,128,.12));color:var(--sub,#666);transition:background .15s,color .15s}'
    +'#rf-tabs button.on{background:var(--ac,#007aff);color:#fff}'
    +'#rf-bd{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 14px 18px;display:flex;flex-direction:column;gap:12px}'
    +'.rf-sec{font-size:11.5px;font-weight:800;color:var(--sub,#666);letter-spacing:.03em;margin:2px 2px -4px}'
    +'.rf-card{border-radius:16px;padding:11px 13px;background:var(--lg-surface,rgba(128,128,128,.08));border:1px solid var(--lg-border,rgba(128,128,128,.16));display:flex;flex-direction:column;gap:7px}'
    +'.rf-top{display:flex;align-items:center;gap:7px;flex-wrap:wrap}'
    +'.rf-ti{font-size:14px;font-weight:700;flex:1;min-width:120px;word-break:break-word}'
    +'.rf-tag{font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px;white-space:nowrap}'
    +'.rf-tag.pr{background:rgba(255,149,0,.16);color:#c96a00}'
    +'.rf-tag.jo{background:rgba(0,122,255,.15);color:var(--ac,#007aff)}'
    +'.rf-tag.st{background:rgba(128,128,128,.15);color:var(--sub,#666)}'
    +'.rf-meta{font-size:12px;color:var(--sub,#666);line-height:1.45}'
    +'.rf-moves{display:flex;flex-wrap:wrap;gap:5px}'
    +'.rf-mv{font-size:11.5px;font-weight:600;padding:3px 8px;border-radius:8px;background:var(--lg-surface-thin,rgba(128,128,128,.12));color:var(--fg,#111)}'
    +'.rf-act{display:flex;gap:7px;flex-wrap:wrap;margin-top:2px}'
    +'.rf-btn{border:0;border-radius:999px;padding:7px 13px;font-size:12px;font-weight:700;cursor:pointer;background:var(--lg-surface-thin,rgba(128,128,128,.15));color:var(--fg,#111)}'
    +'.rf-btn.pri{background:var(--ac,#007aff);color:#fff}'
    +'.rf-empty{text-align:center;color:var(--sub,#666);font-size:13px;padding:26px 12px;line-height:1.6}';
  document.head.appendChild(css);

  /* Position key: board + side + hands (ignores move number for transposition matching) */
  function posKey(st){
    if(!st||typeof toSfen!=='function')return '';
    try{
      const parts=String(toSfen(st,1)).trim().split(/\s+/);
      return parts.length>=3?parts[0]+' '+parts[1]+' '+parts[2]:'';
    }catch(e){return ''}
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

  function cloneSubtree(n,par,note){
    const c={m:n.m?{...n.m}:undefined,lab:n.lab,c:n.c||'',ch:[],par:par};
    if(note&&!c.c)c.c=note;
    if(n.ax)c.ax=true;
    if(n.an)try{c.an=JSON.parse(JSON.stringify(n.an))}catch(e){}
    (n.ch||[]).forEach(k=>{if(k&&!k.sg)c.ch.push(cloneSubtree(k,c,''))});
    return c;
  }

  function saveTarget(base){
    try{
      if(typeof touch==='function')touch(base);
      else if(typeof saveGame==='function')saveGame(base);
      cache.delete(base.id);
    }catch(e){}
  }

  function mergeChildInto(base,basePath,srcChild,srcGameTitle){
    try{
      if(typeof relink==='function')relink(base.root,null);
      const bNode=nodeAtPath(base.root,basePath);
      if(!bNode||!srcChild)return null;
      const exists=(bNode.ch||[]).find(c=>c&&!c.sg&&c.lab===srcChild.lab);
      if(exists)return exists;
      const note=srcGameTitle?'実戦: '+srcGameTitle:'';
      const added=cloneSubtree(srcChild,bNode,note);
      bNode.ch.push(added);
      saveTarget(base);
      return added;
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

  /* Auto-match a game's mainline against all study (non-practice) games via transposition-aware position keys */
  function autoMatchStudyGames(srcGame){
    if(!srcGame||!srcGame.root)return[];
    try{
      if(typeof relink==='function')relink(srcGame.root,null);
      if(!srcGame.root.st&&typeof init==='function')srcGame.root.st=init();
    }catch(e){}
    const line=[];
    let n=srcGame.root,d=0;
    while(n){
      let st=null;
      try{st=typeof getSt==='function'?getSt(n):n.st}catch(e){}
      const k=d>=1?posKey(st):'';
      const next=(n.ch||[]).find(c=>c&&!c.sg)||null;
      line.push({node:n,depth:d,key:k,next});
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
            baseDepth:hit.depth,
            basePath:hit.path,
            nextNode:item.next,
            nextLab:nextLab,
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

  function openRefModal(defaultTab,targetGame){
    closeModal();
    const cg=targetGame||(typeof g!=='undefined'?g:null);
    if(!cg){if(typeof toast==='function')toast('棋譜を開いてください');return}
    const cn=(targetGame&&targetGame!==g)?null:(typeof cur!=='undefined'?cur:null);
    let activeTab=defaultTab||'pos';
    if(!cn)activeTab='match';

    const ov=document.createElement('div');
    ov.id='rf-ov';
    ov.onclick=e=>{if(e.target===ov)closeModal()};
    ov.innerHTML='<div id="rf-box">'
      +'<div id="rf-hd"><h3>局面参照・研究照合</h3><button type="button" id="rf-x" aria-label="閉じる">✕</button></div>'
      +'<div id="rf-tabs">'
      +(cn?'<button type="button" data-t="pos">この局面の参照</button>':'')
      +'<button type="button" data-t="match">研究棋譜と照合</button>'
      +'</div><div id="rf-bd"></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('#rf-x').onclick=closeModal;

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

          /* If target is a study game and current game has an unrecorded next move, offer 1-tap merge */
          if(h.game.kind!=='practice'&&curNexts.length){
            const missing=curNexts.find(c=>m.nexts.indexOf(c.lab)<0);
            if(missing){
              const mgBtn=document.createElement('button');
              mgBtn.type='button';
              mgBtn.className='rf-btn';
              mgBtn.textContent='「'+missing.lab+'」以降を取込';
              mgBtn.onclick=()=>{
                const added=mergeChildInto(h.game,m.path,missing,cg.title);
                if(added){
                  if(typeof toast==='function')toast('研究棋譜に取り込みました');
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
        let status='';
        if(!item.nextNode){
          status='最終手（'+item.srcDepth+'手目）まで研究棋譜に含まれています。';
        }else if(item.already){
          status=item.srcDepth+'手目まで一致（次の「'+item.nextLab+'」も登録済み）';
        }else{
          status=item.srcDepth+'手目まで一致'+trNote+' → 次の <b>'+esc(item.nextLab)+'</b> から初見の変化';
        }
        card.innerHTML='<div class="rf-top">'+tagHtml(item.base)+'<div class="rf-ti">'+esc(item.base.title||'(無題)')+'</div></div>'
          +'<div class="rf-meta">'+status+'</div>'
          +'<div class="rf-act"></div>';
        const act=card.querySelector('.rf-act');

        if(item.nextNode&&!item.already){
          const addBtn=document.createElement('button');
          addBtn.type='button';
          addBtn.className='rf-btn pri';
          addBtn.textContent='「'+item.nextLab+'」以降を取り込む';
          addBtn.onclick=()=>{
            const added=mergeChildInto(item.base,item.basePath,item.nextNode,cg.title);
            if(added){
              if(typeof toast==='function')toast('研究棋譜に取り込みました');
              const bNode=nodeAtPath(item.base.root,item.basePath);
              const idx=bNode&&bNode.ch?bNode.ch.indexOf(added):-1;
              const destPath=idx>=0?item.basePath.concat([idx]):item.basePath;
              act.innerHTML='';
              const openBtn=document.createElement('button');
              openBtn.type='button';
              openBtn.className='rf-btn pri';
              openBtn.textContent='取り込んだ研究棋譜を開く';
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
  function syncBtn(){
    const ref=document.getElementById('lp-play')||document.getElementById('lp-eng')||document.getElementById('cs')||document.getElementById('mn');
    if(ref&&ref.parentNode===hd){
      if(btn.nextSibling!==ref||btn.parentNode!==hd)hd.insertBefore(btn,ref);
    }else if(!btn.parentNode){
      hd.appendChild(btn);
    }
    let v='home';
    try{v=view}catch(e){}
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

  syncBtn();
  setInterval(syncBtn,500);
})();
