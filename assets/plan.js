/* SENRI Plan B (Free / Pro) gating + Firestore plan sync + Google Play Consumption-only mode */
(function(){
  'use strict';

  const APP_NAME='SENRI';

  /* Unify app display name to SENRI without touching saved localStorage keys */
  function syncAppName(){
    try{
      if(document.title&&document.title.indexOf('棋譜ラボ')>=0){
        document.title=document.title.replace(/棋譜ラボ/g,APP_NAME);
      }
      const ttl=document.getElementById('ttl');
      if(ttl&&ttl.textContent.trim()==='棋譜ラボ')ttl.textContent=APP_NAME;
    }catch(e){}
  }
  syncAppName();

  const CONFIG={
    FREE_MAX_KIFU:15,
    FREE_REF_PER_DAY:3,
    FREE_MYLAYOUT_MAX:1,
    PRICE_MONTHLY:480,
    PRICE_YEARLY:4200,
    STRIPE_MONTHLY_URL:'https://buy.stripe.com/28E9AT2CveoF32o5xJfnO00',
    STRIPE_YEARLY_URL:'https://buy.stripe.com/4gM9AT90TdkBeL64tFfnO01',
    STRIPE_PORTAL_URL:'https://billing.stripe.com/p/login/28E9AT2CveoF32o5xJfnO00'
  };

  const LS_PLAN_CACHE='kl_plan_cache_v1';
  const LS_DEV_PLAN='kl_plan_override';
  const LS_REF_DAY='kl_ref_day_count';

  function detectPlayApp(){
    try{
      const sp=new URLSearchParams(location.search);
      if(sp.get('app')==='android'||sp.get('play')==='1'){
        sessionStorage.setItem('kl_play_app','1');
        return true;
      }
      if(sp.get('app')==='web'||sp.get('play')==='0'){
        sessionStorage.removeItem('kl_play_app');
        return false;
      }
      if(sessionStorage.getItem('kl_play_app')==='1')return true;
      if(window.AndroidApp||window.SenriPlay||window.KifuLabPlay)return true;
      const ua=navigator.userAgent||'';
      if(/SenriAndroid|KifuLabAndroid/i.test(ua)||(/Android/i.test(ua)&&/;\s*wv\)/i.test(ua)))return true;
    }catch(e){}
    return false;
  }

  const IS_PLAY_APP=detectPlayApp();

  const state={
    plan:'free',
    uid:null,
    checked:false,
    proUntil:0
  };
  let currentModalReason=null;
  let unlockTimer=null;
  const MODAL_SEL='#kl-plan-ov,#senri-photo-ov,#senri-photo-loading,#senri-piece-ov';

  function setBackdropInert(on){
    ['body > header','body > main'].forEach(sel=>{
      const n=document.querySelector(sel);
      if(n)n.inert=!!on;
    });
  }

  function lockBackdrop(fullscreen){
    if(unlockTimer){clearTimeout(unlockTimer);unlockTimer=null}
    document.body.classList.add('senri-modal-open');
    if(fullscreen)document.body.classList.add('senri-fullscreen-modal');
    setBackdropInert(true);
  }

  function unlockBackdrop(){
    if(unlockTimer)clearTimeout(unlockTimer);
    unlockTimer=setTimeout(()=>{
      unlockTimer=null;
      const hasPlan=!!document.getElementById('kl-plan-ov');
      if(!hasPlan)document.body.classList.remove('senri-fullscreen-modal');
      const hasOther=hasPlan
        ||!!document.getElementById('senri-photo-ov')
        ||!!document.getElementById('senri-photo-loading')
        ||!!document.getElementById('senri-piece-ov');
      if(!hasOther){
        document.body.classList.remove('senri-modal-open');
        setBackdropInert(false);
      }
    },320);
  }

  ['click','pointerdown','touchstart'].forEach(ev=>{
    document.addEventListener(ev,e=>{
      if(!document.body.classList.contains('senri-modal-open'))return;
      if(e.target&&e.target.closest&&e.target.closest(MODAL_SEL))return;
      e.stopImmediatePropagation();
      if(e.cancelable)e.preventDefault();
    },true);
  });

  function todayKey(){
    const d=new Date();
    const y=d.getFullYear();
    const m=String(d.getMonth()+1).padStart(2,'0');
    const day=String(d.getDate()).padStart(2,'0');
    return y+'-'+m+'-'+day;
  }

  function getRefCount(){
    try{
      const o=JSON.parse(localStorage.getItem(LS_REF_DAY)||'{}');
      return o&&o.d===todayKey()?Number(o.n)||0:0;
    }catch(e){return 0}
  }

  function incRefCount(){
    const n=getRefCount()+1;
    try{localStorage.setItem(LS_REF_DAY,JSON.stringify({d:todayKey(),n}))}catch(e){}
    updateBadges();
    return n;
  }

  function activeKifuCount(){
    try{
      return Array.isArray(G)?G.filter(o=>o&&!o.del).length:0;
    }catch(e){return 0}
  }

  function getDevOverride(){
    try{
      const v=localStorage.getItem(LS_DEV_PLAN);
      if(v==='pro'||v==='free')return v;
    }catch(e){}
    return null;
  }

  function isPro(){
    const ov=getDevOverride();
    if(ov)return ov==='pro';
    if(state.plan==='pro'){
      if(!state.proUntil||state.proUntil>Date.now())return true;
    }
    return false;
  }

  function loadCache(uid){
    if(!uid)return;
    try{
      const c=JSON.parse(localStorage.getItem(LS_PLAN_CACHE)||'{}');
      if(c&&c.uid===uid){
        state.plan=c.plan==='pro'?'pro':'free';
        state.proUntil=Number(c.proUntil)||0;
      }
    }catch(e){}
  }

  function saveCache(){
    if(!state.uid)return;
    try{
      localStorage.setItem(LS_PLAN_CACHE,JSON.stringify({
        uid:state.uid,
        plan:state.plan,
        proUntil:state.proUntil,
        t:Date.now()
      }));
    }catch(e){}
  }

  function decodeJwtPayload(jwt){
    try{
      const parts=String(jwt||'').split('.');
      if(parts.length<2)return null;
      const b64=parts[1].replace(/-/g,'+').replace(/_/g,'/');
      const pad=b64+'='.repeat((4-b64.length%4)%4);
      return JSON.parse(atob(pad));
    }catch(e){return null}
  }

  /* Universal Firebase Auth reader: works with Modular SDK (v9/v10/v11) & Compat SDK */
  async function getFirebaseAuthInfo(){
    try{
      const fb=window.firebase;
      const u=fb&&fb.auth&&fb.auth().currentUser;
      if(u&&u.uid){
        let token='';
        try{token=await u.getIdToken()}catch(e){}
        const payload=decodeJwtPayload(token);
        const projectId=(payload&&payload.aud)||(fb.app&&fb.app().options&&fb.app().options.projectId)||'';
        return {uid:u.uid,token,projectId};
      }
    }catch(e){}

    /* Read from Firebase Auth IndexedDB (firebaseLocalStorageDb) */
    try{
      if(typeof indexedDB!=='undefined'){
        const authRec=await new Promise(resolve=>{
          let done=false;
          const finish=v=>{if(!done){done=true;resolve(v)}};
          try{
            const req=indexedDB.open('firebaseLocalStorageDb');
            req.onerror=()=>finish(null);
            req.onsuccess=()=>{
              const db=req.result;
              if(!db.objectStoreNames.contains('firebaseLocalStorage')){db.close();finish(null);return}
              const tx=db.transaction('firebaseLocalStorage','readonly');
              const st=tx.objectStore('firebaseLocalStorage');
              const g=st.getAll();
              g.onerror=()=>{db.close();finish(null)};
              g.onsuccess=()=>{
                const rows=g.result||[];
                db.close();
                const hit=rows.find(r=>r&&r.value&&r.value.uid);
                finish(hit?hit.value:null);
              };
            };
          }catch(e){finish(null)}
          setTimeout(()=>finish(null),2000);
        });
        if(authRec&&authRec.uid){
          const token=(authRec.stsTokenManager&&authRec.stsTokenManager.accessToken)||'';
          const payload=decodeJwtPayload(token);
          const projectId=(payload&&payload.aud)||'';
          return {uid:authRec.uid,token,projectId};
        }
      }
    }catch(e){}

    /* Fallback: localStorage firebase:authUser:* */
    try{
      for(let i=0;i<localStorage.length;i++){
        const k=localStorage.key(i);
        if(k&&k.indexOf('firebase:authUser:')===0){
          const v=JSON.parse(localStorage.getItem(k)||'null');
          if(v&&v.uid){
            const token=(v.stsTokenManager&&v.stsTokenManager.accessToken)||'';
            const payload=decodeJwtPayload(token);
            const projectId=(payload&&payload.aud)||'';
            return {uid:v.uid,token,projectId};
          }
        }
      }
    }catch(e){}

    return null;
  }

  async function refreshPlanFromFirestore(showToast){
    try{
      const auth=await getFirebaseAuthInfo();
      if(!auth||!auth.uid){
        state.uid=null;
        state.plan='free';
        state.proUntil=0;
        state.checked=true;
        updateBadges();
        if(currentModalReason&&document.getElementById('kl-plan-ov'))showLimitModal(currentModalReason);
        if(showToast&&typeof toast==='function')toast('ログインしていません（Freeプラン）');
        return;
      }
      state.uid=auth.uid;
      loadCache(auth.uid);

      const fb=window.firebase;
      if(fb&&fb.firestore){
        const snap=await fb.firestore().collection('users').doc(auth.uid).get();
        if(snap&&snap.exists){
          const d=snap.data()||{};
          const until=d.proUntil?(typeof d.proUntil.toMillis==='function'?d.proUntil.toMillis():Number(d.proUntil)||0):0;
          const active=(d.plan==='pro'||d.pro===true||d.subscriptionStatus==='active')&&(!until||until>Date.now());
          state.plan=active?'pro':'free';
          state.proUntil=until;
        }else{
          state.plan='free';
          state.proUntil=0;
        }
        saveCache();
      }else if(auth.projectId&&auth.token){
        const url='https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(auth.projectId)+'/databases/(default)/documents/users/'+encodeURIComponent(auth.uid);
        const res=await fetch(url,{headers:{Authorization:'Bearer '+auth.token}});
        if(res.status===404){
          state.plan='free';
          state.proUntil=0;
        }else if(res.ok){
          const json=await res.json();
          const f=json.fields||{};
          const planStr=f.plan&&f.plan.stringValue||'';
          const proBool=!!(f.pro&&f.pro.booleanValue);
          const subSt=f.subscriptionStatus&&f.subscriptionStatus.stringValue||'';
          const until=Number((f.proUntil&&(f.proUntil.integerValue||f.proUntil.doubleValue))||0);
          const active=(planStr==='pro'||proBool||subSt==='active')&&(!until||until>Date.now());
          state.plan=active?'pro':'free';
          state.proUntil=until;
        }else{
          throw new Error('Firestore HTTP '+res.status);
        }
        saveCache();
      }

      state.checked=true;
      updateBadges();
      if(currentModalReason&&document.getElementById('kl-plan-ov'))showLimitModal(currentModalReason);
      if(showToast&&typeof toast==='function'){
        toast(isPro()?'SENRI Proが有効です':'現在のプラン：Free');
      }
    }catch(e){
      updateBadges();
      if(showToast&&typeof toast==='function')toast('プラン状態の確認に失敗しました');
    }
  }

  /* --- Styles --- */
  const css=document.createElement('style');
  css.textContent=''
    +'body.senri-modal-open > *:not(#kl-plan-ov):not(#senri-photo-ov):not(#senri-photo-loading):not(#senri-piece-ov):not(#toast),'
    +'body.senri-modal-open > *:not(#kl-plan-ov):not(#senri-photo-ov):not(#senri-photo-loading):not(#senri-piece-ov):not(#toast) *,'
    +'body.senri-modal-open #fab,body.senri-modal-open #fabwrap,body.senri-modal-open #fabwrap *{pointer-events:none!important;user-select:none!important}'
    +'body.senri-modal-open #fabwrap{visibility:hidden!important}'
    +'body.senri-fullscreen-modal > header,body.senri-fullscreen-modal > main{visibility:hidden!important}'
    +'.kl-plan-pill{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:700;border:1px solid var(--lg-border);background:var(--lg-surface-strong);color:var(--fg);cursor:pointer;align-self:flex-start}'
    +'.kl-plan-pill.pro{background:var(--ac);color:#fff;border-color:transparent}'
    +'.kl-plan-pill.warn{border-color:#e53935;color:#e53935}'
    +'#hq .hq-meta-row{display:flex;align-items:center;justify-content:space-between;gap:8px}'
    +'#kl-plan-card .pl-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;font-size:13px;border-bottom:1px solid var(--lg-border)}'
    +'#kl-plan-card .pl-row:last-of-type{border-bottom:0}'
    +'#kl-plan-card .pl-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}'
    +'#kl-plan-ov{position:fixed;inset:0;z-index:20050;background:var(--bg,#eef4f6);color:var(--fg,#132229);display:flex;flex-direction:column;width:100vw;height:100dvh;box-sizing:border-box;overflow:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
    +'#kl-plan-hd{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;border-bottom:1px solid var(--lg-border);background:var(--lg-surface-strong);backdrop-filter:var(--lg-blur);-webkit-backdrop-filter:var(--lg-blur)}'
    +'#kl-plan-hd h3{margin:0;font-size:19px;font-weight:800;letter-spacing:.02em}'
    +'#kl-plan-x{width:40px;height:40px;border-radius:999px;border:1px solid var(--lg-border);background:var(--lg-surface);color:var(--fg);font-size:22px;line-height:1;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none}'
    +'#kl-plan-scroll{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:18px 16px 32px;box-sizing:border-box}'
    +'#kl-plan-box{width:100%;max-width:680px;margin:0 auto;display:flex;flex-direction:column;gap:16px;box-sizing:border-box}'
    +'#kl-plan-box .pl-status{border-radius:22px;padding:16px 18px;border:1px solid var(--lg-border);background:var(--lg-surface-strong);box-shadow:var(--lg-shadow-sm);display:flex;flex-direction:column;gap:10px}'
    +'#kl-plan-box .pl-status-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}'
    +'#kl-plan-box .pl-badge{display:inline-flex;align-items:center;gap:6px;padding:6px 14px;border-radius:999px;font-size:14px;font-weight:800;background:var(--lg-surface-thin);border:1px solid var(--lg-border);color:var(--fg)}'
    +'#kl-plan-box .pl-badge.pro{background:var(--ac);color:#fff;border-color:transparent}'
    +'#kl-plan-box .pl-auth{font-size:12.5px;color:var(--sub);font-weight:600}'
    +'#kl-plan-box .pl-stats{display:grid;grid-template-columns:1fr 1fr;gap:10px}'
    +'#kl-plan-box .pl-stat{border-radius:14px;padding:10px 12px;background:var(--lg-surface-thin);border:1px solid var(--lg-border);display:flex;flex-direction:column;gap:3px}'
    +'#kl-plan-box .pl-stat span{font-size:11.5px;color:var(--sub)}'
    +'#kl-plan-box .pl-stat b{font-size:15px}'
    +'#kl-plan-box .pl-sub{font-size:14.5px;color:var(--sub);line-height:1.65}'
    +'#kl-plan-box .pl-tbl{width:100%;border-collapse:collapse;font-size:14px;background:var(--lg-surface-strong);border-radius:18px;overflow:hidden;border:1px solid var(--lg-border)}'
    +'#kl-plan-box .pl-tbl th,#kl-plan-box .pl-tbl td{padding:11px 12px;border-bottom:1px solid var(--lg-border);text-align:left}'
    +'#kl-plan-box .pl-tbl tr:last-child td{border-bottom:0}'
    +'#kl-plan-box .pl-tbl th{color:var(--sub);font-weight:700;background:var(--lg-surface-thin)}'
    +'#kl-plan-box .pl-price{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}'
    +'#kl-plan-box .pl-opt{border-radius:20px;padding:16px;border:1px solid var(--lg-border);background:var(--lg-surface-strong);display:flex;flex-direction:column;gap:6px;box-shadow:var(--lg-shadow-sm)}'
    +'#kl-plan-box .pl-opt.rec{border-color:var(--ac);box-shadow:0 0 0 2px var(--ac)}'
    +'#kl-plan-box .pl-opt span{font-size:13px;color:var(--sub);font-weight:700}'
    +'#kl-plan-box .pl-opt b{font-size:20px;font-weight:800}'
    +'#kl-plan-box .pl-opt small{font-size:12.5px;color:var(--sub)}'
    +'#kl-plan-box .pl-btns{display:flex;flex-direction:column;gap:10px;margin-top:4px}'
    +'#kl-plan-box .pl-btns .ab{width:100%;padding:13px 18px;font-size:15px;margin:0;border-radius:16px}'
    +'#kl-plan-box .pl-btns .ab.primary{background:var(--ac);color:#fff;border-color:transparent;font-weight:800}';
  document.head.appendChild(css);

  function closePlanModal(){
    currentModalReason=null;
    const el=document.getElementById('kl-plan-ov');
    if(el)el.remove();
    unlockBackdrop();
  }

  async function openCheckout(url,label){
    if(!url){
      if(typeof toast==='function')toast(label+'のStripe決済URLが未設定です（assets/plan.jsのCONFIGに設定してください）');
      return;
    }
    let uid=state.uid;
    if(!uid){
      const auth=await getFirebaseAuthInfo();
      if(auth&&auth.uid){uid=auth.uid;state.uid=uid}
    }
    if(!uid&&label!=='契約管理'){
      if(typeof toast==='function')toast('先にGoogleアカウントでログインしてから登録してください');
      return;
    }
    const uidParam=uid?(url.indexOf('?')>=0?'&':'?')+'client_reference_id='+encodeURIComponent(uid):'';
    window.open(url+uidParam,'_blank','noopener');
  }

  function formatUntil(ms){
    if(!ms)return '';
    try{
      const d=new Date(ms);
      return d.getFullYear()+'/'+(d.getMonth()+1)+'/'+d.getDate()+' まで有効';
    }catch(e){return ''}
  }

  function showLimitModal(reason){
    const existing=document.getElementById('kl-plan-ov');
    if(existing)existing.remove();
    currentModalReason=reason||'info';
    lockBackdrop(true);

    const pro=isPro();
    const kCnt=activeKifuCount();
    const rCnt=getRefCount();
    const untilTxt=pro&&state.proUntil?formatUntil(state.proUntil):'';

    const reasons={
      kifu:{
        title:'棋譜の保存上限（'+CONFIG.FREE_MAX_KIFU+'局）に達しました',
        body:'Freeプランではローカル・クラウド共通で最大'+CONFIG.FREE_MAX_KIFU+'局まで保存できます。'
      },
      ref:{
        title:'本日の同一局面参照（'+CONFIG.FREE_REF_PER_DAY+'回）を使い切りました',
        body:'Freeプランでは同一局面参照・研究照合を1日'+CONFIG.FREE_REF_PER_DAY+'回まで利用できます。'
      },
      cmp:{
        title:'「定跡に追加」はSENRI Proの機能です',
        body:'定跡比較タブでの赤・青ハイライト確認は無料のまま利用できます。新変化のワンタップ追加はProプランで解放されます。'
      },
      layout:{
        title:'My Layoutの複数保存はSENRI Proの機能です',
        body:'Freeプランでは標準レイアウトまたは1パターンまで保存できます。'
      },
      info:{
        title:pro?'プラン・課金（SENRI Pro）':'SENRI プラン（Free / Pro）',
        body:pro?'すべてのPro機能が利用可能です。':'棋譜数や参照回数の制限を解除して、研究と実戦をフル活用できます。'
      }
    };
    const r=reasons[currentModalReason]||reasons.info;

    const statusHtml='<div class="pl-status">'
      +'<div class="pl-status-top">'
      +'<span class="pl-badge'+(pro?' pro':'')+'">'+(pro?'★ SENRI Pro（課金中）':'Free プラン（無料）')+'</span>'
      +'<span class="pl-auth">'+(state.uid?'ログイン中':'未ログイン')+(untilTxt?' ・ '+untilTxt:'')+'</span>'
      +'</div>'
      +'<div class="pl-stats">'
      +'<div class="pl-stat"><span>棋譜保存数</span><b>'+(pro?kCnt+'局（無制限）':kCnt+' / '+CONFIG.FREE_MAX_KIFU+'局')+'</b></div>'
      +'<div class="pl-stat"><span>本日の同一局面参照</span><b>'+(pro?'無制限':rCnt+' / '+CONFIG.FREE_REF_PER_DAY+'回')+'</b></div>'
      +'</div>'
      +'</div>';

    const ov=document.createElement('div');
    ov.id='kl-plan-ov';
    ['click','mousedown','mouseup','pointerdown','pointerup','touchstart','touchend'].forEach(ev=>{
      ov.addEventListener(ev,e=>e.stopPropagation());
    });

    const hd=document.createElement('div');
    hd.id='kl-plan-hd';
    hd.innerHTML='<h3>'+r.title+'</h3><button type="button" id="kl-plan-x" aria-label="閉じる">×</button>';
    hd.querySelector('#kl-plan-x').onclick=e=>{e.preventDefault();e.stopPropagation();closePlanModal()};

    const scroll=document.createElement('div');
    scroll.id='kl-plan-scroll';

    const box=document.createElement('div');
    box.id='kl-plan-box';

    if(IS_PLAY_APP){
      box.innerHTML=statusHtml
        +'<div class="pl-sub">'+r.body+'<br>すでにProアカウントをお持ちの場合は、ログイン後に下のボタンからプラン状態を再読み込みしてください。</div>'
        +'<table class="pl-tbl">'
        +'<tr><th>項目</th><th>Free</th><th>Pro</th></tr>'
        +'<tr><td>棋譜保存（ローカル/クラウド）</td><td>'+CONFIG.FREE_MAX_KIFU+'局まで</td><td>無制限</td></tr>'
        +'<tr><td>同一局面参照</td><td>1日'+CONFIG.FREE_REF_PER_DAY+'回</td><td>無制限</td></tr>'
        +'<tr><td>定跡比較の自動追加</td><td>閲覧のみ</td><td>利用可</td></tr>'
        +'<tr><td>My Layout（PC/タブレット）</td><td>'+CONFIG.FREE_MYLAYOUT_MAX+'パターン</td><td>複数保存</td></tr>'
        +'</table>'
        +'<div class="pl-btns">'
        +'<button type="button" class="ab primary" id="pl-sync-btn">プラン状態を再読み込み</button>'
        +'<button type="button" class="ab" id="pl-close-btn">閉じる</button>'
        +'</div>';
      box.querySelector('#pl-sync-btn').onclick=()=>refreshPlanFromFirestore(true);
      box.querySelector('#pl-close-btn').onclick=e=>{e.preventDefault();e.stopPropagation();closePlanModal()};
    }else{
      const priceHtml=pro?'':(
        '<div class="pl-price">'
        +'<div class="pl-opt"><span>月額プラン</span><b>¥'+CONFIG.PRICE_MONTHLY.toLocaleString()+' / 月</b><small>いつでも解約可能</small></div>'
        +'<div class="pl-opt rec"><span>年額プラン（おすすめ）</span><b>¥'+CONFIG.PRICE_YEARLY.toLocaleString()+' / 年</b><small>月あたり¥350・年間¥1,560お得</small></div>'
        +'</div>'
      );
      const actionBtns=pro
        ?(CONFIG.STRIPE_PORTAL_URL?'<button type="button" class="ab primary" id="pl-portal-btn">契約の管理（Stripe）</button>':'')
        :'<button type="button" class="ab primary" id="pl-buy-y">年額プラン（¥'+CONFIG.PRICE_YEARLY.toLocaleString()+'）に登録</button>'
         +'<button type="button" class="ab" id="pl-buy-m">月額プラン（¥'+CONFIG.PRICE_MONTHLY.toLocaleString()+'）に登録</button>';

      box.innerHTML=statusHtml
        +'<div class="pl-sub">'+r.body+'</div>'
        +'<table class="pl-tbl">'
        +'<tr><th>項目</th><th>Free</th><th>Pro</th></tr>'
        +'<tr><td>棋譜保存（ローカル/クラウド）</td><td>'+CONFIG.FREE_MAX_KIFU+'局まで</td><td>無制限</td></tr>'
        +'<tr><td>同一局面参照</td><td>1日'+CONFIG.FREE_REF_PER_DAY+'回</td><td>無制限</td></tr>'
        +'<tr><td>定跡比較の自動追加</td><td>閲覧のみ</td><td>利用可</td></tr>'
        +'<tr><td>My Layout（PC/タブレット）</td><td>'+CONFIG.FREE_MYLAYOUT_MAX+'パターン</td><td>複数保存</td></tr>'
        +'</table>'
        +priceHtml
        +'<div class="pl-btns">'
        +actionBtns
        +'<button type="button" class="ab" id="pl-sync-btn">プラン状態を再確認</button>'
        +'<button type="button" class="ab" id="pl-close-btn">閉じる</button>'
        +'</div>';

      const by=box.querySelector('#pl-buy-y');
      if(by)by.onclick=()=>openCheckout(CONFIG.STRIPE_YEARLY_URL,'年額プラン');
      const bm=box.querySelector('#pl-buy-m');
      if(bm)bm.onclick=()=>openCheckout(CONFIG.STRIPE_MONTHLY_URL,'月額プラン');
      const bp=box.querySelector('#pl-portal-btn');
      if(bp)bp.onclick=()=>openCheckout(CONFIG.STRIPE_PORTAL_URL,'契約管理');
      box.querySelector('#pl-sync-btn').onclick=()=>refreshPlanFromFirestore(true);
      box.querySelector('#pl-close-btn').onclick=e=>{e.preventDefault();e.stopPropagation();closePlanModal()};
    }

    scroll.appendChild(box);
    ov.appendChild(hd);
    ov.appendChild(scroll);
    document.body.appendChild(ov);
  }

  /* --- Home badge, Header Three-dot Menu (next to bell) & Settings Plan Card --- */
  function ensureHomeBadge(){
    const hq=document.getElementById('hq');
    if(!hq)return;
    const ver=hq.querySelector('.hq-ver');
    if(!ver)return;
    let row=hq.querySelector('.hq-meta-row');
    if(!row){
      row=document.createElement('div');
      row.className='hq-meta-row';
      ver.parentNode.insertBefore(row,ver);
      const pill=document.createElement('button');
      pill.type='button';
      pill.id='kl-plan-pill';
      pill.className='kl-plan-pill';
      pill.onclick=e=>{e.preventDefault();e.stopPropagation();showLimitModal('info')};
      row.appendChild(pill);
      row.appendChild(ver);
    }
  }

  function wrapHomeMenu(){
    if(typeof window.gMenu==='function'&&!window.gMenu._klPlanWrapped){
      const orig=window.gMenu;
      window.gMenu=function(home){
        const homeEl=document.getElementById('home');
        const isHomeView=!!(homeEl&&homeEl.classList.contains('on'));
        if(!home&&isHomeView&&typeof window.sheet==='function'){
          const label=IS_PLAY_APP
            ?'プラン状態（'+(isPro()?'Pro':'Free')+'）'
            :'プラン・課金（'+(isPro()?'Pro':'Free')+'）';
          window.sheet([
            [label,()=>showLimitModal('info')],
            ['設定（書体・色・判定）',window.setDlg],
            ['AI設定',window.aiDlg]
          ]);
          return;
        }
        return orig.apply(this,arguments);
      };
      window.gMenu._klPlanWrapped=true;
    }
  }

  function ensureSettingsCard(){
    const st=document.getElementById('stpane');
    if(!st)return;
    let card=document.getElementById('kl-plan-card');
    if(!card){
      card=document.createElement('div');
      card.id='kl-plan-card';
      card.className='st-card';
      card.dataset.og='1';
      st.insertBefore(card,st.firstChild);
    }
    const pro=isPro();
    const kCnt=activeKifuCount();
    const rCnt=getRefCount();
    const webBtn=(!IS_PLAY_APP&&!pro)
      ?'<button type="button" class="ab sm" id="pl-st-up">SENRI Proを見る（¥'+CONFIG.PRICE_MONTHLY+'/月）</button>'
      :'';
    card.innerHTML='<div class="st-card-t">プランと利用状況</div>'
      +'<div class="pl-row"><span>現在のプラン</span><b>'+(pro?'SENRI Pro':'Free')+'</b></div>'
      +'<div class="pl-row"><span>棋譜数（ローカル/クラウド共通）</span><b>'+(pro?kCnt+'局（無制限）':kCnt+' / '+CONFIG.FREE_MAX_KIFU+'局')+'</b></div>'
      +'<div class="pl-row"><span>本日の同一局面参照</span><b>'+(pro?'無制限':rCnt+' / '+CONFIG.FREE_REF_PER_DAY+'回')+'</b></div>'
      +'<div class="pl-acts">'
      +webBtn
      +'<button type="button" class="ab sm" id="pl-st-re">プラン状態を再確認</button>'
      +'</div>';
    const up=card.querySelector('#pl-st-up');
    if(up)up.onclick=e=>{e.preventDefault();e.stopPropagation();showLimitModal('info')};
    const re=card.querySelector('#pl-st-re');
    if(re)re.onclick=()=>refreshPlanFromFirestore(true);
  }

  function updateBadges(){
    syncAppName();
    ensureHomeBadge();
    wrapHomeMenu();
    const pill=document.getElementById('kl-plan-pill');
    if(pill){
      const pro=isPro();
      const cnt=activeKifuCount();
      pill.classList.toggle('pro',pro);
      pill.classList.toggle('warn',!pro&&cnt>=CONFIG.FREE_MAX_KIFU);
      pill.textContent=pro?'Pro（無制限）':'Free '+cnt+'/'+CONFIG.FREE_MAX_KIFU+'局';
    }
    ensureSettingsCard();
  }

  /* --- Feature gating (capture-phase listeners) --- */
  function isKifuCreateTrigger(el){
    if(!el||!el.closest)return false;
    const t=el.closest('#fa1,#fa2,#fa3,#fa6,[data-q="fa1"],[data-q="fa2"],[data-q="fa3"],[data-q="fa6"],#fabmenu .fabi');
    if(!t)return false;
    if(t.classList&&t.classList.contains('fabi')){
      const txt=(t.textContent||'').trim();
      if(/フォルダ/.test(txt))return false;
    }
    return true;
  }

  document.addEventListener('click',e=>{
    if(isPro())return;

    if(isKifuCreateTrigger(e.target)&&activeKifuCount()>=CONFIG.FREE_MAX_KIFU){
      e.stopImmediatePropagation();
      e.preventDefault();
      showLimitModal('kifu');
      return;
    }

    const refBtn=e.target&&e.target.closest?e.target.closest('#lp-ref'):null;
    if(refBtn){
      if(getRefCount()>=CONFIG.FREE_REF_PER_DAY){
        e.stopImmediatePropagation();
        e.preventDefault();
        showLimitModal('ref');
        return;
      }
      incRefCount();
      return;
    }

    const cmpAdd=e.target&&e.target.closest?e.target.closest('#cmp-pane .cmp-acts button'):null;
    if(cmpAdd&&/定跡に追加/.test(cmpAdd.textContent||'')){
      e.stopImmediatePropagation();
      e.preventDefault();
      showLimitModal('cmp');
      return;
    }

    const mlSave=e.target&&e.target.closest?e.target.closest('#mylayout-card button'):null;
    if(mlSave&&mlSave.id!=='ml-reset'&&/保存|追加|新規/.test(mlSave.textContent||'')){
      const sel=document.querySelector('#mylayout-card select,#lp-sel');
      const presetCount=sel?sel.options.length:0;
      if(presetCount>=CONFIG.FREE_MYLAYOUT_MAX+1){
        e.stopImmediatePropagation();
        e.preventDefault();
        showLimitModal('layout');
        return;
      }
    }
  },true);

  function wrapMergePick(){
    if(typeof window.mergePick==='function'&&!window.mergePick._klPlanWrapped){
      const orig=window.mergePick;
      window.mergePick=function(){
        if(!isPro()){
          if(getRefCount()>=CONFIG.FREE_REF_PER_DAY){
            showLimitModal('ref');
            return;
          }
          incRefCount();
        }
        return orig.apply(this,arguments);
      };
      window.mergePick._klPlanWrapped=true;
    }
  }

  let lastAuthCheck=0;
  function tick(){
    wrapMergePick();
    updateBadges();
    const now=Date.now();
    if(!state.checked||now-lastAuthCheck>15000){
      lastAuthCheck=now;
      refreshPlanFromFirestore(false);
    }
  }

  const api={
    APP_NAME,
    CONFIG,
    isPlayApp:IS_PLAY_APP,
    isPro,
    activeKifuCount,
    getRefCount,
    refresh:()=>refreshPlanFromFirestore(true),
    openModal:r=>showLimitModal(r||'info'),
    setDevPlan:p=>{
      try{
        if(p==='pro'||p==='free')localStorage.setItem(LS_DEV_PLAN,p);
        else localStorage.removeItem(LS_DEV_PLAN);
      }catch(e){}
      updateBadges();
      if(typeof toast==='function')toast('テスト用プラン切替: '+(p||'通常'));
    }
  };
  window.SenriPlan=api;
  window.KifuLabPlan=api;

  tick();
  setInterval(tick,1000);
})();
