(function(){
  const K='kl_disp';
  const S=Object.assign({glass:'auto',contrast:'auto',motion:'auto',big:'0',evmark:'dot'},(()=>{try{return JSON.parse(localStorage.getItem(K)||'{}')}catch(e){return{}}})());
  const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}};
  const mq=q=>{try{return window.matchMedia(q).matches}catch(e){return false}};

  const css=document.createElement('style');
  css.textContent=`
:root[data-glass="weak"]:not(#_){--lg-blur:blur(8px) saturate(120%);--lg-blur-heavy:blur(12px) saturate(120%);--lg-surface:rgba(255,255,255,.92);--lg-surface-strong:rgba(255,255,255,.97);--lg-surface-thin:rgba(255,255,255,.82)}
:root[data-glass="off"]:not(#_){--lg-blur:none;--lg-blur-heavy:none;--lg-surface:#fff;--lg-surface-strong:#fff;--lg-surface-thin:#f1f6f7;--lg-border:rgba(18,42,52,.14)}
@media(prefers-color-scheme:dark){
:root[data-glass="weak"]:not([data-theme="light"]):not(#_){--lg-surface:rgba(28,42,52,.92);--lg-surface-strong:rgba(34,50,60,.97);--lg-surface-thin:rgba(24,36,44,.82)}
:root[data-glass="off"]:not([data-theme="light"]):not(#_){--lg-surface:#1c2a33;--lg-surface-strong:#223540;--lg-surface-thin:#17232b;--lg-border:rgba(255,255,255,.14)}
}
:root[data-theme="dark"][data-glass="weak"]:not(#_){--lg-surface:rgba(28,42,52,.92);--lg-surface-strong:rgba(34,50,60,.97);--lg-surface-thin:rgba(24,36,44,.82)}
:root[data-theme="dark"][data-glass="off"]:not(#_){--lg-surface:#1c2a33;--lg-surface-strong:#223540;--lg-surface-thin:#17232b;--lg-border:rgba(255,255,255,.14)}
:root[data-contrast="high"]:not(#_){--sub:#2f4048;--lg-border:rgba(18,42,52,.45);--ln:rgba(18,42,52,.3)}
@media(prefers-color-scheme:dark){:root[data-contrast="high"]:not([data-theme="light"]):not(#_){--sub:#c9dae0;--lg-border:rgba(255,255,255,.55);--ln:rgba(255,255,255,.35)}}
:root[data-theme="dark"][data-contrast="high"]:not(#_){--sub:#c9dae0;--lg-border:rgba(255,255,255,.55);--ln:rgba(255,255,255,.35)}
:root[data-motion="reduce"] *,:root[data-motion="reduce"] *::before,:root[data-motion="reduce"] *::after{animation-duration:.001s!important;animation-delay:0s!important;transition-duration:.001s!important}
.ab.sm,.lp-mv,.lp-x{position:relative}
.ab.sm::after,.lp-mv::after,.lp-x::after,.tgl::after{content:"";position:absolute;inset:-9px -4px}
:root[data-big="1"] .ab.sm{min-height:44px;padding:8px 16px;font-size:13px}
:root[data-big="1"] .lp-mv,:root[data-big="1"] .lp-x{min-width:40px;min-height:36px;font-size:13px}
:root[data-big="1"] #ctl button{height:48px}
:root[data-big="1"] .pill{padding:11px 18px}
@keyframes klr{from{transform:translateX(28px);opacity:.5}to{transform:none;opacity:1}}
@keyframes kll{from{transform:translateX(-28px);opacity:.5}to{transform:none;opacity:1}}
.v.on.kl-r{animation:klr .24s cubic-bezier(.2,.9,.2,1) both}
.v.on.kl-l{animation:kll .24s cubic-bezier(.2,.9,.2,1) both}
`;
  document.head.appendChild(css);

  function apply(){
    const r=document.documentElement;
    r.dataset.glass=S.glass==='auto'?(mq('(prefers-reduced-transparency: reduce)')?'off':'std'):S.glass;
    r.dataset.contrast=S.contrast==='auto'?(mq('(prefers-contrast: more)')?'high':'std'):S.contrast;
    r.dataset.motion=S.motion==='auto'?(mq('(prefers-reduced-motion: reduce)')?'reduce':'std'):S.motion;
    r.dataset.big=S.big;
  }
  ['(prefers-reduced-transparency: reduce)','(prefers-contrast: more)','(prefers-reduced-motion: reduce)'].forEach(q=>{
    try{const m=window.matchMedia(q);if(m.addEventListener)m.addEventListener('change',apply)}catch(e){}
  });
  apply();

  const opts={
    glass:['ガラス効果',[['auto','自動（端末の設定）'],['std','標準'],['weak','弱め'],['off','オフ（不透明）']]],
    contrast:['コントラスト',[['auto','自動'],['std','標準'],['high','高め']]],
    motion:['動き',[['auto','自動'],['std','標準'],['reduce','減らす']]],
    big:['ボタン',[['0','標準'],['1','大きめ']]],
    evmark:['評価値の点（ツリー）',[['dot','丸＋色（標準）'],['sym','色＋記号']]]
  };
  function addCard(){
    const st=document.getElementById('stpane');
    if(!st||!st.children.length||document.getElementById('disp-card'))return;
    const c=document.createElement('div');
    c.id='disp-card';c.className='st-card';
    c.innerHTML='<div class="st-card-t">表示（ガラス・コントラスト・動き）</div><div class="ml-grid">'
      +Object.keys(opts).map(k=>'<label>'+opts[k][0]+'<select data-k="'+k+'">'+opts[k][1].map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>').join('')
      +'</div><div style="font-size:12px;color:var(--sub);line-height:1.6">変更はすぐ反映され、この端末に保存されます。「自動」は端末の「透明度を下げる」「コントラストを上げる」「動きを減らす」に従います（Safariが検出できない設定は手動で選んでください）。「評価値の点」の「色＋記号」では、先手優勢は「+」、後手優勢は「−」、互角は「=」を点の中に表示します。</div>';
    st.insertBefore(c,st.firstChild);
    c.querySelectorAll('select').forEach(e=>{
      e.value=S[e.dataset.k];
      e.onchange=()=>{
        S[e.dataset.k]=e.value;save();apply();
        if(e.dataset.k==='evmark'){try{window.rTree&&window.rTree(true)}catch(x){}}
      };
    });
  }
  const stp=document.getElementById('stpane');
  if(stp)new MutationObserver(addCard).observe(stp,{childList:true});
  addCard();

  const RK={home:0,game:1,tree:2};
  if(typeof show==='function'&&!show.__kl){
    const orig=show;
    const wrapped=function(v){
      const from=(typeof view==='string')?view:null;
      const res=orig.apply(this,arguments);
      try{
        if(from&&v!==from&&RK[v]!=null&&RK[from]!=null&&document.documentElement.dataset.motion!=='reduce'){
          const el=document.getElementById(v);
          if(el){
            const c=RK[v]>RK[from]?'kl-r':'kl-l';
            el.classList.remove('kl-r','kl-l');
            void el.offsetWidth;
            el.classList.add(c);
            setTimeout(()=>el.classList.remove(c),320);
          }
        }
      }catch(e){}
      return res;
    };
    wrapped.__kl=1;
    window.show=wrapped;
  }
})();
