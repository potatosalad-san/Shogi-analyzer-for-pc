try{const s=document.createElement('script');s.src='assets/plan.js';s.defer=true;document.head.appendChild(s)}catch(x){}
try{const s=document.createElement('script');s.src='assets/kifu-fix.js';s.defer=true;document.head.appendChild(s)}catch(x){}
/* UI tweaks: My Layout controls moved to settings, duplicate comment tab removed, single engine entry point */
(function(){
  try{
    if(typeof sg==='undefined'&&typeof sgRoot==='function'){
      Object.defineProperty(window,'sg',{configurable:true,get:function(){try{return sgRoot()}catch(e){return null}}});
    }
  }catch(e){}

  const st=document.createElement('style');
  st.textContent='#lp-bar .lp-blab,#lp-sel,#lp-save,#lp-rst,#stai{display:none!important}'
    +'#lp-bar:not(:has(.lp-add-btn)){display:none!important}'
    +'@media not all and (min-width:820px) and (min-height:560px) and (orientation:landscape){#mylayout-card{display:none!important}}'
    +'.sh label.ab,.sh label.ab.sm,#evw label.ab.sm{display:inline-flex!important;align-items:center!important;justify-content:center!important;width:auto!important;padding:7px 14px!important;margin:0!important;border-radius:999px!important;font-size:12px!important;font-weight:600!important;line-height:1.2!important;min-height:32px!important;white-space:nowrap!important;background:var(--lg-surface-strong)!important;border:1px solid var(--lg-border)!important;box-shadow:var(--lg-shadow-sm)!important;cursor:pointer!important}'
    +'#rt .tabs{display:flex!important}'
    +'#rt .tabs div{white-space:nowrap;font-size:12px;padding:7px 4px}'
    +'#rt.cmp-on > :not(.tabs):not(#cmp-pane){display:none!important}'
    +'#rt.cmp-on #cmp-pane{display:flex!important}'
    +'#rt:not(.cmp-on) #cmp-pane{display:none!important}'
    +'#cmp-pane{flex:1;min-height:0;overflow:auto;padding:8px;flex-direction:column;gap:6px;font-size:12.5px}'
    +'.cmp-ctl{display:flex;flex-direction:column;gap:6px}'
    +'.cmp-ctl select{width:100%;padding:6px 10px;border-radius:999px;border:1px solid var(--lg-border);background:var(--lg-surface-strong);color:var(--fg);font:inherit;outline:none}'
    +'.cmp-side{display:flex;border-radius:999px;border:1px solid var(--lg-border);background:var(--lg-surface-thin);padding:2px;gap:2px}'
    +'.cmp-side button{flex:1;border:0;background:transparent;color:var(--sub);padding:4px 8px;border-radius:999px;font-size:11.5px;font-weight:600;cursor:pointer;white-space:nowrap}'
    +'.cmp-side button.on{background:var(--lg-surface-strong);color:var(--fg);box-shadow:var(--lg-shadow-sm)}'
    +'.cmp-banner{border-radius:14px;padding:8px 10px;border:1px solid var(--lg-border);line-height:1.45}'
    +'.cmp-banner.red{background:rgba(229,57,53,0.12);border-color:rgba(229,57,53,0.45)}'
    +'.cmp-banner.blue{background:rgba(30,136,229,0.12);border-color:rgba(30,136,229,0.45)}'
    +'.cmp-banner.ok{background:rgba(34,181,126,0.12);border-color:rgba(34,181,126,0.45)}'
    +'.cmp-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}'
    +'.cmp-acts .ab{margin:0;padding:5px 10px;font-size:11.5px}'
    +'#ml .mv.cmp-ml-red{background:rgba(229,57,53,0.14)!important;border-color:rgba(229,57,53,0.38)!important}'
    +'#ml .mv.cmp-ml-blue{background:rgba(30,136,229,0.14)!important;border-color:rgba(30,136,229,0.38)!important}';
  document.head.appendChild(st);

  const say=m=>{if(typeof toast==='function')toast(m)};
  const findFold=()=>[...document.querySelectorAll('details.an-fold')].find(d=>/エンジン・評価関数|エンジンの選択/.test(d.textContent.slice(0,40)));

  function openSearch(){
    if(typeof aiDlg==='function'){aiDlg();return}
    say('探索の設定を開けませんでした');
  }
  function openSelect(){
    const gm=document.getElementById('game');
    if(!gm||!gm.classList.contains('on')){say('棋譜を開くとエンジンを選べます');return}
    const show=()=>{
      const d=findFold();
      if(!d){say('エンジンの選択欄が見つかりません');return}
      d.open=true;
      d.scrollIntoView({block:'center',behavior:'smooth'});
      d.style.transition='box-shadow .3s';
      d.style.boxShadow='0 0 0 3px var(--ac)';
      setTimeout(()=>{d.style.boxShadow=''},1400);
    };
    let d=findFold();
    if(!d||!d.offsetParent){
      const hid=[...document.querySelectorAll('.lp-add-btn')].find(x=>x.textContent.includes('解析一覧'));
      if(hid)hid.click();
      const am=[...document.querySelectorAll('#ctl button')].find(x=>x.textContent.trim()==='解析');
      if(am&&!gm.classList.contains('am'))am.click();
      setTimeout(show,180);
    }else show();
  }
  function bindHeader(){
    const b=document.getElementById('lp-eng');
    if(!b||b.dataset.tw)return;
    b.dataset.tw='1';
    b.onclick=()=>{
      if(typeof sheet==='function'){
        sheet([['エンジンの選択',openSelect],['探索の設定（時間・深さ・スレッド・ハッシュ）',openSearch]]);
      }else openSearch();
    };
  }
  function ensureReset(){
    const card=document.getElementById('mylayout-card');
    if(!card||card.querySelector('#ml-reset'))return;
    const row=card.querySelector('.ml-save-row');
    if(!row)return;
    const b=document.createElement('button');
    b.type='button';b.id='ml-reset';b.className='ab sm';
    b.textContent='配置を標準に戻す';
    b.onclick=()=>{
      const r=document.getElementById('lp-rst');
      if(r)r.click();
      say('配置を標準に戻しました');
    };
    row.appendChild(b);
  }

  /* --- 定跡比較タブ --- */
  let cmpActive=false,cmpBaseId='',lastKey='',cmpDivIdx=-1,cmpIsOpp=false;

  function getJosekiList(){
    if(typeof G==='undefined'||!Array.isArray(G)||typeof g==='undefined'||!g)return[];
    return G.filter(x=>x!==g&&x.kind!=='practice').sort((a,b)=>{
      const aj=a.kind==='joseki'?1:0,bj=b.kind==='joseki'?1:0;
      if(aj!==bj)return bj-aj;
      return (b.t||0)-(a.t||0);
    });
  }

  function applyMlHighlight(){
    const rows=document.querySelectorAll('#ml .mv');
    rows.forEach(r=>{
      r.classList.remove('cmp-ml-red','cmp-ml-blue');
      if(!cmpActive||cmpDivIdx<0)return;
      const m=r.textContent.trim().match(/^(\d+)\./);
      if(!m)return;
      const idx=parseInt(m[1],10)-1;
      if(idx>=cmpDivIdx){
        r.classList.add(cmpIsOpp?'cmp-ml-blue':'cmp-ml-red');
      }
    });
  }

  function showCmpTab(on){
    cmpActive=on;
    const rt=document.getElementById('rt');
    const t1=document.getElementById('t1'),tc=document.getElementById('t-cmp');
    if(!rt||!tc)return;
    rt.classList.toggle('cmp-on',on);
    if(t1)t1.classList.toggle('a',!on);
    tc.classList.toggle('a',on);
    if(on)renderCmp(true);
    else{cmpDivIdx=-1;applyMlHighlight()}
  }

  function renderCmp(force){
    const pane=document.getElementById('cmp-pane');
    if(!pane||!cmpActive||typeof g==='undefined'||!g)return;
    const key=(g.id||g.title)+'|'+(g.me??0)+'|'+cmpBaseId+'|'+(typeof cur!=='undefined'&&cur?cur.lab:'')+'|'+(typeof G!=='undefined'?G.length:0);
    if(!force&&key===lastKey){applyMlHighlight();return}
    lastKey=key;

    const list=getJosekiList();
    if(!list.length){
      cmpDivIdx=-1;applyMlHighlight();
      pane.innerHTML='<div class="cmp-banner">比較できる定跡棋譜がありません。ホームから定跡を作成すると比べられます。</div>';
      return;
    }
    let base=list.find(x=>(x.id||x.title)===cmpBaseId)||list[0];
    cmpBaseId=base.id||base.title;
    const me=g.me===1?1:0;

    if(typeof relink==='function'){relink(g.root,null);relink(base.root,null)}
    if(typeof init==='function'){g.root.st=g.root.st||init();base.root.st=base.root.st||init()}

    const ml=[];
    for(let n=g.root.ch.find(c=>!c.sg);n;n=n.ch.find(c=>!c.sg))ml.push(n);

    let bNode=base.root,divIdx=-1;
    for(let i=0;i<ml.length;i++){
      const k=bNode.ch.find(c=>!c.sg&&c.lab===ml[i].lab);
      if(!k){divIdx=i;break}
      bNode=k;
    }

    let isOppNew=false,josekiAns=[];
    if(divIdx>=0){
      const dNode=ml[divIdx];
      const sd=typeof getSt==='function'?getSt(dNode.par).side:(divIdx%2);
      isOppNew=(sd!==me);
      josekiAns=bNode.ch.filter(c=>!c.sg).map(c=>c.lab);
    }

    cmpDivIdx=divIdx;
    cmpIsOpp=isOppNew;
    applyMlHighlight();

    pane.innerHTML='';

    const ctl=document.createElement('div');
    ctl.className='cmp-ctl';
    const sel=document.createElement('select');
    list.forEach(x=>{
      const opt=document.createElement('option');
      const id=x.id||x.title;
      opt.value=id;
      opt.textContent=(x.kind==='joseki'?'[定跡] ':'')+x.title;
      if(id===cmpBaseId)opt.selected=true;
      sel.appendChild(opt);
    });
    sel.onchange=()=>{cmpBaseId=sel.value;renderCmp(true)};

    const side=document.createElement('div');
    side.className='cmp-side';
    [0,1].forEach(s=>{
      const btn=document.createElement('button');
      btn.type='button';
      btn.textContent=s===0?'先手':'後手';
      if(me===s)btn.className='on';
      btn.onclick=()=>{
        g.me=s;
        if(typeof saveGame==='function')saveGame(g);
        renderCmp(true);
      };
      side.appendChild(btn);
    });
    ctl.append(sel,side);
    pane.appendChild(ctl);

    const banner=document.createElement('div');
    if(divIdx<0){
      banner.className='cmp-banner ok';
      banner.textContent='最後まで定跡と一致しています。';
    }else if(!isOppNew){
      banner.className='cmp-banner red';
      banner.innerHTML='<b>'+(divIdx+1)+'手目：自分の間違い（赤）</b>'
        +(josekiAns.length?'<div style="margin-top:3px">定跡：<b>'+josekiAns.join(' / ')+'</b></div>':'');
      const acts=document.createElement('div');
      acts.className='cmp-acts';
      const jmp=document.createElement('button');
      jmp.type='button';jmp.className='ab';
      jmp.textContent=(divIdx+1)+'手目へ移動';
      jmp.onclick=()=>{if(typeof cur!=='undefined'){cur=ml[divIdx]}if(typeof rGame==='function')rGame();renderCmp(true)};
      acts.appendChild(jmp);
      banner.appendChild(acts);
    }else{
      banner.className='cmp-banner blue';
      const remain=ml.length-divIdx;
      banner.innerHTML='<b>'+(divIdx+1)+'手目：相手の新変化（青）</b><div style="margin-top:3px;font-size:11.5px;color:var(--sub)">'+(divIdx+1)+'手目以降（全'+remain+'手）を定跡に追加できます。</div>';
      const acts=document.createElement('div');
      acts.className='cmp-acts';
      const addBtn=document.createElement('button');
      addBtn.type='button';addBtn.className='ab';
      addBtn.textContent='定跡に追加';
      addBtn.onclick=()=>{
        const doAdd=()=>{
          if(typeof copyTree!=='function')return;
          const c=copyTree(ml[divIdx],bNode);
          c.nw=true;
          c.c=(c.c?c.c+'\n':'')+'実戦「'+g.title+'」で相手が指した新しい変化（'+(divIdx+1)+'手目）';
          bNode.ch.push(c);
          if(typeof hpush==='function')hpush({t:'add',p:bNode,n:c,i:bNode.ch.length-1,gm:base});
          if(typeof saveGame==='function')saveGame(base);
          say('「'+base.title+'」に新しい変化を追加しました');
          renderCmp(true);
        };
        if(typeof sheet==='function'){
          sheet([
            ['「'+base.title+'」に'+(divIdx+1)+'手目 '+ml[divIdx].lab+' 以降を追加しますか？',()=>{}],
            ['追加する',doAdd],
            ['やめる',()=>{}]
          ]);
        }else doAdd();
      };
      const jmp=document.createElement('button');
      jmp.type='button';jmp.className='ab';
      jmp.textContent=(divIdx+1)+'手目へ移動';
      jmp.onclick=()=>{if(typeof cur!=='undefined'){cur=ml[divIdx]}if(typeof rGame==='function')rGame();renderCmp(true)};
      acts.append(addBtn,jmp);
      banner.appendChild(acts);
    }
    pane.appendChild(banner);
  }

  function ensureCmpUI(){
    const rt=document.getElementById('rt');
    if(!rt)return;
    let tabs=rt.querySelector('.tabs');
    if(!tabs){
      tabs=document.createElement('div');
      tabs.className='tabs';
      const t1=document.createElement('div');
      t1.id='t1';t1.className='a';t1.textContent='コメント';
      tabs.appendChild(t1);
      rt.prepend(tabs);
    }
    const t1=tabs.querySelector('#t1')||tabs.firstElementChild;
    if(!document.getElementById('t-cmp')){
      const tc=document.createElement('div');
      tc.id='t-cmp';
      tc.textContent='定跡比較';
      tabs.appendChild(tc);

      const pane=document.createElement('div');
      pane.id='cmp-pane';
      rt.appendChild(pane);

      if(t1)t1.addEventListener('click',()=>showCmpTab(false));
      tc.addEventListener('click',()=>showCmpTab(true));

      const ba=document.getElementById('ba');
      if(ba)ba.addEventListener('click',()=>showCmpTab(false));
    }
    const anc=document.getElementById('anc');
    if(anc&&!document.getElementById('an-review-btn')&&typeof reviewDlg==='function'){
      const b=document.createElement('button');
      b.type='button';
      b.id='an-review-btn';
      b.className='ab';
      b.textContent='悪手まとめ（AI）';
      b.onclick=()=>reviewDlg();
      anc.appendChild(b);
    }
    if(cmpActive)renderCmp(false);
  }

  function fix(){
    bindHeader();
    ensureReset();
    ensureCmpUI();
    document.querySelectorAll('details.an-fold summary span:first-child').forEach(s=>{
      if(s.textContent.includes('エンジン・評価関数の選択'))s.textContent=s.textContent.replace('エンジン・評価関数の選択','エンジンの選択');
    });
    document.querySelectorAll('.ov .sh > div:first-child').forEach(d=>{
      if(d.textContent.trim()==='エンジン設定')d.textContent='探索の設定';
    });
    document.querySelectorAll('.ov .sh div').forEach(d=>{
      const t=d.textContent.trim();
      if(!d.children.length&&t==='エンジン設定'&&d.parentNode.firstElementChild!==d)d.style.display='none';
      if(!d.children.length&&(t==='実戦の振り返り（ミス一覧）'||t==='研究棋譜に取り込む（初見の変化）'))d.style.display='none';
    });
  }
  let pending=false;
  const schedule=()=>{
    if(pending)return;
    pending=true;
    requestAnimationFrame(()=>{pending=false;fix()});
  };
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,characterData:true});
  fix();
})();
