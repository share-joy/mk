/* 分享版：畫筆＋聚光燈（2026-12-21）
   版面（老師 12/21）：聚光燈在上方工具列；筆的顏色常駐在下方翻頁列，點顏色就能直接畫，點「✋」回到一般點選。
   畫筆：每頁一張畫布貼在頁面上（跟著頁面捲動），筆跡以向量存起來，換頁再回來還在；Apple Pencil 用過後手指不畫（防手掌）。
   聚光燈：滑鼠移動／手指拖曳移動光圈；點一下會點到下面的東西（可開答案）；小中大或 Ctrl＋滾輪調大小。
   鍵盤：P 筆開關、E 橡皮擦、Z 復原、L 聚光燈、Esc 關工具。 */
(function(){
  var $=function(id){return document.getElementById(id);};
  var COLORS=[['#d62828','紅'],['#1d4ed8','藍'],['#15803d','綠'],['#2b2420','黑'],['#f4c430','螢光黃']],WIDTHS=[3,6,12];
  var st={pen:false,er:false,color:COLORS[0][0],w:WIDTHS[1],spot:false,r:180,pencil:false};
  var strokes={},cur=null;
  function all(sel,f){[].forEach.call(document.querySelectorAll(sel),f);}

  /* ---------- 上方：聚光燈 ---------- */
  var top=document.querySelector('.top'),sp=top&&top.querySelector('.sp');
  var sb=document.createElement('span');sb.className='tk-spot';
  sb.innerHTML='<button id="tkSpot" type="button" title="聚光燈（L）">🔦 聚光燈</button><span class="rs"><button type="button" data-r="110">小</button><button type="button" data-r="180" class="on">中</button><button type="button" data-r="280">大</button></span>';
  if(top)top.insertBefore(sb,sp||null);

  /* ---------- 下方：筆的顏色常駐在翻頁列 ---------- */
  var nav=document.querySelector('.nav'),num=$('num');
  var pal=document.createElement('div');pal.className='tk-pal';
  pal.innerHTML='<button id="tkHand" class="hand on" type="button" title="一般點選（不畫）">✋ 點選</button><span class="sep"></span>'+
    COLORS.map(function(c){return '<button class="sw" type="button" data-c="'+c[0]+'" style="background:'+c[0]+'" title="'+c[1]+'筆（P）"></button>';}).join('')+
    '<span class="sep"></span>'+WIDTHS.map(function(w,i){return '<button class="wd tool'+(i===1?' on':'')+'" type="button" data-w="'+w+'" title="粗細"><i style="width:'+(w+4)+'px;height:'+(w+4)+'px"></i></button>';}).join('')+
    '<span class="sep"></span><button id="tkEr" class="tool" type="button" title="橡皮擦（E）">🧽</button><button id="tkUndo" class="tool" type="button" title="復原（Z）">↶</button><button id="tkClr" class="tool" type="button" title="清掉這一頁">🗑</button>';
  if(nav)nav.insertBefore(pal,num||null);
  var spot=document.createElement('div');spot.id='spot';document.body.appendChild(spot);

  function sync(){
    var b=document.body;b.classList.toggle('ink-on',st.pen);b.classList.toggle('ink-er',st.pen&&st.er);b.classList.toggle('spot-on',st.spot);
    $('tkHand').classList.toggle('on',!st.pen);$('tkSpot').classList.toggle('on',st.spot);$('tkEr').classList.toggle('on',st.pen&&st.er);
    all('.tk-pal .sw',function(x){x.classList.toggle('on',st.pen&&!st.er&&x.dataset.c===st.color);});
    spot.style.setProperty('--r',st.r+'px');
    if(st.pen)ensure(actPage());
  }
  function setPen(v){st.pen=v;if(v)st.spot=false;else st.er=false;sync();}
  function setSpot(v){st.spot=v;if(v)st.pen=false;sync();}
  $('tkSpot').onclick=function(){setSpot(!st.spot);};
  $('tkHand').onclick=function(){setPen(false);};
  $('tkEr').onclick=function(){if(!st.pen)st.pen=true;st.er=!st.er;sync();};
  $('tkUndo').onclick=undo;
  $('tkClr').onclick=function(){var p=actPage();if(!p)return;strokes[key(p)]=[];redraw(p);};
  all('.tk-pal .sw',function(b){b.onclick=function(){st.color=b.dataset.c;st.er=false;setPen(true);};});
  all('.tk-pal .wd',function(b){b.onclick=function(){st.w=+b.dataset.w;all('.tk-pal .wd',function(x){x.classList.toggle('on',x===b);});if(!st.pen)setPen(true);};});
  all('.tk-spot [data-r]',function(b){b.onclick=function(){st.r=+b.dataset.r;all('.tk-spot [data-r]',function(x){x.classList.toggle('on',x===b);});sync();};});

  /* ---------- 畫筆 ---------- */
  function actPage(){return document.querySelector('#stage .pg.act');}
  function key(p){return p.getAttribute('data-i');}
  var ro=window.ResizeObserver?new ResizeObserver(function(es){es.forEach(function(e){if(e.target._cv)fit(e.target);});}):null;
  function ensure(p){
    if(!p)return null;
    if(!p._cv){var c=document.createElement('canvas');c.className='ink-cv';p.appendChild(c);p._cv=c;bind(c,p);if(ro)ro.observe(p);}
    fit(p);return p._cv;
  }
  function fit(p){
    var c=p._cv,d=window.devicePixelRatio||1;
    c.style.display='none';var w=p.scrollWidth,h=p.scrollHeight;c.style.display='';   // 量頁面大小時不算畫布自己，畫面變窄才縮得回來
    if(c._w===w&&c._h===h)return;
    c._w=w;c._h=h;c.style.width=w+'px';c.style.height=h+'px';c.width=Math.round(w*d);c.height=Math.round(h*d);redraw(p);
  }
  function paint(ctx,s){
    var pts=s.pts;if(!pts.length)return;
    ctx.globalCompositeOperation=s.er?'destination-out':'source-over';
    ctx.strokeStyle=s.c;ctx.lineWidth=s.er?s.w*4:(s.c==='#f4c430'?s.w*2.5:s.w);ctx.lineCap='round';ctx.lineJoin='round';
    ctx.globalAlpha=(s.c==='#f4c430'&&!s.er)?.45:1;
    ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
    if(pts.length===1)ctx.lineTo(pts[0][0]+.1,pts[0][1]);
    for(var i=1;i<pts.length-1;i++){var mx=(pts[i][0]+pts[i+1][0])/2,my=(pts[i][1]+pts[i+1][1])/2;ctx.quadraticCurveTo(pts[i][0],pts[i][1],mx,my);}
    if(pts.length>1)ctx.lineTo(pts[pts.length-1][0],pts[pts.length-1][1]);
    ctx.stroke();ctx.globalAlpha=1;
  }
  function redraw(p){
    var c=p._cv;if(!c)return;var ctx=c.getContext('2d'),d=window.devicePixelRatio||1;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,c.width,c.height);ctx.setTransform(d,0,0,d,0,0);
    (strokes[key(p)]||[]).forEach(function(s){paint(ctx,s);});
  }
  function bind(c,p){
    function pt(e){var r=c.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
    c.addEventListener('pointerdown',function(e){
      if(!st.pen)return;
      if(e.pointerType==='pen'&&!st.pencil){st.pencil=true;document.body.classList.add('ink-pencil');}
      if(st.pencil&&e.pointerType==='touch')return;   // 用 Pencil 時手指不畫
      e.preventDefault();c.setPointerCapture(e.pointerId);
      cur={c:st.color,w:st.w,er:st.er,pts:[pt(e)]};(strokes[key(p)]=strokes[key(p)]||[]).push(cur);redraw(p);
    });
    c.addEventListener('pointermove',function(e){
      if(!cur)return;var ev=e.getCoalescedEvents?e.getCoalescedEvents():[e];if(!ev.length)ev=[e];
      ev.forEach(function(x){cur.pts.push(pt(x));});
      redraw(p);
    });
    function end(){if(cur){cur=null;redraw(p);}}
    c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
  }
  function undo(){var p=actPage();if(!p)return;var a=strokes[key(p)];if(a&&a.length){a.pop();redraw(p);}}
  var stage=$('stage');
  if(stage)new MutationObserver(function(){var p=actPage();if(st.pen)ensure(p);else if(p&&p._cv)fit(p);}).observe(stage,{subtree:true,attributes:true,attributeFilter:['class']});

  /* ---------- 聚光燈 ---------- */
  var down=null;
  function mv(x,y){spot.style.setProperty('--x',x+'px');spot.style.setProperty('--y',y+'px');}
  mv(innerWidth/2,innerHeight/2);
  document.addEventListener('pointermove',function(e){if(st.spot&&(e.pointerType==='mouse'||down))mv(e.clientX,e.clientY);});
  spot.addEventListener('pointerdown',function(e){down={x:e.clientX,y:e.clientY};spot.setPointerCapture(e.pointerId);mv(e.clientX,e.clientY);});
  spot.addEventListener('pointerup',function(e){
    var d=down;down=null;if(!d)return;
    if(Math.abs(e.clientX-d.x)+Math.abs(e.clientY-d.y)<10){   // 點一下＝點到下面
      spot.style.display='none';var el=document.elementFromPoint(e.clientX,e.clientY);spot.style.display='';
      if(el)el.click();
    }
  });
  spot.addEventListener('wheel',function(e){
    if(e.ctrlKey||e.shiftKey){e.preventDefault();st.r=Math.max(70,Math.min(500,st.r+(e.deltaY<0?20:-20)));sync();return;}
    var s=$('stage');if(s)s.scrollTop+=e.deltaY;
  },{passive:false});

  /* ---------- 鍵盤 ---------- */
  document.addEventListener('keydown',function(e){
    if(e.target.closest&&e.target.closest('input,textarea,select'))return;
    var k=(e.key||'').toLowerCase();
    if(k==='escape'&&(st.pen||st.spot)){e.stopImmediatePropagation();setPen(false);setSpot(false);return;}
    if(e.ctrlKey||e.metaKey){if(k==='z'&&st.pen){e.preventDefault();undo();}return;}
    if(k==='p')setPen(!st.pen);else if(k==='l')setSpot(!st.spot);
    else if(k==='e'&&st.pen){st.er=!st.er;sync();}else if(k==='z'&&st.pen)undo();
  },true);
  sync();
})();
