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
    +'@media(min-width:820px) and (min-height:560px) and (orientation:landscape){#rt .tabs:has(> div:only-child){display:none}}';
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
  function fix(){
    bindHeader();
    ensureReset();
    document.querySelectorAll('details.an-fold summary span:first-child').forEach(s=>{
      if(s.textContent.includes('エンジン・評価関数の選択'))s.textContent=s.textContent.replace('エンジン・評価関数の選択','エンジンの選択');
    });
    document.querySelectorAll('.ov .sh > div:first-child').forEach(d=>{
      if(d.textContent.trim()==='エンジン設定')d.textContent='探索の設定';
    });
    document.querySelectorAll('.ov .sh div').forEach(d=>{
      if(!d.children.length&&d.textContent.trim()==='エンジン設定'&&d.parentNode.firstElementChild!==d)d.style.display='none';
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
