/* Shogi Analyzer PC Custom Layout, Resize & My Layout Manager */
(function(){
  // index.html's rAnr() uses an undeclared variable `sg` and has no suggestion card.
  // Neutralize `sg` and render the accept/discard card here.
  try{
    if(typeof sg==='undefined'&&typeof rAnr==='function'&&typeof sgRoot==='function'){
      Object.defineProperty(window,'sg',{configurable:true,get:function(){return null}});
      const origAnr=rAnr;
      window.rAnr=function(){
        const r=origAnr.apply(this,arguments);
        try{
          const e=document.getElementById('anr'),root=sgRoot();
          if(e&&root&&!e.querySelector('#sg1')){
            const d=document.createElement('div');
            d.className='card sgc';
            d.innerHTML='<b>解析の提案</b>：エンジンの読み筋を緑の分岐として追加しています。<div style="margin-top:6px"><button class="ab" id="sg1">採用</button><button class="ab" id="sg2">破棄</button></div>';
            e.insertBefore(d,e.firstChild);
            d.querySelector('#sg1').onclick=()=>sgAccept(root);
            d.querySelector('#sg2').onclick=()=>sgDrop(root);
          }
        }catch(x){}
        return r;
      };
    }
  }catch(x){}

  // Game-screen menu: drop kind/folder/trash items; settings from the game menu show only the judgement card.
  try{
    let jd=false;
    const jcss=document.createElement('style');
    jcss.textContent='body.kl-jd-only #stpane .st-card:not(.kl-jd){display:none!important}body.kl-jd-only #st-ctl{display:none!important}';
    document.head.appendChild(jcss);
    const mark=()=>{
      const p=document.getElementById('stpane');
      if(!p)return;
      [].slice.call(p.children).forEach(c=>{
        if(c.classList&&c.classList.contains('st-card')&&/手の判定/.test((c.textContent||'').slice(0,40)))c.classList.add('kl-jd');
      });
      if(jd){const k=p.querySelector('.kl-jd');if(k)k.classList.remove('kl-fold')}
    };
    const applyJd=()=>{document.body.classList.toggle('kl-jd-only',jd);mark()};
    const sp=document.getElementById('stpane');
    if(sp)new MutationObserver(mark).observe(sp,{childList:true});
    if(typeof setDlg==='function'){
      const oSet=setDlg;
      window.setDlg=function(){jd=true;applyJd();const r=oSet.apply(this,arguments);applyJd();return r};
    }
    if(typeof sheet==='function'){
      const oSheet=sheet;
      window.sheet=function(items){
        try{
          if(Array.isArray(items)&&typeof view!=='undefined'&&view==='game'
            &&items.some(i=>i&&String(i[0]).indexOf('設定（')===0)
            &&items.some(i=>i&&i[0]==='ごみ箱へ移動')){
            items=items.filter(i=>!/^(区分|フォルダへ|ごみ箱へ)/.test(String(i[0])))
              .map(i=>String(i[0]).indexOf('設定（')===0?['設定（手の判定）',i[1],i[2]]:i);
          }
        }catch(x){}
        return oSheet.call(this,items);
      };
    }
    document.addEventListener('click',e=>{
      if(!e.isTrusted||!jd)return;
      if(e.target.closest&&e.target.closest('#stok,#stbk,#bk,#homeTabs .pill,#mn,#fab')){
        setTimeout(()=>{jd=false;applyJd()},0);
      }
    },true);
    mark();
  }catch(x){}

  const KEY='kl_layout_v1';
  const SAVED_KEY='kl_layouts_v1';
  const MQ=window.matchMedia('(min-width:820px) and (min-height:560px) and (orientation:landscape)');
  const def=()=>({colBd:null,colMl:220,hBd:null,hAng:135,hCm:110,angDock:'rt',cmDock:'rt',bdSide:'left',hide:{ml:false,cm:false,ang:false,anr:false}});
  let cfg=def();
  try{
    const d=JSON.parse(localStorage.getItem(KEY)||'{}');
    cfg=Object.assign(def(),d);
    cfg.hide=Object.assign({ml:false,cm:false,ang:false,anr:false},d.hide||{});
  }catch(e){}
  const saveCfg=()=>{try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}};

  const loadSaved=()=>{try{const a=JSON.parse(localStorage.getItem(SAVED_KEY)||'[]');return Array.isArray(a)?a.slice(0,3):[]}catch(e){return[]}};
  const writeSaved=a=>{try{localStorage.setItem(SAVED_KEY,JSON.stringify(a.slice(0,3)))}catch(e){}};
  let activeId='';

  const $=s=>document.querySelector(s);
  const game=$('#game'),bw=$('#bw'),bd=$('#bd'),mid=$('#mid'),ml=$('#ml'),rt=$('#rt'),an=$('#an'),ang=$('#ang'),cm=$('#cm'),anr=$('#anr');
  if(!game||!bw||!mid||!ml||!rt||!an||!ang||!cm||!anr)return;

  // Board on the right side (PC landscape grid mirrored)
  const sideCss=document.createElement('style');
  sideCss.textContent='@media(min-width:820px) and (min-height:560px) and (orientation:landscape){'
    +'#game.on.bd-right{grid-template-columns:minmax(0,1fr) 10px var(--col-bd,clamp(400px,46vw,620px));grid-template-areas:"bar bar bar" "mid rsz1 bw" "mid rsz1 dock" "mid rsz1 ctl" "mid rsz1 fill"}'
    +'#game.am.bd-right{grid-template-columns:minmax(0,1fr) 10px var(--col-bd,clamp(380px,42vw,600px))}'
    +'}';
  document.head.appendChild(sideCss);

  // Top My Layout bar inside #game
  const bar=document.createElement('div');
  bar.id='lp-bar';
  bar.innerHTML=''
    +'<span class="lp-blab">My Layout</span>'
    +'<select id="lp-sel" title="レイアウトを選択"></select>'
    +'<button type="button" class="ab sm" id="lp-save">このレイアウトを保存</button>'
    +'<button type="button" class="ab sm" id="lp-rst">配置を戻す</button>'
    +'<span id="lp-restore"></span>';
  game.insertBefore(bar,game.firstChild);

  // Left-bottom dock (under board)
  const dockBw=document.createElement('div');
  dockBw.id='dock-bw';
  dockBw.className='dock-zone';
  dockBw.dataset.dock='bw';
  game.appendChild(dockBw);

  // Panel headers (header bar is draggable via pointer events + close button)
  let hCol1=null;
  function mkPanel(id,title,el,key,canDrag){
    const w=document.createElement('div');
    w.className='lp-wrap';
    w.id=id;
    const h=document.createElement('div');
    h.className='lp-head';
    if(canDrag)h.title='見出しをドラッグして移動（盤面の下 / 右パネル）';
    h.innerHTML='<span class="lp-ttl">'+title+'</span>'
      +(canDrag?'<button type="button" class="lp-mv" title="盤面の下 / 右パネルを切替">⇄</button>':'')
      +'<button type="button" class="lp-x" title="非表示にする">✕</button>';
    el.parentNode.insertBefore(w,el);
    w.appendChild(h);
    w.appendChild(el);
    if(canDrag){
      h.style.touchAction='none';
      h.addEventListener('pointerdown',e=>{
        if(!MQ.matches||e.target.closest('button'))return;
        const sx=e.clientX,sy=e.clientY;
        let on=false;
        try{h.setPointerCapture(e.pointerId)}catch(x){}
        const zoneAt=x=>{
          const gr=game.getBoundingClientRect();
          if(cfg.bdSide==='right'){
            const edge=hCol1?hCol1.getBoundingClientRect().left:gr.left+gr.width*0.6;
            return x>edge?'bw':'rt';
          }
          const edge=hCol1?hCol1.getBoundingClientRect().right:gr.left+gr.width*0.4;
          return x<edge?'bw':'rt';
        };
        const mark=z=>{
          dockBw.classList.toggle('dock-over',z==='bw');
          rt.classList.toggle('dock-over',z==='rt');
        };
        const move=ev=>{
          if(!on){
            if(Math.abs(ev.clientX-sx)+Math.abs(ev.clientY-sy)<8)return;
            on=true;
            w.style.opacity='.55';
            document.body.classList.add('lp-dragging');
          }
          mark(zoneAt(ev.clientX));
        };
        const end=ev=>{
          h.removeEventListener('pointermove',move);
          h.removeEventListener('pointerup',end);
          h.removeEventListener('pointercancel',end);
          if(on){
            const z=ev.type==='pointercancel'?cfg[key+'Dock']:zoneAt(ev.clientX);
            w.style.opacity='';
            document.body.classList.remove('lp-dragging');
            mark(null);
            if(cfg[key+'Dock']!==z){cfg[key+'Dock']=z;saveCfg();applyLayout()}
          }
        };
        h.addEventListener('pointermove',move);
        h.addEventListener('pointerup',end);
        h.addEventListener('pointercancel',end);
      });
      h.querySelector('.lp-mv').onclick=()=>{
        cfg[key+'Dock']=cfg[key+'Dock']==='bw'?'rt':'bw';
        saveCfg();applyLayout();
      };
    }
    h.querySelector('.lp-x').onclick=()=>{
      cfg.hide[key]=true;
      saveCfg();applyLayout();
    };
    return w;
  }

  const pAng=mkPanel('lp-ang','評価値グラフ',ang,'ang',true);
  const pCm=mkPanel('lp-cm','コメント',cm,'cm',true);
  const pAnr=mkPanel('lp-anr','解析一覧',anr,'anr',false);

  // Close header inside #ml (指し手)
  const mlHead=document.createElement('div');
  mlHead.className='lp-head lp-ml-head';
  mlHead.innerHTML='<span class="lp-ttl">指し手</span><button type="button" class="lp-x" title="非表示にする">✕</button>';
  mlHead.querySelector('.lp-x').onclick=()=>{cfg.hide.ml=true;saveCfg();applyLayout()};
  ml.insertBefore(mlHead,ml.firstChild);

  // Resize handles
  function mkHandle(cls,title){
    const d=document.createElement('div');
    d.className='rsz '+cls;
    d.title=title+'（ダブルクリックで初期化）';
    return d;
  }
  hCol1=mkHandle('rsz-v rsz-col1','盤面エリアの幅を調節');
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
    const cell=bd.querySelector('.c');
    const cw=cell&&cell.clientWidth?cell.clientWidth:(bd.clientWidth?(bd.clientWidth-15)/9:0);
    if(cw>10){
      bw.style.setProperty('--cs',cw.toFixed(1)+'px');
      if(typeof drawArrows==='function')drawArrows();
    }
  }

  const PANEL_LABELS={ml:'指し手',cm:'コメント',ang:'評価値グラフ',anr:'解析一覧'};
  function renderRestoreButtons(){
    const box=$('#lp-restore');if(!box)return;
    box.innerHTML='';
    Object.keys(PANEL_LABELS).forEach(k=>{
      if(cfg.hide[k]){
        const b=document.createElement('button');
        b.type='button';b.className='ab sm lp-add-btn';
        b.textContent='＋ '+PANEL_LABELS[k];
        b.onclick=()=>{cfg.hide[k]=false;saveCfg();applyLayout()};
        box.appendChild(b);
      }
    });
  }

  function refreshSelect(){
    const sel=$('#lp-sel');if(!sel)return;
    const list=loadSaved();
    sel.innerHTML='<option value="">標準レイアウト</option>'
      +list.map(x=>'<option value="'+x.id+'"'+(x.id===activeId?' selected':'')+'>'+x.name.replace(/</g,'&lt;')+'</option>').join('');
  }

  function saveCurrentAsLayout(customName){
    const list=loadSaved();
    if(list.length>=3){
      if(typeof toast==='function')toast('My Layoutは最大3つまで登録できます（設定から削除できます）');
      else alert('My Layoutは最大3つまで登録できます');
      return false;
    }
    let name=(customName||'').trim();
    if(!name)name='レイアウト'+(list.length+1);
    const item={id:'ly'+Date.now(),name,cfg:JSON.parse(JSON.stringify(cfg))};
    list.push(item);
    writeSaved(list);
    activeId=item.id;
    refreshSelect();
    renderSettingsSection();
    if(typeof toast==='function')toast('「'+name+'」を保存しました');
    return true;
  }

  function applyLayout(){
    if(!MQ.matches){
      game.classList.remove('bd-right');
      if(pAng.parentNode!==an)an.insertBefore(pAng,an.firstChild);
      if(pCm.parentNode!==rt)rt.insertBefore(pCm,an);
      dockBw.classList.remove('has-items');
      [ml,pCm,pAng,pAnr,hCol2].forEach(el=>el.classList.remove('lp-hidden'));
      return;
    }
    game.classList.toggle('bd-right',cfg.bdSide==='right');
    // Dock placement
    if(cfg.angDock==='bw'){dockBw.appendChild(pAng)}else{an.insertBefore(pAng,an.firstChild)}
    if(cfg.cmDock==='bw'){dockBw.appendChild(pCm)}else{rt.insertBefore(pCm,an)}

    // Hide/show panels
    ml.classList.toggle('lp-hidden',!!cfg.hide.ml);
    hCol2.classList.toggle('lp-hidden',!!cfg.hide.ml);
    pCm.classList.toggle('lp-hidden',!!cfg.hide.cm);
    pAng.classList.toggle('lp-hidden',!!cfg.hide.ang);
    pAnr.classList.toggle('lp-hidden',!!cfg.hide.anr);

    const visibleInDock=[...dockBw.children].some(c=>!c.classList.contains('lp-hidden'));
    dockBw.classList.toggle('has-items',visibleInDock);

    // CSS variables
    if(cfg.colBd)game.style.setProperty('--col-bd',cfg.colBd+'px');else game.style.removeProperty('--col-bd');
    if(cfg.colMl)game.style.setProperty('--col-ml',cfg.colMl+'px');else game.style.removeProperty('--col-ml');
    if(cfg.hBd)game.style.setProperty('--h-bd',cfg.hBd+'px');else game.style.removeProperty('--h-bd');
    if(cfg.hAng)game.style.setProperty('--h-ang',cfg.hAng+'px');else game.style.removeProperty('--h-ang');
    if(cfg.hCm)game.style.setProperty('--h-cm',cfg.hCm+'px');else game.style.removeProperty('--h-cm');

    renderRestoreButtons();
    refreshSelect();
    requestAnimationFrame(()=>requestAnimationFrame(syncBoard));
  }

  // Top bar events
  $('#lp-sel').onchange=e=>{
    const id=e.target.value;
    activeId=id;
    if(!id){cfg=def()}
    else{
      const found=loadSaved().find(x=>x.id===id);
      if(found){
        cfg=Object.assign(def(),JSON.parse(JSON.stringify(found.cfg)));
        cfg.hide=Object.assign({ml:false,cm:false,ang:false,anr:false},found.cfg.hide||{});
      }
    }
    saveCfg();applyLayout();
  };
  $('#lp-rst').onclick=()=>{activeId='';cfg=def();saveCfg();applyLayout()};
  $('#lp-save').onclick=()=>{
    const list=loadSaved();
    if(list.length>=3){
      if(typeof toast==='function')toast('My Layoutは最大3つまでです（設定タブから削除できます）');
      return;
    }
    const defName='レイアウト'+(list.length+1);
    const n=prompt('レイアウト名を入力してください（空欄で「'+defName+'」）','');
    if(n===null)return;
    saveCurrentAsLayout(n);
  };

  function bindDrag(handle,axis,getStart,onMove,onReset){
    handle.addEventListener('dblclick',()=>{onReset();saveCfg();applyLayout()});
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
        saveCfg();
      };
      handle.addEventListener('pointermove',move);
      handle.addEventListener('pointerup',up);
      handle.addEventListener('pointercancel',up);
    });
  }

  let c1w=0;
  bindDrag(hCol1,'x',()=>{c1w=bw.getBoundingClientRect().width;return c1w},v=>{const w=cfg.bdSide==='right'?2*c1w-v:v;cfg.colBd=Math.max(280,Math.min(window.innerWidth-360,Math.round(w)))},()=>{cfg.colBd=null});
  bindDrag(hCol2,'x',()=>ml.getBoundingClientRect().width,v=>{cfg.colMl=Math.max(140,Math.min(420,Math.round(v)))},()=>{cfg.colMl=220});
  bindDrag(hBd,'y',()=>bd.getBoundingClientRect().height,v=>{cfg.hBd=Math.max(220,Math.min(window.innerHeight-180,Math.round(v)))},()=>{cfg.hBd=null});
  bindDrag(hAng,'y',()=>pAng.getBoundingClientRect().height,v=>{cfg.hAng=Math.max(70,Math.min(420,Math.round(v)))},()=>{cfg.hAng=135});
  bindDrag(hCm,'y',()=>pCm.getBoundingClientRect().height,v=>{cfg.hCm=Math.max(60,Math.min(420,Math.round(v)))},()=>{cfg.hCm=110});

  // Inject "My Layout" card into Settings pane (#stpane)
  function renderSettingsSection(){
    const st=$('#stpane');if(!st||!st.children.length)return;
    let card=$('#mylayout-card');
    if(!card){card=document.createElement('div');card.id='mylayout-card';card.className='st-card';st.insertBefore(card,st.firstChild)}
    const list=loadSaved();
    card.innerHTML='<div class="st-card-t">My Layout（PC横画面レイアウト・最大3件）</div>'
      +'<div class="ml-grid">'
      +'<label>盤面の位置 <select id="ml-bds"><option value="left"'+(cfg.bdSide!=='right'?' selected':'')+'>左（標準）</option><option value="right"'+(cfg.bdSide==='right'?' selected':'')+'>右</option></select></label>'
      +'<label>グラフの位置 <select id="ml-angd"><option value="rt"'+(cfg.angDock==='rt'?' selected':'')+'>右パネル</option><option value="bw"'+(cfg.angDock==='bw'?' selected':'')+'>盤面の下</option></select></label>'
      +'<label>コメントの位置 <select id="ml-cmd"><option value="rt"'+(cfg.cmDock==='rt'?' selected':'')+'>右パネル</option><option value="bw"'+(cfg.cmDock==='bw'?' selected':'')+'>盤面の下</option></select></label>'
      +'<label>指し手を表示 <input type="checkbox" id="ml-vml"'+(!cfg.hide.ml?' checked':'')+'></label>'
      +'<label>コメントを表示 <input type="checkbox" id="ml-vcm"'+(!cfg.hide.cm?' checked':'')+'></label>'
      +'<label>グラフを表示 <input type="checkbox" id="ml-vang"'+(!cfg.hide.ang?' checked':'')+'></label>'
      +'<label>解析一覧を表示 <input type="checkbox" id="ml-vanr"'+(!cfg.hide.anr?' checked':'')+'></label>'
      +'</div>'
      +'<div class="ml-save-row"><input id="ml-name" type="text" placeholder="レイアウト名（空欄でレイアウト'+(list.length+1)+'）"><button type="button" class="ab sm btn-start" id="ml-decide">決定（保存）</button></div>'
      +'<div class="ml-list">'+(list.length?list.map(x=>'<div class="ml-item"><span>'+x.name.replace(/</g,'&lt;')+'</span><div class="tr-btns"><button type="button" class="ab sm" data-ml-use="'+x.id+'">適用</button><button type="button" class="ab sm btn-stop" data-ml-del="'+x.id+'">削除</button></div></div>').join(''):'<div style="font-size:12px;color:var(--sub)">登録されたMy Layoutはありません（最大3つまで保存できます）</div>')+'</div>';

    card.querySelector('#ml-bds').onchange=e=>{
      cfg.bdSide=e.target.value==='right'?'right':'left';
      saveCfg();applyLayout();
    };
    card.querySelector('#ml-decide').onclick=()=>{
      cfg.bdSide=card.querySelector('#ml-bds').value==='right'?'right':'left';
      cfg.angDock=card.querySelector('#ml-angd').value;
      cfg.cmDock=card.querySelector('#ml-cmd').value;
      cfg.hide.ml=!card.querySelector('#ml-vml').checked;
      cfg.hide.cm=!card.querySelector('#ml-vcm').checked;
      cfg.hide.ang=!card.querySelector('#ml-vang').checked;
      cfg.hide.anr=!card.querySelector('#ml-vanr').checked;
      saveCfg();applyLayout();
      saveCurrentAsLayout(card.querySelector('#ml-name').value);
    };
    card.querySelectorAll('[data-ml-use]').forEach(b=>b.onclick=()=>{
      const found=loadSaved().find(x=>x.id===b.dataset.mlUse);
      if(found){
        activeId=found.id;
        cfg=Object.assign(def(),JSON.parse(JSON.stringify(found.cfg)));
        cfg.hide=Object.assign({ml:false,cm:false,ang:false,anr:false},found.cfg.hide||{});
        saveCfg();applyLayout();renderSettingsSection();
        if(typeof toast==='function')toast('「'+found.name+'」を適用しました');
      }
    });
    card.querySelectorAll('[data-ml-del]').forEach(b=>b.onclick=()=>{
      const next=loadSaved().filter(x=>x.id!==b.dataset.mlDel);
      writeSaved(next);
      if(activeId===b.dataset.mlDel)activeId='';
      refreshSelect();renderSettingsSection();
    });
  }

  // Observe #stpane render
  const stEl=$('#stpane');
  if(stEl){
    new MutationObserver(()=>{if(!$('#mylayout-card'))renderSettingsSection()}).observe(stEl,{childList:true});
  }

  // Observe #game visibility & #bd resize so hand pieces always match board pieces
  new MutationObserver(()=>{if(game.classList.contains('on'))requestAnimationFrame(()=>requestAnimationFrame(syncBoard))}).observe(game,{attributes:true,attributeFilter:['class']});
  if(typeof ResizeObserver!=='undefined'){new ResizeObserver(()=>syncBoard()).observe(bd)}

  // ===== 「AI設定」→「エンジン設定」へ名称変更し、ヘッダーバーへボタンを移動 =====
  (function(){
    const OLD='AI設定',NEW='エンジン設定';
    function fixText(){
      const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:n=>{
        const p=n.parentNode;
        if(!p||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName))return NodeFilter.FILTER_REJECT;
        return n.nodeValue.indexOf(OLD)>=0?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;
      }});
      const hit=[];
      while(w.nextNode())hit.push(w.currentNode);
      hit.forEach(n=>{n.nodeValue=n.nodeValue.split(' / '+OLD).join('').split(OLD).join(NEW)});
      const a=document.getElementById('aib');
      if(a&&a.style.display!=='none')a.style.display='none';
    }
    let pending=false;
    function schedule(){
      if(pending)return;
      pending=true;
      requestAnimationFrame(()=>{pending=false;fixText()});
    }

    const hd=document.querySelector('header');
    if(hd&&!document.getElementById('lp-eng')){
      const b=document.createElement('button');
      b.type='button';
      b.className='ib';
      b.id='lp-eng';
      b.textContent=NEW;
      b.style.cssText='width:auto;padding:0 12px;height:34px;font-size:12px;font-weight:600;white-space:nowrap';
      b.onclick=()=>{
        const a=document.getElementById('aib');
        if(a){a.click();return}
        const m=document.getElementById('mn');
        if(!m)return;
        m.click();
        setTimeout(()=>{
          const it=[...document.querySelectorAll('.ov .sh div')].find(d=>!d.children.length&&(d.textContent.trim()===NEW||d.textContent.trim()===OLD));
          if(it){it.click()}
          else{
            const ov=document.querySelector('.ov');
            if(ov)ov.remove();
            if(typeof toast==='function')toast('エンジン設定を開けませんでした');
          }
        },60);
      };
      const before=document.getElementById('cs');
      const ref=(before&&before.parentNode===hd)?before:document.getElementById('mn');
      if(ref&&ref.parentNode===hd)hd.insertBefore(b,ref);else hd.appendChild(b);
    }

    new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,characterData:true});
    fixText();
  })();

  MQ.addEventListener('change',applyLayout);
  window.addEventListener('resize',()=>requestAnimationFrame(syncBoard));
  applyLayout();
})();
