try{const s=document.createElement('script');s.src='assets/plan.js';s.defer=true;document.head.appendChild(s)}catch(x){}
try{const s=document.createElement('script');s.src='assets/kifu-fix.js';s.defer=true;document.head.appendChild(s)}catch(x){}
try{const s=document.createElement('script');s.src='assets/move-reason.js';s.defer=true;document.head.appendChild(s)}catch(x){}
/* UI tweaks: My Layout controls moved to settings, duplicate comment tab removed, single engine entry point, stricter good-move threshold */
(function(){
  try{
    if(typeof sg==='undefined'&&typeof sgRoot==='function'){
      Object.defineProperty(window,'sg',{configurable:true,get:function(){try{return sgRoot()}catch(e){return null}}});
    }
  }catch(e){}

  /* Raise default good-move threshold (JD.g: 200 -> 400) */
  (function raiseGoodThreshold(){
    const NEW_GOOD=400;
    try{
      if(!localStorage.getItem('kl_jd_g_v2')){
        if(typeof JD!=='undefined'&&JD&&typeof JD.g==='number'&&JD.g<=200){
          JD.g=NEW_GOOD;
          if(typeof saveJD==='function')saveJD();
          else localStorage.setItem('jd',JSON.stringify(JD));
        }else{
          const raw=localStorage.getItem('jd');
          if(!raw){
            localStorage.setItem('jd',JSON.stringify({on:true,q:150,b:300,x:700,g:NEW_GOOD}));
          }else{
            const o=JSON.parse(raw);
            if(o&&(o.g==null||o.g<=200)){
              o.g=NEW_GOOD;
              localStorage.setItem('jd',JSON.stringify(o));
            }
          }
        }
        localStorage.setItem('kl_jd_g_v2','1');
      }
      if(typeof window.JD_DEF==='function'){
        const origDef=window.JD_DEF;
        window.JD_DEF=function(){
          const d=origDef();
          d.g=NEW_GOOD;
          return d;
        };
      }
    }catch(e){}
  })();

  const st=document.createElement('style');
  st.textContent='#lp-bar .lp-blab,#lp-sel,#lp-save,#lp-rst,#stai{display:none!important}'
    +'#lp-bar:not(:has(.lp-add-btn)){display:none!important}'
    +'@media not all and (min-width:820px) and (min-height:560px) and (orientation:landscape){#mylayout-card{display:none!important}}'
    +'.sh label.ab,.sh label.ab.sm,#evw label.ab.sm{display:inline-flex!important;align-items:center!important;justify-content:center!important;width:auto!important;padding:7px 14px!important;margin:0!important;border-radius:999px!important;font-size:12px!important;font-weight:600!important;line-height:1.2!important;min-height:32px!important;white-space:nowrap!important;background:var(--lg-surface-strong)!important;border:1px solid var(--lg-border)!important;box-shadow:var(--lg-shadow-sm)!important;cursor:pointer!important}'
    +'#rt .tabs{display:flex!important}'
    +'#rt .tabs div{white-space:nowrap;font-size:12px;padding:7px 4px}';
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

  function ensureReviewBtn(){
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
  }

  function fix(){
    bindHeader();
    ensureReset();
    ensureReviewBtn();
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
