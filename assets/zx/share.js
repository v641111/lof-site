/* Lots drawn as dots, and a page's result as a picture to save or share. Drawn in the browser; nothing is uploaded.
   ZShare(button, spec): spec() gives a sentence when there is nothing to share yet, or
   {file,title,stamp,legend?,lead?:[number,label,line],bars?:[[label,[[share,colour]]]],cards:[card],note}
   card: {name,sub,right,rsub,col?,  dot+facts (one IPO in a plan)  or  tiers+foot (three sizes)}, or {head} / {line:[name,...]}
   or a chart of its own: {file,title,sub?,num?:[number,change,colour,line],legend?,url?,disc?,plot(w,wide)} where plot gives
   {h,html,cls?,box?}: the inside of an <svg> w wide and h high, which is traced with the page's own styles; box is
   the class of the element around it, when those styles depend on one. ZShare.rows draws named bars for a plot, ZShare.map tiles.
   Upright by default, sideways first with side:true; the dialog switches. A text with data-turn reads downwards. */
var ZShare=(function(){
var T=Z.T,W=450,M=22,CJK='"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif',INK='#0c0d20',CARD='#181a38',TX='#f0f1ff',MID='#b3b6da',DIM='#8f92bd',OFF='#2f3264';
var pics=null,dlg=null,now=null,cur=null,wide=false,job=0;
/* one fixed shuffle of 100 places, so a lower chance always lights a subset of a higher one */
var ORD=(function(){var a=[],s=7;for(var i=0;i<100;i++)a.push(i);for(i=99;i>0;i--){s=(s*1103515245+12345)%2147483648;var j=Math.floor(s/2147483648*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a})();
/* 100 applicants; v is the average number of lots each receives, so below one it is how many of them get a lot */
function dots(c,x,y,w,cols,v,col,part){var p=w/cols,r=p*.33,on=Math.min(100,v*100)*(part==null?1:part);
 ORD.forEach(function(k,i){var a=Math.max(0,Math.min(1,on-i)),cx=x+(k%cols+.5)*p,cy=y+(Math.floor(k/cols)+.5)*p;
  if(a<1){c.globalAlpha=1;c.fillStyle=OFF;c.beginPath();c.arc(cx,cy,r*.8,0,7);c.fill()}
  if(a>0){c.fillStyle=col;c.globalAlpha=.22*a;c.beginPath();c.arc(cx,cy,r*1.55,0,7);c.fill();c.globalAlpha=Math.max(.35,a);c.beginPath();c.arc(cx,cy,r*1.05,0,7);c.fill()}});c.globalAlpha=1}
/* fills every <canvas class="dm" data-v data-k>; the dots light up once, when first seen */
function field(el){var cs=[].slice.call(el.querySelectorAll('canvas.dm'));
 function one(cv,part){var w=cv.clientWidth,q=Math.min(3,devicePixelRatio||1);if(!w)return;if(cv.width!==Math.round(w*q)){cv.width=cv.height=Math.round(w*q)}var c=cv.getContext('2d');c.setTransform(q,0,0,q,0,0);c.clearRect(0,0,w,w);dots(c,0,0,w,10,+cv.dataset.v,cv.dataset.k,part)}
 cs.forEach(function(cv){one(cv,Z.still?1:0)});
 if(!Z.still&&window.IntersectionObserver){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;io.unobserve(e.target);var cv=e.target,t0=performance.now();cv.dataset.on=1;(function step(){var t=Math.min(1,(performance.now()-t0)/900);one(cv,1-Math.pow(1-t,3));if(t<1)requestAnimationFrame(step)})()})},{threshold:.2});cs.forEach(function(cv){io.observe(cv)})}
 else cs.forEach(function(cv){one(cv,1)});
 var last=innerWidth;addEventListener('resize',function(){if(innerWidth!==last){last=innerWidth;cs.forEach(function(cv){one(cv,cv.dataset.on||Z.still?1:0)})}})}

function pic(src){return new Promise(function(ok){var i=new Image();i.onload=function(){ok(i)};i.onerror=function(){ok(null)};i.src=src})}
/* the drawings have no width of their own, which some browsers need before they will draw them */
function vec(u,w,h){return fetch(u).then(function(r){return r.text()}).then(function(s){return pic('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.replace('<svg ','<svg width="'+w+'" height="'+h+'" ')))}).catch(function(){return null})}
function art(){return pics||(pics=Promise.all([vec('/assets/logo.svg',1250,503),pic('/assets/wechat-qr.png'),vec('/assets/zx/wheel.svg',1200,1200)]))}
function fonts(s){if(!document.fonts)return Promise.resolve();
 var t=JSON.stringify(s)+'公众号珍兴资本仅供参考不构成投资建议「」';
 return Promise.race([Promise.all([400,500,700,900].map(function(w){return document.fonts.load(w+' 20px "Noto Sans SC"',t)}).concat([500,700,800].map(function(w){return document.fonts.load(w+' 20px Archivo',t)}))),new Promise(function(ok){setTimeout(ok,3000)})]).catch(function(){})}
/* an svg redrawn shape by shape, because one loaded as a picture cannot use the page's fonts */
function trace(c,g,x,y,w){var d=document.createElement('div');d.className=g.box||'';d.style.cssText='position:absolute;left:-9999px;top:0;width:'+w+'px';
 d.innerHTML='<svg class="'+(g.cls||'')+'" width="'+w+'" height="'+g.h+'" style="width:'+w+'px;height:'+g.h+'px">'+g.html+'</svg>';(document.querySelector('main')||document.body).appendChild(d);
 function ink(v,e){var m=/url\("?(#[^")]+)/.exec(v);if(!m)return v;var b=e.getBBox(),q=c.createLinearGradient(0,b.y,0,b.y+b.height);[].forEach.call(document.querySelectorAll(m[1]+' stop'),function(t){var k=getComputedStyle(t),r=k.stopColor.match(/[\d.]+/g);q.addColorStop(+t.getAttribute('offset'),'rgba('+r.slice(0,3).join(',')+','+k.stopOpacity+')')});return q}
 function walk(e,o){var k=getComputedStyle(e),t=e.tagName,n=function(p){return +e.getAttribute(p)||0},p;o*=+k.opacity;if(t==='defs'||k.display==='none')return;if(t==='g'||t==='svg'){[].forEach.call(e.children,function(q){walk(q,o)});return}
  if(t==='text'){c.globalAlpha=o;c.font=k.fontWeight+' '+k.fontSize+' '+k.fontFamily;c.textAlign={middle:'center',end:'right'}[k.textAnchor]||'left';if(k.stroke!=='none'&&/^stroke/.test(k.paintOrder)){c.strokeStyle=k.stroke;c.lineWidth=parseFloat(k.strokeWidth);c.lineJoin='round';c.strokeText(e.textContent,n('x'),n('y'))}c.fillStyle=k.fill;if(e.dataset.turn){c.save();c.translate(n('x'),n('y'));c.rotate(Math.PI/2);c.fillText(e.textContent,0,0);c.restore()}else c.fillText(e.textContent,n('x'),n('y'));return}
  /* <image data-from="selector">: a picture the page already shows, with rounded corners */
  if(t==='image'){var im=document.querySelector(e.dataset.from),z=n('width'),X0=n('x'),Y0=n('y'),R=n('rx');if(im&&im.complete&&im.naturalWidth){c.save();c.globalAlpha=o;c.beginPath();c.moveTo(X0+R,Y0);c.arcTo(X0+z,Y0,X0+z,Y0+z,R);c.arcTo(X0+z,Y0+z,X0,Y0+z,R);c.arcTo(X0,Y0+z,X0,Y0,R);c.arcTo(X0,Y0,X0+z,Y0,R);c.clip();c.drawImage(im,X0,Y0,z,z);c.restore()}return}
  if(t==='path')p=new Path2D(e.getAttribute('d'));else{p=new Path2D();if(t==='line'){p.moveTo(n('x1'),n('y1'));p.lineTo(n('x2'),n('y2'))}else if(t==='polyline'||t==='polygon'){(e.getAttribute('points').match(/-?[\d.]+/g)||[]).forEach(function(v,i,a){if(i%2)p[i>1?'lineTo':'moveTo'](+a[i-1],+v)});if(t==='polygon')p.closePath()}else if(t==='circle')p.arc(n('cx'),n('cy'),n('r'),0,7);else{var X=n('x'),Y=n('y'),w=n('width'),h=n('height'),r=Math.min(n('rx'),w/2,h/2);p.moveTo(X+r,Y);p.arcTo(X+w,Y,X+w,Y+h,r);p.arcTo(X+w,Y+h,X,Y+h,r);p.arcTo(X,Y+h,X,Y,r);p.arcTo(X,Y,X+w,Y,r);p.closePath()}}
  if(k.fill!=='none'){c.globalAlpha=o*k.fillOpacity;c.fillStyle=ink(k.fill,e);c.fill(p)}
  if(k.stroke!=='none'){c.globalAlpha=o*k.strokeOpacity;c.strokeStyle=k.stroke;c.lineWidth=parseFloat(k.strokeWidth);c.lineJoin=k.strokeLinejoin;c.lineCap=k.strokeLinecap;c.setLineDash(k.strokeDasharray==='none'?[]:k.strokeDasharray.split(',').map(parseFloat));c.stroke(p);c.setLineDash([])}}
 c.save();c.translate(x,y);try{walk(d.firstChild,1)}finally{c.restore();d.remove()}}
function paint(c,s,H,a){
 function f(w,z){c.font=w+' '+z+'px Archivo,'+CJK}
 function put(t,x,y,w,z,col,al,max){f(w,z);c.fillStyle=col;c.textAlign=al||'left';t=String(t);if(max&&c.measureText(t).width>max){while(t.length>1&&c.measureText(t+'…').width>max)t=t.slice(0,-1);t+='…'}c.fillText(t,x,y);return c.measureText(t).width}
 function box(x,y,w,h,r,col){c.fillStyle=col;c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.fill()}
 function glow(x,y,r,rgb,o){var g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+rgb+','+o+')');g.addColorStop(1,'rgba('+rgb+',0)');c.fillStyle=g;c.fillRect(0,0,W,H)}
 function wrap(t,x,y,w,z,col,max,lh){f(w,z);var l='',k=t.match(/[（「《“]*(?:[\x21-\x7e]+|[\s\S])[，。；、：）」》”]*\s?/g)||[];k.forEach(function(m){if(!l)m=m.replace(/^\s+/,'');if(l&&c.measureText(l+m).width>max){put(l,x,y,w,z,col);l='';y+=lh}l+=m});put(l,x,y,w,z,col);return y}
 function bars(X,w){s.bars.forEach(function(b){if(b[0]){put(b[0],X,y+12,400,11.5,MID);y+=18}box(X,y,w,16,4,OFF);var x=X;b[1].forEach(function(k){var u=Math.max(3,w*k[0]);box(x,y,Math.max(2,u-2),16,Math.min(4,u/3),k[1]);if(u>44)put(Math.round(k[0]*100)+'%',x+7,y+12,700,11,INK);x+=u});y+=24});y-=8}
 /* one IPO at X, y in a box of w by h; big draws the three fields of dots ten by ten */
 function card(r,X,y,w,h,big){
  if(r.line){box(X,y,w,34,8,'rgba(24,26,56,.75)');put(r.line[0],X+14,y+22,700,13.5,MID,'left',118);r.line.slice(1).forEach(function(t,i){c.fillStyle=s.legend[i][1];c.globalAlpha=.75;c.beginPath();c.arc(X+146+i*87,y+17,3.5,0,7);c.fill();c.globalAlpha=1;put(t,X+155+i*87,y+22,700,13.5,MID)});return}
  var P=16,x=X+P,R=X+w-P;box(X,y,w,h,10,CARD);if(r.col)box(X,y+16,4,h-32,2,r.col);
  var rw=put(r.right,R,y+31,800,19,TX,'right');put(r.name,x,y+31,700,19,TX,'left',R-x-rw-14);
  rw=put(r.rsub,R,y+50,400,11.5,MID,'right');put(r.sub,x,y+50,400,11.5,DIM,'left',R-x-rw-12);
  if(r.tiers){var g=(R-x+14)/3,q=(g-14)/(big?1:4);r.tiers.forEach(function(t,i){var tx=x+g*i;dots(c,tx,y+64,g-14,big?10:20,t[0],t[3]);put(t[1],tx,y+64+q+25,800,22,TX);put(t[2],tx,y+64+q+41,400,10.5,MID,'left',g-6)});put(r.foot,x,y+h-14,400,11.5,DIM,'left',R-x)}
  else{var d=h-78,e=h-158,cw=e?(R-x-d-18)/2:142;dots(c,x-2,y+64,d,10,r.dot,r.col);r.facts.forEach(function(t,i){var tx=x+d+18+(i%2)*cw,ty=y+74+e*.2+Math.floor(i/2)*(46+e*.55);put(t[0],tx,ty,400,11,DIM);var vw=put(t[1],tx,ty+20,800,18,TX);if(t[2])put(t[2],tx+vw+7,ty+19,400,10.5,MID,'left',cw-10-vw)})}}
 function sign(y,X,w){if(a[1]){box(X+w-60,y-2,60,60,6,'#fff');c.drawImage(a[1],X+w-58,y,56,56)}
  put(s.url||'zxcapitalgroup.com',X,y+13,700,14,TX,'left',w-70);put(T('公众号「珍兴资本」','WeChat: 珍兴资本'),X,y+33,500,12,MID);put((s.disc||T('仅供参考，不构成投资建议','For reference only, not investment advice'))+(s.lead&&!wide?T('  ',' · ')+s.stamp:''),X,y+53,400,10.5,DIM,'left',w-70)}
 /* the account name over everything, just visible */
 function mark(){c.save();c.translate(W/2,H/2);c.rotate(-.38);f(700,16);c.fillStyle='rgba(205,198,255,.05)';c.textAlign='center';
  for(var n=0,D=Math.max(W,H),v=-D;v<D;v+=104,n++)for(var q=-5;q<6;q++)c.fillText(T('公众号 珍兴资本','ZX Capital 珍兴资本'),q*236+(n%2?118:0),v);c.restore()}
 var y=26;
 if(s.fig){
  /* one chart: headline and figure above it, sign-off below; sideways the figure stands on the right */
  var m=wide?36:M;W=wide?1000:450;ground();y=wide?34:26;if(a[0])c.drawImage(a[0],m,y-4,79.5,32);
  var tw=W-2*m;if(wide&&s.num){f(800,54);var nw=c.measureText(s.num[0]).width;f(700,20);tw-=Math.max(300,nw+c.measureText(s.num[1]).width+44)}var tz=wide?32:27,t1=tz;f(900,tz);while(t1>21&&c.measureText(s.title).width>tw)f(900,--t1);if(c.measureText(s.title).width<=tw)tz=t1;y=wrap(s.title,m,y+(wide?74:72),900,tz,TX,tw,wide?42:35);
  if(s.num){var nx=wide?W-m:m,ny=wide?96:y+62,dw;if(wide){dw=s.num[1]?put(s.num[1],nx,ny,700,20,s.num[2],'right'):-12;put(s.num[0],nx-dw-12,ny,800,54,TX,'right');put(s.num[3],nx,ny+24,400,12,MID,'right',300)}
   else{dw=put(s.num[0],nx,ny,800,54,TX);put(s.num[1],nx+dw+12,ny,700,20,s.num[2]);put(s.num[3],nx,ny+23,400,12,MID,'left',W-2*m);y=ny+23}}
  if(s.sub){var sz=wide?14:12.5;f(400,sz-1);if(c.measureText(s.sub).width<=tw){f(400,sz);if(c.measureText(s.sub).width>tw)sz-=1}y=wrap(s.sub,m,y+(wide?28:25),400,sz,MID,tw,wide?22:19)}
  if(s.legend){y+=26;var qx=m;s.legend.forEach(function(k){f(500,12);if(qx>m&&qx+14+c.measureText(k[0]).width>W-m){qx=m;y+=20}c.fillStyle=k[1];if(k[2]){c.fillRect(qx-1,y-5,5,2);c.fillRect(qx+6,y-5,5,2)}else{c.beginPath();c.arc(qx+4.5,y-4,4.5,0,7);c.fill()}qx+=14+put(k[0],qx+14,y,500,12,TX)+18})}
  y+=wide?22:20;trace(c,s.fig,m,y,W-2*m);y+=s.fig.h+(wide?30:26);sign(y,m,W-2*m);mark();return y+58+(wide?30:22)}
 if(wide){
  /* sideways: headline, note and sign-off on the left, the IPOs on the right in one or two columns */
  var N=s.cards.filter(function(r){return r.dot!=null||r.tiers}),L=s.cards.filter(function(r){return r.line}),hd=s.cards.filter(function(r){return r.head})[0],tr=N.some(function(r){return r.tiers});
  var cols=N.length>3?2:1,cw=tr?406:cols>1?450:420,A=274,X0=M+A+30,rows=Math.ceil(N.length/cols),lr=Math.ceil(L.length/cols);W=X0+cols*(cw+12)-12+M;
  var tail=L.length?(hd?30:0)+lr*40:0,big=tr&&rows*276+tail+2*M<=W/1.55,h=tr?big?266:178:cols>1?200:158,rh=rows*(h+10)-10+(tail?tail+(rows?6:-6):0);
  ground();if(a[0])c.drawImage(a[0],M,y-4,79.5,32);
  y+=s.lead?66:80;y=wrap(s.title,M,y,900,s.lead?22:cols>1?38:27,TX,A,s.lead?28:cols>1?46:34);
  if(s.lead){y+=58;put(s.lead[0],M,y,800,56,TX,'left',A);y+=22;y=wrap(s.lead[1],M,y,400,12.5,MID,A,18);y=wrap(s.lead[2],M,y+19,400,12.5,MID,A,18)}
  y=wrap(s.stamp,M,y+(s.lead?19:24),400,12,s.lead?DIM:MID,A,17);
  if(s.bars){y+=16;bars(M,A)}
  if(s.legend){y+=12;s.legend.forEach(function(k){y+=25;c.fillStyle=k[1];c.beginPath();c.arc(M+4.5,y-4.5,4.5,0,7);c.fill();put(k[0],M+15,y,500,14,TX)})}
  if(s.note)y=wrap(s.note,M,y+32,400,cols>1?13:11.5,MID,A,cols>1?21:18);
  var need=Math.max(y+24+58+M,rh+2*M,W/(cols>1?2.1:1.85));sign(H-M-58,M,A);
  var t=Math.max(M,(H-rh)/2);N.forEach(function(r,i){card(r,X0+(i%cols)*(cw+12),t+Math.floor(i/cols)*(h+10),cw,h,big)});
  if(L.length){t+=rows*(h+10)-4;if(!rows)t+=4;if(hd){put(hd.head,X0,t+16,700,13,MID);t+=28}L.forEach(function(r,i){card(r,X0+(i%cols)*(cw+12),t+Math.floor(i/cols)*40,cw)})}
  mark();return need}
 W=450;ground();
 function ground(){c.fillStyle=INK;c.fillRect(0,0,W,H);glow(W*.95,0,330,'122,88,214',.62);glow(W*.35,-60,260,'63,169,204',.26);glow(0,H,300,'122,88,214',.3);
 if(a[2]){c.save();c.translate(W-38,58);c.rotate(.35);c.globalAlpha=.34;c.drawImage(a[2],-125,-125,250,250);c.restore()}}
 if(a[0])c.drawImage(a[0],M,y-4,79.5,32);
 y+=72;put(s.title,M,y,900,s.lead?21:29,TX);
 if(s.lead){y+=59;put(s.lead[0],M,y,800,60,TX);y+=25;var lw=put(s.lead[1],M,y,400,12.5,MID);put(s.lead[2],W-M,y,400,12.5,MID,'right',W-2*M-lw-12)}
 else{y+=22;put(s.stamp,M,y,400,12,MID)}
 if(s.bars){y+=16;bars(M,W-2*M)}
 if(s.legend){y+=24;var lx=M;s.legend.forEach(function(k){c.fillStyle=k[1];c.beginPath();c.arc(lx+4.5,y-4,4.5,0,7);c.fill();lx+=14+put(k[0],lx+14,y,500,12,TX)+18})}
 y+=16;
 s.cards.forEach(function(r){
  if(r.head){y+=20;put(r.head,M,y,700,13,MID);y+=10;return}
  if(r.line){card(r,M,y,W-2*M);y+=40;return}
  var h=r.tiers?178:158;card(r,M,y,W-2*M,h);
  y+=h+10});
 y+=14;if(s.note)y=wrap(s.note,M,y,400,11.5,MID,W-2*M,18)+18;
 sign(y,M,W-2*M);mark();return y+58+22}
/* not toBlob: it waits for the page to go idle, up to seven seconds on a busy one */
function png(u){var b=atob(u.split(',')[1]),n=b.length,a=new Uint8Array(n);while(n--)a[n]=b.charCodeAt(n);return new Blob([a],{type:'image/png'})}
function draw(s,side){if(s.plot)s.fig=s.plot(side?928:406,side);return Promise.all([art(),fonts(s)]).then(function(a){var v=document.createElement('canvas'),c=v.getContext('2d'),H,K;wide=side;H=Math.ceil(paint(c,s,10,[]));K=wide?Math.max(2,2000/W):2.4;
 v.width=Math.round(W*K);v.height=Math.round(H*K);c=v.getContext('2d');c.scale(K,K);c.imageSmoothingQuality='high';paint(c,s,H,a[0]);return v})}
/* which way the picture left the page, for the traffic report */
function log(how){if(window.gtag)gtag('event','share_image',{control:how,area:'content'})}
function box(){if(dlg)return dlg;dlg=document.createElement('dialog');dlg.className='sd';
 dlg.innerHTML='<div class="sg"><button type="button" data-v="" class="on">'+T('竖屏','Portrait')+'</button><button type="button" data-v="1">'+T('横屏','Landscape')+'</button></div><div class="im"></div><p class="hint" hidden></p><div class="bt"><button class="sv" type="button">'+T('保存图片','Save')+'</button><button class="cp" type="button">'+T('复制图片','Copy')+'</button><button class="sh" type="button">'+T('分享','Share')+'</button><button class="x" type="button">'+T('关闭','Close')+'</button></div>';
 document.body.appendChild(dlg);var q=function(k){return dlg.querySelector(k)};
 Z.seg(q('.sg'),function(v){show(!!v)});q('.x').onclick=function(){dlg.close()};dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close()});
 q('.sv').onclick=function(){var a=document.createElement('a'),u=URL.createObjectURL(now);a.href=u;a.download=now.name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4e3);log('save')};
 q('.cp').onclick=function(){var b=this,l=T('复制图片','Copy'),say=function(t){b.textContent=t;setTimeout(function(){b.textContent=l},1800)};
  navigator.clipboard.write([new ClipboardItem({'image/png':now})]).then(function(){say(T('已复制','Copied'));log('copy')},function(){say(T('没有复制成功','Copy failed'))})};
 q('.sh').onclick=function(){navigator.share({files:[now],title:now.title}).then(function(){log('share')}).catch(function(){})};
 return dlg}
/* draws cur in the chosen layout; a slower earlier drawing never replaces a later one */
function show(side){var s=cur,d=dlg,q=function(k){return d.querySelector(k)},im=q('.im'),me=++job;now=null;d.classList.toggle('wd',side);
 [].forEach.call(q('.sg').children,function(b){b.classList.toggle('on',!!b.dataset.v===side)});
 ['.sv','.cp','.sh','.hint'].forEach(function(k){q(k).hidden=true});if(!im.querySelector('img'))im.innerHTML='<p>'+T('正在生成图片','Making the picture')+'</p>';
 draw(s,side).then(function(v){var u=v.toDataURL('image/png');return [u,png(u)]}).then(function(a){if(me!==job)return;
  now=new File([a[1]],s.file+(side?T('-横屏','-landscape'):'')+'.png',{type:'image/png'});now.title=s.title;var i=new Image();i.alt=s.title;i.src=a[0];im.innerHTML='';im.appendChild(i);im.scrollTop=0;
  q('.sv').hidden=false;q('.cp').hidden=!(window.ClipboardItem&&navigator.clipboard&&navigator.clipboard.write);q('.sh').hidden=!(navigator.canShare&&navigator.canShare({files:[now]}));
  if(matchMedia('(pointer:coarse)').matches){q('.hint').hidden=false;q('.hint').textContent=T('也可以长按图片保存或转发。','You can also press and hold the picture.')}
 }).catch(function(){if(me===job)im.innerHTML='<p>'+T('图片没有生成，请再试一次。','The picture could not be made. Please try again.')+'</p>'})}
function wire(btn,spec){btn.onclick=function(){var s=spec(),d=box(),im=d.querySelector('.im'),no=typeof s==='string';im.innerHTML='';d.querySelector('.sg').hidden=no;if(!d.open)d.showModal();
 if(no){job++;now=null;d.classList.remove('wd');['.sv','.cp','.sh','.hint'].forEach(function(k){d.querySelector(k).hidden=true});im.innerHTML='<p>'+s+'</p>';return}
 cur=s;show(!!s.side)}}
/* named bars: rows of {n name, s small line, v 0 to 1, t value, u second value, uc its colour, c bar colour} or {head}.
   Upright the name stands over its bar; sideways beside it. */
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')}
function text(x,y,s,z,b,col,a){return '<text x="'+x+'" y="'+y+'"'+(a?' text-anchor="'+a+'"':'')+' style="font:'+b+' '+z+'px var(--num);fill:'+col+'">'+esc(s)+'</text>'}
function rect(x,y,w,h,col,r){return '<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+h+'" rx="'+(r||0)+'" style="fill:'+col+';stroke:none"/>'}
function rows(w,R,wide,o){var y=0,h='',two=R.some(function(r){return r.u}),L=wide?(o&&o.lab)||230:0,V=wide?(o&&o.val)||(two?190:130):0;
 R.forEach(function(r){if(r.head){y+=y?14:0;h+=text(0,y+13,r.head,wide?15:13,700,TX);y+=wide?30:26;return}
  var u=two?w-(wide?80:66):w,c=r.c||'#a684e6';
  if(wide){h+=text(0,y+(r.s?15:19),r.n,15,700,TX)+(r.s?text(0,y+33,r.s,12,400,DIM):'')+rect(L,y+5,w-L-V,18,OFF,3)+rect(L,y+5,(w-L-V)*r.v,18,c,3)+text(u,y+20,r.t,16,700,TX,'end')+(r.u?text(w,y+20,r.u,14,600,r.uc,'end'):'');y+=r.s?48:36}
  else{h+=text(0,y+13,r.n,13.5,700,TX)+text(u,y+13,r.t,13.5,700,TX,'end')+(r.u?text(w,y+13,r.u,13,600,r.uc,'end'):'')+rect(0,y+22,w,10,OFF,3)+rect(0,y+22,w*r.v,10,c,3);y+=48}});
 return {h:y-(wide?8:12),html:h}}
/* a map of tiles: G is a list of {n group name or none, k: [{n name, v size, c change in percent}]}; at `full` percent
   the colour is at its deepest */
function map(w,h,G,full,dp){var o='';function wide(t,f){var n=0;String(t).split('').forEach(function(x){n+=x>'\u2e80'?1:/[.\-iIl1 ]/.test(x)?.36:/[MW]/.test(x)?.95:.7});return n*f}
 function big(a,b){return b.v-a.v}
 function tiles(k,x,y,W,H){Z.squares(k.slice().sort(big),x,y,W,H).forEach(function(q){var t=q[0],a=q[3],b=q[4],f=Math.min(30,Math.sqrt(a*b)/4.4,(a-6)/wide(t.n,1)),g=Math.max(8.5,f*.6),p=t.c==null?'':Z.pc(t.c,dp),two=p&&b>f*1.15+g+5&&a>wide(p,g)*.86+3,X=q[1]+a/2,Y=q[2]+b/2;
  o+=rect(q[1]+.6,q[2]+.6,a-1.2,b-1.2,t.c==null?'#323560':Z.tone(t.c,full),1.5);if(f<6.2||b<f*1.15)return;
  o+=text(X,two?Y+f*.36-g*.6:Y+f*.36,t.n,f.toFixed(1),700,'#fff','middle')+(two?text(X,Y+f*.36+g*.72,p,g.toFixed(1),500,'#fff','middle'):'')})}
 G=G.map(function(g){return {n:g.n,k:g.k,v:g.k.reduce(function(s,t){return s+t.v},0)}}).filter(function(g){return g.v}).sort(big);
 Z.squares(G,0,0,w,h).forEach(function(q){var g=q[0],hd=g.n&&q[4]>40&&q[3]>wide(g.n,11)+6?19:0;if(hd)o+=text(q[1]+3,q[2]+13.5,g.n,11,700,MID);tiles(g.k,q[1],q[2]+hd,q[3]-(g.n?2:0),q[4]-hd-(g.n?2:0))});
 return o}
wire.map=map;wire.field=field;wire.rows=rows;wire.text=text;wire.rect=rect;return wire})();
