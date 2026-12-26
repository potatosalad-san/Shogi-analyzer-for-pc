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
    +'#rt .tabs{display:flex!important}'
    +'#rt.cmp-on > :not(.tabs):not(#cmp-pane){display:none!important}'
    +'#rt.cmp-on #cmp-pane{display:flex!important}'
    +'#rt:not(.cmp-on) #cmp-pane{display:none!important}'
    +'#cmp-pane{flex:1;min-height:0;overflow:auto;padding:10px;flex-direction:column;gap:8px;font-size:13px}'
    +'.cmp-ctl{display:flex;flex-wrap:wrap;gap:6px;align-items:center}'
    +'.cmp-ctl select{flex:1;min-width:140px;padding:6px 10px;border-radius:999px;border:1px solid var(--lg-border);background:var(--lg-surface-strong);color:var(--fg);font:inherit;outline:none}'
    +'.cmp-side{display:inline-flex;border-radius:999px;border:1px solid var(--lg-border);background:var(--lg-surface-thin);padding:2px;gap:2px}'
    +'.cmp-side button{border:0;background:transparent;color:var(--sub);padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;cursor:pointer}'
    +'.cmp-side button.on{background:var(--lg-surface-strong);color:var(--fg);box-shadow:var(--lg-shadow-sm)}'
    +'.cmp-banner{border-radius:14px;padding:10px 12px;border:1px solid var(--lg-border);line-height:1.5}'
    +'.cmp-banner.red{background:rgba(229,57,53,0.12);border-color:rgba(229,57,53,0.45)}'
    +'.cmp-banner.blue{background:rgba(30,136,229,0.12);border-color:rgba(30,136,229,0.45)}'
    +'.cmp-banner.ok{background:rgba(34,181,126,0.12);border-color:rgba(34,181,126,0.45)}'
    +'.cmp-list{display:flex;flex-direction:column;gap:3px}'
    +'.cmp-mv{display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:10px;cursor:pointer;border:1px solid transparent;transition:background .15s ease}'
    +'.cmp-mv:hover{background:var(--sel)}'
    +'.cmp-mv.red{background:rgba(229,57,53,0.12);border-color:rgba(229,57,53,0.32)}'
    +'.cmp-mv.blue{background:rgba(30,136,229,0.12);border-color:rgba(30,136,229,0.32)}'
    +'.cmp-mv.cu{outline:2px solid var(--ac);font-weight:700}'
    +'.cmp-badge{font-size:11px;font-weight:700;padding:1px 7px;border-radius:999px;margin-left:auto;white-space:nowrap}'
    +'.cmp-badge.red{background:#e53935;color:#fff}'
    +'.cmp-badge.blue{background:#1e88e5;color:#fff}';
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

  /* --- 定跡と比べるタブ --- */
  let cmpActive=false,cmpBaseId='',lastKey='';

  function getJosekiList(){
    if(typeof G==='undefined'||!Array.isArray(G)||typeof g==='undefined'||!g)return[];
    return G.filter(x=>x!==g&&x.kind!=='practice').sort((a,b)=>{
      const aj=a.kind==='joseki'?1:0,bj=b.kind==='joseki'?1:0;
      if(aj!==bj)return bj-aj;
      return (b.t||0)-(a.t||0);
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
  }

  function renderCmp(force){
    const pane=document.getElementById('cmp-pane');
    if(!pane||!cmpActive||typeof g==='undefined'||!g)return;
    const key=(g.id||g.title)+'|'+(g.me??0)+'|'+cmpBaseId+'|'+(typeof cur!=='undefined'&&cur?cur.lab:'')+'|'+(typeof G!=='undefined'?G.length:0);
    if(!force&&key===lastKey)return;
    lastKey=key;

    const list=getJosekiList();
    if(!list.length){
      pane.innerHTML='<div class="cmp-banner">比較できる定跡・研究棋譜がありません。<br>ホームから定跡用の棋譜を作成すると、実戦と比べて間違い（赤）や相手の新しい変化（青）を確認できます。</div>';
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
      btn.textContent=s===0?'自分:先手':'自分:後手';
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
      banner.textContent='最後まで「'+base.title+'」と完全に一致しています。';
    }else if(!isOppNew){
      banner.className='cmp-banner red';
      banner.innerHTML='<b>'+(divIdx+1)+'手目で定跡から外れました（自分の間違い）</b>'
        +(josekiAns.length?'<div style="margin-top:4px">定跡の手：<b>'+josekiAns.join(' / ')+'</b></div>':'');
    }else{
      banner.className='cmp-banner blue';
      const remain=ml.length-divIdx;
      banner.innerHTML='<b>'+(divIdx+1)+'手目で相手が新しい変化を指しました</b><div style="margin-top:4px;font-size:12px;color:var(--sub)">青色の部分（'+(divIdx+1)+'手目以降・全'+remain+'手）を定跡に追加できます。</div>';
      const addBtn=document.createElement('button');
      addBtn.type='button';
      addBtn.className='ab';
      addBtn.style.marginTop='8px';
      addBtn.textContent='青い部分を「'+base.title+'」に追加する';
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
      banner.appendChild(addBtn);
    }
    pane.appendChild(banner);

    const mlBox=document.createElement('div');
    mlBox.className='cmp-list';
    ml.forEach((n,i)=>{
      const row=document.createElement('div');
      let cls='cmp-mv';
      if(divIdx>=0&&i>=divIdx)cls+=isOppNew?' blue':' red';
      if(typeof cur!=='undefined'&&cur===n)cls+=' cu';
      row.className=cls;
      const num=document.createElement('span');
      num.textContent=(i+1)+'. '+n.lab;
      row.appendChild(num);
      if(i===divIdx){
        const bd=document.createElement('span');
        bd.className='cmp-badge '+(isOppNew?'blue':'red');
        bd.textContent=isOppNew?'新しい変化':(josekiAns.length?'定跡: '+josekiAns[0]:'定跡外');
        row.appendChild(bd);
      }
      row.onclick=()=>{
        if(typeof cur!=='undefined'){cur=n}
        if(typeof rGame==='function')rGame();
        renderCmp(true);
      };
      mlBox.appendChild(row);
    });
    pane.appendChild(mlBox);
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
      tc.textContent='定跡と比べる';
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
