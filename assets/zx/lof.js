/* LOF premiums. D.f is the list of funds (scripts/funds.json); data/limits.json has limits, fees and net values and is
   refreshed three times a day (scripts/update_limits.py); prices and A-share and Hong Kong indices come live from Tencent. */
(function(Z){var $=Z.$,FN={},J=null,Q={},tab='ok',key='net',dir=-1,open='',all=false,N=30,busy=0,THIN=10,PD='#ff6b81',ND='#3ecf9b';
D.f.forEach(function(f){FN[f[0]]=f});
/* Beijing time, whatever the visitor's clock says */
function bj(t){return new Date((t==null?Date.now():t)+288e5)}
function iso(d){return d.toISOString().slice(0,10)}
function hm(d){return d.toISOString().slice(11,16)}
function md(s){return +s.slice(5,7)+' 月 '+(+s.slice(8,10))+' 日'}
function sym(c){return (c.charAt(0)==='5'?'sh':'sz')+c}
function lastDay(){var m='';Object.keys(FN).forEach(function(c){var q=Q[sym(c)];if(q&&!q.dead&&q.day>m)m=q.day});return m}
function phase(){var d=bj(),w=d.getUTCDay(),m=d.getUTCHours()*60+d.getUTCMinutes(),L=lastDay();if(w===0||w===6)return ['休市',0];if(L&&m>=575&&L<iso(d))return ['今天休市',0];
 return m<555?['还没开盘',0]:m<570?['集合竞价',1]:m<690?['交易中',1]:m<780?['午间休市',0]:m<900?['交易中',1]:['已收盘',0]}

/* v_sz161725="51~name~code~price~previous close~open~volume~..~..~best bid ... 30: time, 33: high, 34: low" in GBK.
   A listing that never trades answers 1.000 with no volume, high or low: that is not a price. */
function quotes(){var s=Object.keys(FN).map(sym).concat(Object.keys(J&&J.idx||{}).filter(function(k){return /^(sz|sh|hk)/.test(k)}));
 return fetch('https://qt.gtimg.cn/q='+s.join(',')+'&_='+Date.now()).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}).then(function(b){var n=0;
  new TextDecoder('gbk').decode(b).replace(/v_(\w+)="([^"]*)"/g,function(_,k,v){var p=v.split('~'),t=(p[30]||'').replace(/\D/g,'');if(p.length<35)return;
   Q[k]={n:p[1],p:+p[3],pc:+p[4],bid:+p[9]||0,day:t.slice(0,4)+'-'+t.slice(4,6)+'-'+t.slice(6,8),tm:t.slice(8,10)+':'+t.slice(10,12),dead:!+p[3]||(!+p[6]&&!+p[33]&&!+p[34])};if(!Q[k].dead)n++});if(!n)throw 0})}
function limits(){return fetch('/data/limits.json?_='+Math.floor(Date.now()/3e5)).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){J=j})}

/* Net value now. nav: today's is already out. idx: last published one moved by the index the fund follows.
   rough: no index fits. Yesterday's closing premium and today's price against the last net value are both only
   approximations, so the lower premium of the two is shown. */
function value(d,q){var n=d.nav;if(!n||!n.dwjz)return null;if(n.jzrq>=q.day)return {e:n.dwjz,s:'nav'};
 var x=d.index,i=x&&J.idx&&J.idx[x[0]];
 if(i){var a=i.c[n.jzrq],k=Object.keys(i.c).sort(),l=/^(sz|sh|hk)/.test(x[0])?Q[x[0]]&&Q[x[0]].p:i.c[k[k.length-1]];if(a&&l)return {e:n.dwjz*(1+x[1]*(l/a-1)),s:'idx',ix:i.name,mv:(l/a-1)*100,sh:x[1],er:x[2]}}
 var c=n.navDateClose,o=c&&c/n.dwjz>.8&&c/n.dwjz<1.25?n.dwjz*q.p/c:0;return {e:Math.max(n.dwjz,o),s:'rough',by:o>n.dwjz?'close':'nav'}}
function rows(){var A=Math.max(1,parseFloat($('amt').value)||1e4);
 return D.f.map(function(f){var c=f[0],d=J&&J.data[c]||{},q=Q[sym(c)],r={c:c,cat:f[1],full:f[2],d:d,q:q,name:q&&q.n||f[2]||c};
  r.off=!d.apply||/暂停申购|封闭|认购/.test(d.apply);r.lim=d.limit!=null?d.limit:r.off?0:/开放/.test(d.apply)?Infinity:null;r.amt=d.nav&&d.nav.amt!=null?d.nav.amt:0;
  if(!q||q.dead)return null;var v=value(d,q);if(!v)return null;r.v=v;r.p=q.p;r.est=v.e;r.fee=d.fee1!=null?d.fee1:d.fee!=null?d.fee/10:.15;r.sell=q.bid>0?q.bid:q.p;
  r.prem=(q.p/v.e-1)*100;r.net=(r.sell/v.e-1)*100-r.fee;r.earn=r.off?-Infinity:Math.min(A,r.lim==null?A:r.lim)*r.net/100;r.g=r.off?'off':r.amt<THIN?'thin':'ok';return r}).filter(Boolean)}

function lim(v,off){return off?'暂停':v===Infinity?'不限':v==null?'未公布':v>=1e8?+(v/1e8).toFixed(2)+' 亿':v>=1e4?+(v/1e4).toFixed(2)+' 万':v+' 元'}
function amt(v){return v>=1e4?(v/1e4).toFixed(1)+' 亿':v>=100?Z.fmt(v,0)+' 万':v>=1?v.toFixed(v<10?1:0)+' 万':v>0?'不到 1 万':'无'}
function yuan(v){return isFinite(v)?(v<0?'−':'')+Z.fmt(Math.abs(v),Math.abs(v)<10?1:0)+' 元':'—'}
function col(v){return v>=.005?PD:v<=-.005?ND:'inherit'}
function src(v){return v.s==='nav'?'今日净值':v.s==='idx'?'随指数':'粗估'}
function detail(r){var n=r.d.nav,v=r.v,q=r.q,L=[['最新公布净值，'+md(n.jzrq),n.dwjz.toFixed(4)]];
 if(v.s==='idx')L.push([v.ix+' 之后的涨跌',Z.pc(v.mv,2)]);
 L.push(['估算净值',v.e.toFixed(4),1],['现价，'+q.tm,q.p.toFixed(3)],['买一价，能马上卖出的价格',q.bid>0?q.bid.toFixed(3):'没有买盘'],['申购费',r.fee.toFixed(2)+'%'],['净空间',Z.pc(r.net,2),1]);
 var t=v.s==='nav'?'今天的净值已经公布，这是准确的溢价。':v.s==='idx'?'按'+(v.sh<1?' 95% ':'满')+'仓跟随'+v.ix+'估算，2026 年 12 月核对，每天误差约 '+v.er.toFixed(2)+'%。'+(Math.abs(r.net)<v.er?'现在的净空间比误差还小，不能当真。':''):'没有合适的指数可以跟，只能粗估，'+(v.by==='close'?'用的是 '+md(n.jzrq)+'收盘时的溢价。':'用现价直接比最新净值，没算今天净值的变化。');
 function p(a){return a.map(function(x){return '<p'+(x[2]?' class="t"':'')+'><span>'+x[0]+'</span><b>'+x[1]+'</b></p>'}).join('')}
 return '<div class="dt"><div>'+p(L)+'</div><div>'+p([['全称',r.full||r.name],['申购',r.d.apply||'未知'],['赎回',r.d.redeem||'未知'],['日限额',r.off&&r.d.limit!=null?'暂停前 '+lim(r.d.limit):lim(r.lim,r.off)],['日均成交，近 5 个交易日',amt(r.amt)]])+'<p class="nt">'+t+'</p><a class="go" href="https://fund.eastmoney.com/'+r.c+'.html" target="_blank" rel="noopener">天天基金看公告</a></div></div>'}
function line(r,mx){return '<div class="lw'+(open===r.c?' on':'')+'"><button type="button" class="lr" data-c="'+r.c+'" aria-expanded="'+(open===r.c)+'"><span class="nm"><b>'+r.name.replace(/LOF$/,'')+'</b><small>'+r.c+(r.cat==='QDII'?' QDII':'')+'</small></span>'
 +'<span class="bar" style="color:'+col(r.net)+'"><b>'+Z.pc(r.net,2)+'</b>'+(r.net>0?'<i style="width:'+Math.min(100,r.net/mx*100).toFixed(1)+'%"></i>':'')+'</span><span class="pr">'+Z.pc(r.prem,2)+'<small>'+src(r.v)+'</small></span><span>'+r.p.toFixed(3)+'</span><span>'+r.est.toFixed(4)+'</span>'
 +'<span'+(isFinite(r.lim)&&r.lim!=null&&!r.off?' class="lim"':'')+'>'+lim(r.lim,r.off)+'</span><span>'+(r.off?'—':yuan(r.earn))+'</span><span>'+amt(r.amt)+'</span>'
 +'<span class="m"><span>溢价 '+Z.pc(r.prem,2)+' '+src(r.v)+'</span><span>'+(r.off?'暂停申购':'限额 '+lim(r.lim))+'</span><span>日均 '+amt(r.amt)+'</span>'+(r.off?'':'<span>约赚 '+yuan(r.earn)+'</span>')+'</span></button>'+(open===r.c?detail(r):'')+'</div>'}
function by(a,b){var x=key==='name'?a.name:a[key],y=key==='name'?b.name:b[key];if(key==='name')return dir*x.localeCompare(y,'zh');x=x==null?-Infinity:x;y=y==null?-Infinity:y;return x===y?b.net-a.net:dir*(x<y?-1:1)}
function pick(R){var s=$('q').value.trim().toLowerCase();return (s?R.filter(function(r){return (r.name+r.full+r.c).toLowerCase().indexOf(s)>=0}):R.filter(function(r){return r.g===tab})).sort(by)}
var WHY={ok:'能申购，近 5 个交易日日均成交 10 万元以上。',thin:'能申购，但场内日均成交不到 10 万元，显示的价格很难真的卖到。',off:'现在买不进，只供留意什么时候重新开放。'};
function draw(){if(!J||!Object.keys(Q).length)return;var R=rows(),L=pick(R),s=$('q').value.trim(),pos=L.filter(function(r){return r.net>0}).length;
 ['ok','thin','off'].forEach(function(g){$('n_'+g).textContent=R.filter(function(r){return r.g===g}).length});
 [].forEach.call(document.querySelectorAll('.lh button'),function(b){b.className=b.dataset.k===key?'on'+(dir>0?' a':''):''});
 $('why').textContent=s?'搜到 '+L.length+' 只，三类都在内。':WHY[tab]+(tab==='off'?'':pos?'其中 '+pos+' 只扣费后还有赚。':'现在没有一只扣费后还有赚。');
 var mx=Math.max(1,Math.max.apply(0,L.map(function(r){return r.net}).concat(0))),n=all||s?L.length:N;
 $('rows').innerHTML=L.length?L.slice(0,n).map(function(r){return line(r,mx)}).join(''):'<p class="em">没有符合的基金。</p>';
 $('more').hidden=L.length<=n;$('more').textContent='再看其余 '+(L.length-n)+' 只';head(R)}
function head(R){var K=R.filter(function(r){return r.g==='ok'}).sort(function(a,b){return b.net-a.net}),b=K[0],P=K.filter(function(r){return r.net>0}),O=R.filter(function(r){return r.g==='off'}).length;if(!b)return;
 $('top').textContent=Z.pc(b.net,2);$('top').style.color=col(b.net);$('topn').textContent='净空间最高：'+b.name.replace(/LOF$/,'')+' '+b.c;
 $('lead').innerHTML=(P.length?'能申购、也卖得掉的有 '+K.length+' 只，<b>'+P.length+' 只</b>扣掉申购费还有赚。最高的是'+b.name.replace(/LOF$/,'')+'，净空间 '+Z.pc(b.net,2)+'，日限额'+lim(b.lim).replace(/^(\d)/,' $1')+'。':'能申购、也卖得掉的有 '+K.length+' 只，现在扣掉申购费都不赚钱，最接近的是'+b.name.replace(/LOF$/,'')+'，'+Z.pc(b.net,2)+'。')+'另有 '+O+' 只暂停申购，没有列在下面。'}
function status(){var p=phase(),L=lastDay(),q=0,u=J&&J._meta.updated&&Date.parse(J._meta.updated),h=u?(Date.now()-u)/36e5:0;Object.keys(FN).forEach(function(c){var x=Q[sym(c)];if(x&&!x.dead&&x.day===L&&x.tm>(q||''))q=x.tm});
 $('stt').innerHTML='<i class="'+(p[1]?'on':'')+'"></i>'+p[0]+(q?'，价格截至 '+md(L)+' '+q:'')+(u?'，<span'+(h>74||(h>26&&p[1])?' class="old"':'')+'>净值和限额更新于 '+md(iso(bj(u)))+' '+hm(bj(u))+'</span>':'')+'（北京时间）'}
function go(){if(busy)return;busy=1;quotes().then(function(){draw();status()},function(){if(!Object.keys(Q).length)$('rows').innerHTML='<p class="em">行情没有读到，一分钟后自动重试。</p>'}).then(function(){busy=0})}

$('rows').onclick=function(e){var b=e.target.closest('.lr');if(!b)return;open=open===b.dataset.c?'':b.dataset.c;draw()};
document.querySelector('.lh').onclick=function(e){var k=e.target.dataset&&e.target.dataset.k;if(!k)return;if(k===key)dir=-dir;else{key=k;dir=k==='name'?1:-1}draw()};
$('more').onclick=function(){all=true;draw()};$('q').oninput=$('amt').oninput=draw;
Z.seg($('tab'),function(v){tab=v;all=false;open='';$('q').value='';draw()});
$('shb').appendChild(Z.share('LOF 溢价榜',function(){var L=pick(rows()).slice(0,12),mx=Math.max.apply(0,L.map(function(r){return Math.abs(r.net)}))||1,d=lastDay(),t={ok:'能申购的 LOF，净空间榜',thin:'成交少的 LOF，净空间榜',off:'暂停申购的 LOF，溢价榜'}[tab];
 return {file:'zx-lof',title:t,url:'lof.zxcapitalgroup.com',sub:md(d)+' '+(Q[sym(L[0].c)]||{}).tm+'，扣掉申购费之后，估算值',plot:function(w,wide){return ZShare.rows(w,L.map(function(r){return {n:r.name.replace(/LOF$/,'')+' '+r.c+'  '+(r.off?'暂停':r.lim===Infinity?'不限额':'限 '+lim(r.lim)),v:Math.abs(r.net)/mx,t:Z.pc(r.net,2),c:r.net>=0?'#ff6b81':'#3ecf9b'}}),wide,{val:90,lab:250})}}}));
limits().catch(function(){$('rows').innerHTML='<p class="em">净值数据没有读到，请刷新重试。</p>'}).then(go);
setInterval(function(){if(!document.hidden&&(phase()[1]||!Object.keys(Q).length))go();else if(J)status()},6e4);
setInterval(function(){if(!document.hidden)limits().then(draw,function(){})},9e5);
document.addEventListener('visibilitychange',function(){if(!document.hidden&&J)go()});
})(Z);
