(function(){
  if(typeof rGraph!=='function')return;
  var orig=rGraph;
  function grid(sv,H){
    var W=sv.viewBox.baseVal.width,L=40,R=8,N=20,h='',m,x;
    try{N=Math.max(path().length,20)}catch(e){}
    var Y=function(v){return H/2-v/2000*(H/2-10)};
    [-1500,-500,500,1500].forEach(function(v){
      h+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" style="stroke:var(--sub);stroke-width:1;opacity:.18"/>';
    });
    [-2000,-1000,0,1000,2000].forEach(function(v){
      h+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" style="stroke:var(--sub);stroke-width:1.4;opacity:.5"/>';
    });
    for(m=50;m<=N;m+=50){
      x=(L+(W-L-R)*m/N).toFixed(1);
      h+='<line x1="'+x+'" x2="'+x+'" y1="2" y2="'+(H-2)+'" style="stroke:var(--sub);stroke-width:1;opacity:.35" stroke-dasharray="3 3"/>';
      h+='<text x="'+(+x+2)+'" y="'+(H-2)+'" style="fill:var(--sub);opacity:.65;font-size:9px">'+m+'</text>';
    }
    var first=sv.querySelector('path');
    if(first)first.insertAdjacentHTML('beforebegin',h);
  }
  function post(){
    var e=document.getElementById('ang');
    if(!e)return;
    var sv=e.querySelector('svg');
    if(!sv||sv.dataset.kl)return;
    sv.dataset.kl='1';
    var H=sv.viewBox.baseVal.height;
    try{grid(sv,H)}catch(x){}
    var kinds={};
    try{Object.keys(JC).forEach(function(k){kinds[String(JC[k]).toLowerCase()]=k})}catch(x){return}
    var rings=[].slice.call(sv.querySelectorAll('circle[fill="none"]'));
    if(!rings.length)return;
    var pts=rings.map(function(r){
      var c=r.getAttribute('stroke')||'#888';
      return {x:+r.getAttribute('cx'),y:+r.getAttribute('cy'),c:c,k:kinds[c.toLowerCase()]||'bad'};
    });
    rings.forEach(function(r){r.remove()});
    sv.querySelectorAll('circle[r="3.6"]').forEach(function(d){
      var x=+d.getAttribute('cx');
      var hit=pts.some(function(p){return Math.abs(p.x-x)<0.6});
      if(hit){d.setAttribute('r','4.4')}
      else{d.setAttribute('r','2.6');d.setAttribute('opacity','.4')}
    });
    var s=4.2,h='';
    pts.forEach(function(p){
      var top=p.k==='good',my=top?9:H-9,x=p.x.toFixed(1),sh='';
      h+='<line x1="'+x+'" y1="'+(top?my+s:my-s)+'" x2="'+x+'" y2="'+p.y.toFixed(1)+'" stroke="'+p.c+'" stroke-width="1" opacity=".45"/>';
      if(p.k==='good'){
        sh='<path d="M'+x+' '+(my-s)+'L'+(+x+s)+' '+(my+s)+'L'+(x-s)+' '+(my+s)+'Z"/>';
      }else if(p.k==='q'){
        sh='<path d="M'+x+' '+(my-s)+'L'+(+x+s)+' '+my+'L'+x+' '+(my+s)+'L'+(x-s)+' '+my+'Z"/>';
      }else if(p.k==='big'){
        var d='M'+(x-s)+' '+(my-s)+'L'+(+x+s)+' '+(my+s)+'M'+(+x+s)+' '+(my-s)+'L'+(x-s)+' '+(my+s);
        h+='<path d="'+d+'" fill="none" stroke="#fff" stroke-width="4.8" stroke-linecap="round"/><path d="'+d+'" fill="none" stroke="'+p.c+'" stroke-width="2.6" stroke-linecap="round"/>';
        return;
      }else{
        sh='<path d="M'+(x-s)+' '+(my-s)+'L'+(+x+s)+' '+(my-s)+'L'+x+' '+(my+s)+'Z"/>';
      }
      h+='<g fill="'+p.c+'" stroke="#fff" stroke-width=".8" stroke-linejoin="round">'+sh+'</g>';
    });
    var cur=sv.querySelector('#gcur');
    if(cur)cur.insertAdjacentHTML('beforebegin',h);
    else sv.insertAdjacentHTML('beforeend',h);
  }
  window.rGraph=function(){
    var r=orig.apply(this,arguments);
    try{post()}catch(e){}
    return r;
  };
})();
