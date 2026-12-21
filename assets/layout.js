/* Shogi Analyzer PC Custom Layout, Resize & My Layout Manager */
(function(){
  try{const s=document.createElement('script');s.src='assets/notices.js';s.defer=true;document.head.appendChild(s)}catch(x){}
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

  // ===== AI対局モード =====
  const PL_KEY='pl_cfg_v1';
  const PL_DEF={side:'0',hcp:'even',timeMin:0,byoSec:0,mode:'movetime',sec:1,depth:10,nodes:100000,skill:20,th:0};
  const PL_HCP=[
    ['even','平手',[]],
    ['kyo','香落ち',[[1,1]]],
    ['kaku','角落ち',[[2,2]]],
    ['hisha','飛車落ち',[[2,8]]],
    ['hishakyo','飛香落ち',[[2,8],[1,1]]],
    ['2mai','二枚落ち',[[2,8],[2,2]]],
    ['4mai','四枚落ち',[[2,8],[2,2],[1,1],[1,9]]],
    ['6mai','六枚落ち',[[2,8],[2,2],[1,1],[1,9],[1,2],[1,8]]],
    ['8mai','八枚落ち',[[2,8],[2,2],[1,1],[1,9],[1,2],[1,8],[1,3],[1,7]]]
  ];
  const PL={on:false,over:false,starting:false,me:0,think:false,tok:0,g:null,tm:null,saved:null,cfg:Object.assign({},PL_DEF),clk:{on:false,rem:[0,0],byo:0,byoLeft:0,last:0,node:null}};
  try{
    const d=JSON.parse(localStorage.getItem(PL_KEY)||'{}');
    PL.cfg=Object.assign({},PL_DEF,d);
    const oldMs=+localStorage.getItem('pl_ms');
    if(!d.sec&&oldMs>=300)PL.cfg.sec=oldMs/1000;
  }catch(x){}
  const plSaveCfg=()=>{try{localStorage.setItem(PL_KEY,JSON.stringify(PL.cfg))}catch(x){}};
  const plSleep=ms=>new Promise(r=>setTimeout(r,ms));
  const plCss=document.createElement('style');
  plCss.textContent='body.pl-on #ang,body.pl-on #anr,body.pl-on #lp-ang,body.pl-on #lp-anr,body.pl-on #ba,body.pl-on #tb,body.pl-on .mv .jb,body.pl-on .mv .dot,body.pl-on .arw{display:none!important}'
    +'#pl-bar{position:fixed;top:66px;left:50%;transform:translateX(-50%);z-index:15;display:none;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px;max-width:calc(100vw - 24px);padding:5px 8px 5px 14px;border-radius:20px;background:var(--lg-surface-strong);backdrop-filter:var(--lg-blur);-webkit-backdrop-filter:var(--lg-blur);border:1px solid var(--lg-border);box-shadow:var(--lg-shadow);font-size:12px;font-weight:600;color:var(--fg)}'
    +'body.pl-on #pl-bar{display:flex}#pl-bar .ab{margin:0}#pl-clk{font-variant-numeric:tabular-nums;padding:2px 8px;border-radius:999px;background:var(--lg-surface-thin);border:1px solid var(--lg-border);display:none}#pl-clk.on{display:inline-block}#pl-clk.low{color:#e53935;border-color:rgba(229,57,53,.5)}'
    +'.pl-sec{font-size:12px;font-weight:700;color:var(--ac);padding:10px 22px 2px!important;cursor:default!important;background:transparent!important}.pl-note{font-size:11.5px;color:var(--sub);padding:2px 22px 6px!important;cursor:default!important;background:transparent!important;line-height:1.5}';
  document.head.appendChild(plCss);
  const plBar=document.createElement('div');
  plBar.id='pl-bar';
  plBar.innerHTML='<span id="pl-st"></span><span id="pl-clk"></span><button type="button" class="ab sm" id="pl-cfg">設定</button><button type="button" class="ab sm" id="pl-undo">待った</button><button type="button" class="ab sm" id="pl-res">投了</button><button type="button" class="ab sm" id="pl-end">終了</button>';
  document.body.appendChild(plBar);
  const plSt=t=>{const e=document.getElementById('pl-st');if(e)e.textContent=t};
  const plFmtMs=ms=>{const s=Math.max(0,Math.ceil(ms/1000)),m=Math.floor(s/60),r=s%60;return m+':'+String(r).padStart(2,'0')};

  function plRenderClk(){
    const e=document.getElementById('pl-clk');if(!e)return;
    const c=PL.clk;
    if(!c.on){e.className='';e.textContent='';return}
    const side=cur?getSt(cur).side:0;
    const fmtSide=s=>{
      if(c.rem[s]>0)return plFmtMs(c.rem[s]);
      if(c.byo>0)return'秒'+(s===side?Math.max(0,Math.ceil(c.byoLeft/1000)):Math.round(c.byo/1000));
      return'0:00';
    };
    const low=(c.rem[side]<=0&&c.byo>0&&c.byoLeft<=10000)||(c.rem[side]>0&&c.rem[side]<=10000&&c.byo===0);
    e.className='on'+(low?' low':'');
    e.textContent='先 '+fmtSide(0)+' / 後 '+fmtSide(1);
  }
  function plResetClk(){
    const m=Math.max(0,Number(PL.cfg.timeMin)||0),b=Math.max(0,Number(PL.cfg.byoSec)||0);
    PL.clk={on:(m>0||b>0),rem:[m*60000,m*60000],byo:b*1000,byoLeft:b*1000,last:Date.now(),node:cur};
    plRenderClk();
  }
  function plTickClk(){
    const c=PL.clk;
    if(!c.on||PL.over||PL.starting||!EN.ready)return false;
    const now=Date.now();
    if(c.node!==cur){c.node=cur;c.byoLeft=c.byo;c.last=now;plRenderClk();return false}
    const dt=Math.max(0,now-c.last);c.last=now;
    const side=getSt(cur).side;
    if(c.rem[side]>0){
      c.rem[side]=Math.max(0,c.rem[side]-dt);
      if(c.rem[side]===0&&c.byo>0)c.byoLeft=c.byo;
    }else if(c.byo>0){
      c.byoLeft=Math.max(0,c.byoLeft-dt);
    }
    plRenderClk();
    const out=c.rem[side]<=0&&(c.byo===0||c.byoLeft<=0);
    if(out){
      if(side===PL.me)plFinish('時間切れです。AIの勝ちです');
      else plFinish('AIが時間切れです。あなたの勝ちです');
      return true;
    }
    return false;
  }

  async function plApplyEngOpts(){
    if(!EN.ready||!EN.yn)return;
    try{
      if(EN.busy){EN.yn.postMessage('stop');for(let i=0;i<30&&EN.busy;i++)await plSleep(100)}
      EN.yn.postMessage('setoption name MultiPV value 1');
      EN.yn.postMessage('setoption name SkillLevel value '+Math.max(0,Math.min(20,Math.round(Number(PL.cfg.skill)||20))));
      const th=Math.round(Number(PL.cfg.th)||0);
      if(th>0)EN.yn.postMessage('setoption name Threads value '+th);
      await new Promise(res=>{
        const to=setTimeout(()=>{EN.w=null;res()},2500);
        EN.w=l=>{if(l.startsWith('readyok')){clearTimeout(to);EN.w=null;res()}};
        EN.yn.postMessage('isready');
      });
    }catch(x){}
  }
  function plRestoreEngOpts(){
    if(!EN.ready||!EN.yn)return;
    try{
      EN.yn.postMessage('setoption name SkillLevel value 20');
      if(typeof ST!=='undefined'){
        EN.yn.postMessage('setoption name Threads value '+ST.th);
        EN.yn.postMessage('setoption name MultiPV value '+ST.mpv);
      }
      EN.yn.postMessage('isready');
    }catch(x){}
  }

  function plBuildHandicap(code){
    const st=init();
    const h=PL_HCP.find(x=>x[0]===code);
    if(!h||!h[2].length)return{st,setup:null,label:'平手'};
    h[2].forEach(p=>{st.b[p[0]][p[1]]=null});
    st.side=1;
    const c=[];
    for(let y=1;y<=9;y++)for(let x=1;x<=9;x++){const k=st.b[y][x];if(k)c.push([y,x,k.p,k.s])}
    return{st,setup:{c,h:[{},{}],side:1},label:h[1]};
  }

  function plEnd(silent){
    const was=PL.on;
    PL.on=false;PL.think=false;PL.starting=false;PL.tok++;
    clearInterval(PL.tm);
    try{if(EN.busy)EN.yn.postMessage('stop')}catch(x){}
    plRestoreEngOpts();
    if(PL.saved){EN.auto=PL.saved.auto;EN.off=PL.saved.off;PL.saved=null}
    document.body.classList.remove('pl-on');
    if(was&&!silent){toast('AI対局を終了しました');try{rGame()}catch(x){}}
  }
  function plFinish(msg){
    PL.over=true;PL.think=false;
    try{if(EN.busy)EN.yn.postMessage('stop')}catch(x){}
    plSt(msg);
    try{cur.c=(cur.c?cur.c+'\n':'')+msg;save();rGame()}catch(x){}
    sheet([[msg,()=>{}],['AI対局を終了する',()=>plEnd()]]);
  }
  function plGoCommand(aiSide){
    const c=PL.cfg;
    if(c.mode==='depth')return{cmd:'go depth '+Math.max(1,Math.min(40,Math.round(Number(c.depth)||10))),to:90000};
    if(c.mode==='nodes')return{cmd:'go nodes '+Math.max(100,Math.round(Number(c.nodes)||100000)),to:90000};
    if(c.mode==='clock'&&PL.clk.on){
      const b=Math.max(0,Math.round(PL.clk.rem[0])),w=Math.max(0,Math.round(PL.clk.rem[1])),byo=Math.max(0,Math.round(PL.clk.byo));
      return{cmd:'go btime '+b+' wtime '+w+' byoyomi '+byo,to:Math.max(30000,(aiSide?w:b)+byo+15000)};
    }
    let ms=Math.max(200,Math.round((Number(c.sec)||1)*1000));
    if(PL.clk.on){
      const avail=PL.clk.rem[aiSide]+(PL.clk.rem[aiSide]>0?PL.clk.byo:PL.clk.byoLeft);
      if(avail>600)ms=Math.min(ms,Math.max(200,Math.round(avail-500)));
    }
    return{cmd:'go movetime '+ms,to:ms+20000};
  }
  async function plThink(){
    PL.think=true;
    const tok=++PL.tok,node=cur,aiSide=1-PL.me;
    plSt('AI思考中…');
    try{
      EN.pend=false;
      if(EN.busy){EN.yn.postMessage('stop');for(let i=0;i<40&&EN.busy;i++)await plSleep(100)}
      if(!PL.on||tok!==PL.tok||cur!==node||PL.over)return;
      EN.busy=true;EN.node=null;EN.live=null;EN.t0=Date.now();
      const gcmd=plGoCommand(aiSide);
      const b=await new Promise(res=>{
        const to=setTimeout(()=>{EN.w=null;res(null)},gcmd.to);
        EN.w=l=>{if(l.startsWith('bestmove')){clearTimeout(to);EN.w=null;res(l.split(' ')[1])}};
        EN.yn.postMessage('position sfen '+toSfen(getSt(node),dep(node)+1));
        EN.yn.postMessage(gcmd.cmd);
      });
      if(!PL.on||tok!==PL.tok||cur!==node||PL.over)return;
      if(b===null){PL.over=true;plSt('AIが応答しません');toast('AIが応答しません。エンジンを確認してください');return}
      if(b==='resign'){plFinish('AIが投了しました。あなたの勝ちです');return}
      if(b==='win'){plFinish('AIが入玉宣言勝ちを宣言しました');return}
      if(!UR.test(b)){plFinish('AIが指せませんでした（'+b+'）');return}
      const m=fromUsi(b),err=legal(getSt(cur),m);
      if(err){plFinish('AIの手が不正でした：'+err);return}
      addMove(m);
      plSt('あなたの番（'+(PL.me?'後手':'先手')+'）');
    }catch(e){
      PL.over=true;plSt('エラー');toast('AI対局エラー：'+(e&&e.message||e));
    }finally{
      if(tok===PL.tok)PL.think=false;
    }
  }
  function plTick(){
    if(!PL.on)return;
    if(g!==PL.g){plEnd(true);return}
    if(view!=='game'||PL.over||PL.starting)return;
    if(plTickClk())return;
    if(PL.think)return;
    const st=getSt(cur);
    if(st.side===PL.me){plSt('あなたの番（'+(PL.me?'後手':'先手')+'）');return}
    plThink();
  }
  async function plStart(me){
    if(PL.on)plEnd(true);
    if(typeof AX!=='undefined'&&AX.on)axStop('自動探索を停止しました');
    PL.me=me;PL.over=false;PL.think=false;PL.starting=true;PL.g=g;
    PL.saved={auto:EN.auto,off:EN.off};
    EN.auto=false;EN.off=true;EN.batch=null;
    PL.on=true;
    const tok=++PL.tok;
    flip=(me===1);sel=null;open=null;
    document.body.classList.add('pl-on');
    plResetClk();
    try{rGame()}catch(x){}
    if(!EN.ready){
      plSt('エンジン起動中…');
      toast('エンジンを自動起動しています…');
      try{
        if(typeof enStart==='function')await enStart();
      }catch(x){}
      if(!PL.on||tok!==PL.tok)return;
      EN.auto=false;EN.off=true;
      if(!EN.ready){
        plEnd(true);
        toast('エンジンを起動できませんでした（エンジン設定を確認してください）');
        return;
      }
    }
    plSt('対局設定を反映中…');
    await plApplyEngOpts();
    if(!PL.on||tok!==PL.tok)return;
    PL.starting=false;
    PL.clk.last=Date.now();PL.clk.node=cur;
    plSt('AI対局を開始しました');
    clearInterval(PL.tm);
    PL.tm=setInterval(plTick,250);
    plTick();
  }
  function plGo(home,fromCurrent){
    if(typeof TR!=='undefined'&&TR&&TR.on){toast('手順練習中は対局できません');return}
    const me=PL.cfg.side==='r'?(Math.random()<0.5?0:1):Number(PL.cfg.side)||0;
    if(home||!fromCurrent||view!=='game'){
      const h=plBuildHandicap(PL.cfg.hcp);
      const ttl='AI対局'+(h.setup?'（'+h.label+'）':'')+' '+fmt(Date.now());
      const o=mkGame(ttl);
      if(h.setup)o.root.setup=h.setup;
      openGame(o);
      if(h.setup){o.root.st=h.st;cur=o.root;sel=null;open=null}
      save();
    }
    plStart(me);
  }
  function plOpenDlg(home,inGame){
    const c=PL.cfg;
    const canCur=!home&&!inGame&&view==='game';
    const ov=document.createElement('div');ov.className='ov';
    const sh=document.createElement('div');sh.className='sh';sh.style.cssText='max-height:86vh;overflow:auto';
    const hcpOpts=PL_HCP.map(h=>'<option value="'+h[0]+'"'+(c.hcp===h[0]?' selected':'')+'>'+h[1]+'</option>').join('');
    const timeOpts=[[0,'なし（無制限）'],[1,'1分'],[3,'3分'],[5,'5分'],[10,'10分'],[15,'15分'],[30,'30分'],[60,'60分']].map(a=>'<option value="'+a[0]+'"'+(Number(c.timeMin)===a[0]?' selected':'')+'>'+a[1]+'</option>').join('');
    const byoOpts=[[0,'なし'],[10,'10秒'],[20,'20秒'],[30,'30秒'],[60,'60秒']].map(a=>'<option value="'+a[0]+'"'+(Number(c.byoSec)===a[0]?' selected':'')+'>'+a[1]+'</option>').join('');
    const skillOpts=[[20,'20（最強）'],[18,'18'],[15,'15（強め）'],[12,'12'],[10,'10（普通）'],[7,'7'],[5,'5（弱め）'],[3,'3'],[0,'0（入門）']].map(a=>'<option value="'+a[0]+'"'+(Number(c.skill)===a[0]?' selected':'')+'>'+a[1]+'</option>').join('');
    const maxTh=Math.max(16,navigator.hardwareConcurrency||8);
    sh.innerHTML='<div style="font-weight:700;padding:10px 22px">'+(inGame?'AI対局のエンジン設定':'AIと対局：設定')+'</div>'
      +(inGame?'':'<div class="pl-sec">対局ルール</div><div class="st" style="padding:0 12px">'
        +(canCur?'<label><span>開始局面</span><select id="pl-from"><option value="cur" selected>いまの局面から</option><option value="new">新規対局（平手・駒落ち）</option></select></label>':'')
        +'<label><span>あなたの手番</span><select id="pl-side"><option value="0"'+(c.side==='0'?' selected':'')+'>先手（下手）</option><option value="1"'+(c.side==='1'?' selected':'')+'>後手（上手）</option><option value="r"'+(c.side==='r'?' selected':'')+'>ランダム</option></select></label>'
        +'<label id="pl-hcpr"><span>駒落ち</span><select id="pl-hcp">'+hcpOpts+'</select></label>'
        +'<label><span>持ち時間</span><select id="pl-tmin">'+timeOpts+'</select></label>'
        +'<label><span>秒読み</span><select id="pl-byo">'+byoOpts+'</select></label>'
        +'</div><div class="pl-note">※ 駒落ちは上手（後手側）の駒を落とし、上手から指し始めます。</div>')
      +'<div class="pl-sec">対局時のエンジン設定</div><div class="st" style="padding:0 12px">'
      +'<label><span>思考の制限</span><select id="pl-mode">'
        +'<option value="movetime"'+(c.mode==='movetime'?' selected':'')+'>思考時間（秒）</option>'
        +'<option value="depth"'+(c.mode==='depth'?' selected':'')+'>探索の深さ（手）</option>'
        +'<option value="nodes"'+(c.mode==='nodes'?' selected':'')+'>探索ノード数</option>'
        +'<option value="clock"'+(c.mode==='clock'?' selected':'')+'>持ち時間まかせ</option>'
      +'</select></label>'
      +'<label id="pl-vr"><span id="pl-vl">思考時間（秒）</span><input type="number" id="pl-val" step="0.5" min="0.2"></label>'
      +'<label><span>AIの強さ（SkillLevel）</span><select id="pl-sk">'+skillOpts+'</select></label>'
      +'<label><span>スレッド数（0=解析設定と同じ）</span><input type="number" id="pl-th" min="0" max="'+maxTh+'" value="'+(Number(c.th)||0)+'"></label>'
      +'</div>'
      +(!EN.ready&&!inGame?'<div class="pl-note">※ エンジン未起動です。「対局を開始」を押すと自動で起動します。</div>':'')
      +'<div class="ok" id="pl-ok">'+(inGame?'設定を反映':'対局を開始')+'</div>'
      +'<div id="pl-cancel" style="color:var(--sub);text-align:center">キャンセル</div>';
    ov.appendChild(sh);
    ov.onclick=e=>{if(e.target===ov)ov.remove()};
    document.body.appendChild(ov);

    const mEl=sh.querySelector('#pl-mode'),vRow=sh.querySelector('#pl-vr'),vLab=sh.querySelector('#pl-vl'),vIn=sh.querySelector('#pl-val');
    const syncMode=()=>{
      const m=mEl.value;
      if(m==='clock'){vRow.style.display='none';return}
      vRow.style.display='';
      if(m==='depth'){vLab.textContent='探索の深さ（1〜40）';vIn.step='1';vIn.min='1';vIn.max='40';vIn.value=c.depth}
      else if(m==='nodes'){vLab.textContent='探索ノード数';vIn.step='10000';vIn.min='100';vIn.max='50000000';vIn.value=c.nodes}
      else{vLab.textContent='思考時間（秒）';vIn.step='0.5';vIn.min='0.2';vIn.max='120';vIn.value=c.sec}
    };
    mEl.onchange=syncMode;
    syncMode();

    const fromEl=sh.querySelector('#pl-from'),hcpRow=sh.querySelector('#pl-hcpr');
    if(fromEl&&hcpRow){
      const syncFrom=()=>{hcpRow.style.display=fromEl.value==='cur'?'none':''};
      fromEl.onchange=syncFrom;
      syncFrom();
    }

    sh.querySelector('#pl-cancel').onclick=()=>ov.remove();
    sh.querySelector('#pl-ok').onclick=async()=>{
      if(!inGame){
        c.side=sh.querySelector('#pl-side').value;
        c.hcp=sh.querySelector('#pl-hcp').value;
        c.timeMin=Number(sh.querySelector('#pl-tmin').value)||0;
        c.byoSec=Number(sh.querySelector('#pl-byo').value)||0;
      }
      c.mode=mEl.value;
      const v=Number(vIn.value);
      if(c.mode==='depth')c.depth=Math.max(1,Math.min(40,Math.round(v||10)));
      else if(c.mode==='nodes')c.nodes=Math.max(100,Math.round(v||100000));
      else if(c.mode==='movetime')c.sec=Math.max(0.2,Math.min(120,v||1));
      c.skill=Math.max(0,Math.min(20,Math.round(Number(sh.querySelector('#pl-sk').value)||20)));
      c.th=Math.max(0,Math.min(maxTh,Math.round(Number(sh.querySelector('#pl-th').value)||0)));
      plSaveCfg();
      const fromCur=fromEl?fromEl.value==='cur':false;
      ov.remove();
      if(inGame){
        await plApplyEngOpts();
        toast('対局のエンジン設定を反映しました');
      }else{
        plGo(home,fromCur);
      }
    };
  }
  document.getElementById('pl-cfg').onclick=()=>{if(PL.on)plOpenDlg(false,true)};
  document.getElementById('pl-end').onclick=()=>plEnd();
  document.getElementById('pl-res').onclick=()=>{
    if(PL.over){plEnd();return}
    sheet([['本当に投了する',()=>plFinish('あなたが投了しました。AIの勝ちです')],['キャンセル',()=>{}]]);
  };
  document.getElementById('pl-undo').onclick=()=>{
    if(!PL.on||PL.think||PL.over||PL.starting){toast('いまは待ったできません');return}
    if(getSt(cur).side!==PL.me){toast('あなたの番のときだけ待ったできます');return}
    if(!(cur.par&&cur.par.par)){toast('これ以上戻せません');return}
    cur=cur.par.par;sel=null;open=null;
    rGame();
  };
  if(typeof tap==='function'){
    const oTap=tap;
    window.tap=function(x,y){
      if(PL.on&&!PL.over&&(PL.starting||getSt(cur).side!==PL.me)){toast(PL.starting?'エンジン起動中です':'AIの番です');return}
      return oTap.apply(this,arguments);
    };
  }
  const fa4=document.getElementById('fa4');
  if(fa4&&!document.getElementById('fa6')){
    const c=fa4.cloneNode(true);
    c.id='fa6';
    const sp=c.querySelectorAll('span');
    if(sp.length){sp[sp.length-1].textContent='AIと対局';if(sp.length>1)sp[0].textContent='☗'}else c.textContent='AIと対局';
    c.onclick=()=>{if(typeof fabClose==='function')fabClose();plOpenDlg(true,false)};
    fa4.parentNode.insertBefore(c,fa4.nextSibling);
  }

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
            const ix=items.findIndex(i=>i&&String(i[0]).indexOf('設定（')===0);
            items.splice(ix+1,0,PL.on?['AI対局を終了',()=>plEnd()]:['AIと対局',()=>plOpenDlg(false,false)]);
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

  function applyVars(){
    if(!MQ.matches)return;
    if(cfg.colBd)game.style.setProperty('--col-bd',cfg.colBd+'px');else game.style.removeProperty('--col-bd');
    if(cfg.colMl)game.style.setProperty('--col-ml',cfg.colMl+'px');else game.style.removeProperty('--col-ml');
    if(cfg.hBd)game.style.setProperty('--h-bd',cfg.hBd+'px');else game.style.removeProperty('--h-bd');
    if(cfg.hAng)game.style.setProperty('--h-ang',cfg.hAng+'px');else game.style.removeProperty('--h-ang');
    if(cfg.hCm)game.style.setProperty('--h-cm',cfg.hCm+'px');else game.style.removeProperty('--h-cm');
  }
  let syncQueued=false;
  function queueSync(){
    if(syncQueued)return;
    syncQueued=true;
    requestAnimationFrame(()=>{syncQueued=false;syncBoard()});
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
    // Dock placement (only move panels when their place actually changes)
    if(cfg.angDock==='bw'){if(pAng.parentNode!==dockBw)dockBw.insertBefore(pAng,dockBw.firstChild)}
    else if(pAng.parentNode!==an||an.firstChild!==pAng){an.insertBefore(pAng,an.firstChild)}
    if(cfg.cmDock==='bw'){if(pCm.parentNode!==dockBw)dockBw.appendChild(pCm)}
    else if(pCm.parentNode!==rt||pCm.nextSibling!==an){rt.insertBefore(pCm,an)}

    // Hide/show panels
    ml.classList.toggle('lp-hidden',!!cfg.hide.ml);
    hCol2.classList.toggle('lp-hidden',!!cfg.hide.ml);
    pCm.classList.toggle('lp-hidden',!!cfg.hide.cm);
    pAng.classList.toggle('lp-hidden',!!cfg.hide.ang);
    pAnr.classList.toggle('lp-hidden',!!cfg.hide.anr);

    const visibleInDock=[...dockBw.children].some(c=>!c.classList.contains('lp-hidden'));
    dockBw.classList.toggle('has-items',visibleInDock);

    applyVars();
    renderRestoreButtons();
    refreshSelect();
    queueSync();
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
        applyVars();
        queueSync();
      };
      const up=()=>{
        handle.classList.remove('active');
        handle.removeEventListener('pointermove',move);
        handle.removeEventListener('pointerup',up);
        handle.removeEventListener('pointercancel',up);
        saveCfg();
        queueSync();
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
  bindDrag(hAng,'y',()=>pAng.getBoundingClientRect().height,v=>{cfg.hAng=Math.max(70,Math.min(1200,Math.round(v)))},()=>{cfg.hAng=135});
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
