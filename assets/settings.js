(function(){
  var K='kl_st_fold',ORD=[['駒の書体',0],['評価値の色分け',1],['表示（',2],['My Layout',3],['手の判定',4]];
  var F={};
  try{F=JSON.parse(localStorage.getItem(K)||'{}')}catch(e){}
  var save=function(){try{localStorage.setItem(K,JSON.stringify(F))}catch(e){}};
  var css=document.createElement('style');
  css.textContent='#stpane .st-card-t{display:flex;align-items:center;justify-content:space-between;cursor:pointer;min-height:32px;user-select:none;-webkit-user-select:none}'
    +'#stpane .st-card-t::after{content:"";width:8px;height:8px;border-right:2px solid var(--sub);border-bottom:2px solid var(--sub);transform:rotate(45deg);transition:transform .2s;margin:0 4px 4px 8px;flex:none}'
    +'#stpane .st-card.kl-fold .st-card-t::after{transform:rotate(-45deg);margin-bottom:0}'
    +'#stpane .st-card.kl-fold>:not(.st-card-t){display:none}'
    +'#stpane .st-card.kl-fold .st-card-t{margin-bottom:0}'
    +'#st-ctl{display:flex;gap:8px;justify-content:flex-end;margin:0 0 10px}';
  document.head.appendChild(css);

  function key(c){var t=c.querySelector('.st-card-t');return t?t.textContent.trim():''}
  function ord(t){var m=ORD.find(function(x){return t.indexOf(x[0])>=0});return m?m[1]:9}

  function organize(){
    var st=document.getElementById('stpane');
    if(!st)return;
    var cards=[].slice.call(st.children).filter(function(c){return c.classList.contains('st-card')});
    if(!cards.length)return;
    cards.forEach(function(c){
      if(c.dataset.og)return;
      c.dataset.og='1';
      var k=key(c);
      var folded=(k in F)?F[k]:k.indexOf('駒の書体')<0;
      c.classList.toggle('kl-fold',!!folded);
    });
    var ctl=document.getElementById('st-ctl');
    if(!ctl){
      ctl=document.createElement('div');
      ctl.id='st-ctl';
      ctl.innerHTML='<button type="button" class="ab sm" data-a="open">すべて開く</button><button type="button" class="ab sm" data-a="close">すべて閉じる</button>';
    }
    var want=[ctl].concat(cards.slice().sort(function(a,b){return ord(key(a))-ord(key(b))}));
    var have=[].slice.call(st.children).filter(function(c){return want.indexOf(c)>=0});
    var diff=want.some(function(c,i){return have[i]!==c});
    if(diff){
      var acts=st.querySelector('.st-acts');
      want.forEach(function(c){st.insertBefore(c,acts||null)});
    }
  }

  var st=document.getElementById('stpane');
  if(!st)return;
  new MutationObserver(organize).observe(st,{childList:true});
  st.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('#st-ctl [data-a]');
    if(b){
      var fold=b.dataset.a==='close';
      st.querySelectorAll('.st-card').forEach(function(c){c.classList.toggle('kl-fold',fold);F[key(c)]=fold});
      save();return;
    }
    var t=e.target.closest&&e.target.closest('.st-card-t');
    if(!t||!st.contains(t))return;
    var c=t.closest('.st-card');
    c.classList.toggle('kl-fold');
    F[key(c)]=c.classList.contains('kl-fold');
    save();
  });
  organize();
})();
