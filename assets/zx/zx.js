/* Shared helpers: nav, number formats, tooltip, treemap, price-move colours. */
var Z=(function(){
var zh=document.documentElement.lang==='zh';
function T(a,b){return zh?a:b}
var $=function(i){return document.getElementById(i)};
function fmt(v,d){return v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})}
function pc(v,d){if(Math.abs(v)<.5*Math.pow(10,-(d===undefined?2:d)))v=0;return (v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(d===undefined?2:d)+'%'}
function cl(v){return v>0?'up':v<0?'dn':''}
function mix(a,b,t){return a+(b-a)*t}
/* full saturation at `full` percent */
function tone(c,full){var t=Math.min(1,Math.abs(c)/(full||3)),n=[50,53,96],z=(c>0)===zh?[214,48,68]:[10,138,92];t=t?.18+.82*t:0;return 'rgb('+n.map(function(v,i){return Math.round(mix(v,z[i],t))}).join(',')+')'}
function tip(e,h){var t=$('tip');if(!h){t.style.display='none';return}t.innerHTML=h;t.style.display='block';
 var x=e.clientX+14;if(x+t.offsetWidth>innerWidth-8)x=e.clientX-14-t.offsetWidth;t.style.left=Math.max(8,x)+'px';t.style.top=Math.max(8,e.clientY-t.offsetHeight-10)+'px'}
/* squarified treemap: items need .v, sorted large to small; returns [item,x,y,w,h] */
function squares(items,x,y,w,h){var out=[],tot=items.reduce(function(a,b){return a+b.v},0),k=w*h/tot,i=0;
 while(i<items.length){var side=Math.min(w,h),row=[],sum=0,best=1e9;
  while(i<items.length){var a=items[i].v*k,s=sum+a,mx=row.length?row[0].v*k:a,wr=Math.max(side*side*mx/(s*s),s*s/(side*side*a));if(wr>best)break;best=wr;row.push(items[i]);sum=s;i++}
  var th=sum/side,p=0;row.forEach(function(r){var l=r.v*k/th;out.push(w>=h?[r,x,y+p,th,l]:[r,x+p,y,l,th]);p+=l});if(w>=h){x+=th;w-=th}else{y+=th;h-=th}}return out}
/* the bar is written by scripts/zx_ui.py; this only opens the phone menu and fills the bar in on scroll */
function nav(){var n=$('nav'),b=$('mbt'),h=$('sheet');if(!n)return;
 var s=function(){n.classList.toggle('solid',scrollY>20||h.classList.contains('on'))};
 b.onclick=function(){var o=h.classList.toggle('on');b.textContent=o?T('关闭','Close'):T('菜单','Menu');b.setAttribute('aria-expanded',o);document.body.style.overflow=o?'hidden':'';s()};
 addEventListener('scroll',s,{passive:true});s()}
/* US dollars given in billions */
function usd(b){return zh?(b>=1000?(b/1000).toFixed(2)+' 万亿':fmt(b*10,0)+' 亿')+'美元':b>=1000?'$'+(b/1000).toFixed(2)+'T':'$'+fmt(b,0)+'B'}
/* The menu under each heading: [address, English, Chinese, third level]. This list decides what readers see, on every page
   and sub-site; the copy written into the pages by generate_site.py is only what search engines and no-script readers get,
   and changing that one rewrites thousands of pages. An address starting with /zh/ has no English version.
   Quant is a heading those pages do not have: more() makes it, just before Industry research.
   After a change: push this file alone first, then scripts/menu_stamp.py ten minutes later. */
var MENU={
'/us/':[['/us/','Market Overview','美股大盘'],['/us/leaders/','Sector Leaders','板块龙头',[['/us/leaders/chips.html','Chips','半导体'],['/us/leaders/infra.html','AI infrastructure','AI 基建'],['/us/leaders/software.html','Software and AI','软件与 AI'],['/us/leaders/internet.html','Internet','互联网'],['/us/leaders/consumer.html','Consumer','消费'],['/us/leaders/auto.html','Autos','汽车'],['/us/leaders/health.html','Health care','医疗健康'],['/us/leaders/finance.html','Finance','金融'],['/us/leaders/energy.html','Energy and power','能源电力'],['/us/leaders/industry.html','Industry and space','工业与航天'],['/us/leaders/materials.html','Mining and resources','矿业资源']]],['/valuation/','Valuation Dashboard','估值看板'],['/us/fear-index/','Fear Index','恐慌指数'],['/us/after-hours/','After Hours','美股暗盘'],['https://usoption.zxcapitalgroup.com/','Options Yield','美股期权'],['/us-stock/','Technical Screener','技术面筛选'],['/etf/','ETF Picks','精选ETF'],['/stock/','Stock Picks','精选个股'],['/stock/list/','All Stocks','全部个股']],
'/realestate/':[['/realestate/','US House Prices','美国房价指数'],['/realestate/zx-index/','ZX Home-Buying Index','珍兴买房指数'],['/realestate/map/','For-Sale Price Map','在售房价地图'],['/realestate/metros/','Metro Ranking','城市房价排行'],['/realestate/compare/','Compare Cities','城市对比'],['/realestate/afford/','What Can I Buy','我能买哪里'],['/realestate/rent-or-buy/','Rent or Buy','买还是租']],
'/gold/':[['/gold/','Gold Dashboard','金价看板'],['/gold/central-banks.html','Central Banks','央行买金'],['/gold/history.html','History & Inflation','历史与通胀'],['/gold/positions.html','Futures Positions','期货持仓'],['/gold/miners.html','Gold Miners','金矿股'],['/gold/etf.html','Gold ETFs','黄金ETF'],['/gold/signals.html','Gold Signals','黄金技术信号'],['/gold/convert.html','Gold Calculator','金价换算']],
'/btc/':[['/btc/','Bitcoin Dashboard','比特币看板'],['/btc/signals.html','Bitcoin Signals','比特币技术信号'],['/btc/etf.html','Bitcoin ETFs','比特币ETF'],['/btc/exchanges.html','Exchange Ranking','交易所排行'],
 ['/btc/arbitrage.html','Crypto Arbitrage','加密套利',[['/btc/arbitrage.html','Funding Rates','资金费率套利'],['/btc/arbitrage-cross.html','Cross-Exchange','跨交易所套利'],['/btc/stablecoin.html','Stablecoin Yields','稳定币收益']]],['/crypto/','Crypto Prices','加密行情'],['/defi/','DeFi Yields','DeFi 收益']],
'/a-share/':[['/zh/a-share/','Market Overview','A股大盘'],['/zh/a-share/leaders/','Sector Leaders','板块龙头',[['/zh/a-share/leaders/chips.html','Chips','半导体'],['/zh/a-share/leaders/ai.html','AI computing','AI 算力与通信'],['/zh/a-share/leaders/software.html','Software and media','软件、游戏与传媒'],['/zh/a-share/leaders/electronics.html','Electronics','消费电子与机器人'],['/zh/a-share/leaders/newenergy.html','New energy','新能源'],['/zh/a-share/leaders/energy.html','Energy and power','能源与电力'],['/zh/a-share/leaders/consumer.html','Consumer','消费'],['/zh/a-share/leaders/auto.html','Autos','汽车'],['/zh/a-share/leaders/health.html','Health care','医药'],['/zh/a-share/leaders/finance.html','Finance','金融地产'],['/zh/a-share/leaders/industry.html','Industry and defence','工业与军工'],['/zh/a-share/leaders/transport.html','Transport','交运与基建'],['/zh/a-share/leaders/materials.html','Materials','矿业与化工']]],['/zh/a-share/stock/','Stocks','A股个股'],
 ['/zh/a-share/stock/#strategies','Stock Screens','选股策略',[['/zh/a-share/stock/gaoxi.html','High Dividend','高股息'],['/zh/a-share/stock/hldb.html','Dividend Low-Vol','红利低波'],['/zh/a-share/stock/diwei.html','Low Valuation','估值低位'],['/zh/a-share/stock/graham.html','Graham','格雷厄姆'],['/zh/a-share/stock/roe.html','High ROE','三年高 ROE'],['/zh/a-share/stock/peg.html','PEG Growth','PEG 成长'],['/zh/a-share/stock/mofa.html','Magic Formula','神奇公式']]],
 ['/zh/a-share/unlock/','Lockup Expiries','解禁日历'],['/zh/a-share/new-funds/','New Fund Issuance','新发基金'],['https://lof.zxcapitalgroup.com/','LOF Arbitrage','LOF套利'],['https://options.zxcapitalgroup.com/','ETF Options','A股期权'],['/zh/cb/','Convertible Bonds','可转债']],
'/hk/':[['/hk/','Market Overview','港股大盘'],['/hk/leaders/','Sector Leaders','板块龙头',[['/hk/leaders/internet.html','Internet and AI','互联网与 AI'],['/hk/leaders/tech.html','Chips and hardware','半导体与硬件'],['/hk/leaders/consumer.html','Consumer','消费'],['/hk/leaders/auto.html','Autos','汽车'],['/hk/leaders/health.html','Health care','医药'],['/hk/leaders/finance.html','Finance','金融'],['/hk/leaders/property.html','Property','地产'],['/hk/leaders/energy.html','Energy and utilities','能源与公用'],['/hk/leaders/materials.html','Mining and materials','矿业与材料'],['/hk/leaders/industry.html','Industry and transport','工业与交运']]],['/hk/ipo/','IPO Subscriptions','打新日历'],['/hk/ipo-odds/','IPO Allotment Odds','新股中签率预测'],['/hk/ipo-grey/','IPO Grey Market','新股暗盘'],['/calculator/hk-ipo/','IPO Fund Allocation','打新资金分配'],['/zh/hk/bank-cards/','Bank Cards (Chinese)','香港银行卡']],
'/quant/':[['/quant/#us','US Stocks','美股量化'],['/quant/#cn','A-Shares','A股量化'],['/quant/#hk','Hong Kong','港股量化'],['/quant/#cr','Crypto','加密量化'],['/quant/#au','Gold','黄金量化']],
'/industry/':[['/industry/ai/','AI Compute','AI 算力',[['/industry/ai/capex.html','Capital Spending','资本开支'],['/industry/ai/chips.html','Chip Shipments','芯片出货'],['/industry/ai/makers.html','Chip Makers','芯片公司'],['/industry/ai/owners.html','Who Has It','算力归谁'],['/industry/ai/rent.html','GPU Rental Prices','租赁价格'],['/industry/ai/deals.html','Big Contracts','算力大合同'],['/industry/ai/supply.html','Supply Chain','供应链'],['/industry/ai/china.html','China','中国算力'],['/industry/ai/stocks.html','Compute Stocks','算力股']]],['/industry/llm/','Large Models','大模型',[['/industry/llm/ranking.html','Rankings','模型排名'],['/industry/llm/pace.html','Pace','更新速度'],['/industry/llm/flagship.html','Flagships','旗舰模型'],['/industry/llm/open.html','Open Models','开源模型'],['/industry/llm/training.html','Pre-training','预训练'],['/industry/llm/posttrain.html','Post-training','微调与后训练'],['/industry/llm/data.html','Training Data','训练数据'],['/industry/llm/infra.html','Inference','推理与基建'],['/industry/llm/multimodal.html','Multimodal','多模态'],['/industry/llm/safety.html','Safety & Privacy','安全与隐私'],['/industry/llm/frontier.html','New Techniques','前沿技术']]],
 ['/industry/memory/','Memory Chips','存储',[['/industry/memory/dram.html','DRAM Prices','DRAM 价格'],['/industry/memory/nand.html','NAND Prices','NAND 价格'],['/industry/memory/hbm.html','HBM','HBM'],['/industry/memory/cycle.html','Cycle & Supply','供需周期'],['/industry/memory/makers.html','Makers','厂商财报'],['/industry/memory/stocks.html','Memory Stocks','存储股'],['/industry/memory/news.html','News','动态']]],
 ['/industry/optical/','Optical Modules','光模块'],
 ['/industry/power/','Power','电力',[['/industry/power/prices.html','Prices','电价'],['/industry/power/mix.html','Energy Mix','发电结构'],['/industry/power/datacenters.html','Data Centres','数据中心'],['/industry/power/demand.html','Demand','用电影响'],['/industry/power/supply.html','New Supply','供给与设备'],['/industry/power/stocks.html','Power Stocks','电力股']]],
 ['/industry/commodities/','Commodities','大宗商品',[['/industry/commodities/silver.html','Silver','白银'],['/industry/commodities/oil.html','Oil','石油'],['/industry/commodities/gas.html','Natural Gas','天然气'],['/industry/commodities/copper.html','Copper','铜'],['/industry/commodities/metals.html','Other Metals','其他金属'],['/industry/commodities/grains.html','Grains','粮食'],['/industry/commodities/softs.html','Coffee & Softs','咖啡等软商品']]],
 ['/industry/biotech/','New Drugs','创新药',[['/industry/biotech/drugs.html','Best Sellers','重磅药'],['/industry/biotech/glp1.html','Weight Loss','减肥药'],['/industry/biotech/tech.html','Technologies','技术路线'],['/industry/biotech/china.html','China','中国创新药'],['/industry/biotech/approvals.html','Approvals','新药审批'],['/industry/biotech/deals.html','Deals','并购与授权'],['/industry/biotech/cxo.html','CRO / CDMO','CRO / CXO'],['/industry/biotech/stocks.html','Drug Stocks','创新药股票'],['/industry/cancer-vaccine/','Cancer Vaccines','癌症疫苗']]],
 ['/industry/taiwan-revenue/','Taiwan Revenue','台湾月营收'],
 ['/industry/tesla/','Tesla','特斯拉',[['/industry/tesla/robotaxi.html','Robotaxi','Robotaxi'],['/industry/tesla/valuation.html','Valuation','估值拆解'],['/industry/tesla/musk-pay.html','Musk\'s Pay','马斯克薪酬'],['/industry/tesla/sales.html','Sales','销量'],['/industry/tesla/fsd.html','FSD','FSD'],['/industry/tesla/earnings.html','Results','财报'],['/industry/tesla/stock.html','Shares','股价与大事']]],
 ['/industry/spacex/','SpaceX','SpaceX',[['/industry/spacex/launches.html','Launches','火箭发射'],['/industry/spacex/starship.html','Starship','星舰'],['/industry/spacex/starlink.html','Starlink','星链'],['/industry/spacex/ai.html','AI Computing','AI 算力'],['/industry/spacex/earnings.html','Results','财报'],['/industry/spacex/valuation.html','Valuation','估值拆解'],['/industry/spacex/unlock.html','Unlocks & Musk','解禁和马斯克'],['/industry/spacex/peers.html','Space Stocks','太空概念股']]]],
'/calculator/':[['/returns/','Asset Returns','大类资产排行'],
 ['/calculator/fire.html','FIRE Tools','FIRE 工具',[['/calculator/fire.html','FIRE Calculator','FIRE 计算器'],['/calculator/fire-cashflow.html','FIRE Cash Flow','FIRE 现金流'],['/calculator/freedom.html','Money Runway','财富自由计算器'],['/calculator/fire-cities/','FIRE City Ranking','FIRE 城市榜']]],
 ['/calculator/portfolio.html','Portfolio Backtest','投资组合回测'],['/calculator/compound.html','Compound Interest','复利计算器'],['/calculator/options/','Options Strategies','期权教学'],['/calculator/cost-of-living.html','Cost of Living','生活成本比较'],['/green-card/','Green Card & Visa','绿卡工签',[['/green-card/','Green Card Dates','绿卡排期'],['/green-card/h1b.html','H-1B Trends','H-1B 工签'],['/green-card/perm.html','PERM Trends','PERM 申请']]],['/cards/','Credit Cards','信用卡'],['/zh/wechat-cover/','WeChat Covers','公众号封面']]};
function more(){[].forEach.call(document.querySelectorAll('.mn>div>a,.sheet>div>a'),function(a){if(!/^(\/zh)?\/industry\/$/.test(a.pathname))return;var w=a.parentNode.cloneNode(true),t=w.querySelector('a');
  t.href=a.href.replace('/industry/','/quant/');t.textContent=T('量化','Quant');t.removeAttribute('aria-current');t.className=/^(\/zh)?\/quant\//.test(location.pathname)?'on':'';a.parentNode.before(w)});
 var g=document.querySelectorAll('.mn .dd,.sheet div>span');if(!g.length)return;
 [].forEach.call(g,function(b){var top=b.parentNode.querySelector('a'),u=new URL(top.href),m=MENU[u.pathname.replace(/^\/zh/,'')];if(!m)return;
  var home=u.origin===location.origin?'':u.origin,was=b.querySelector('[aria-current]');was=was&&was.href;
  function link(x,box){var a=document.createElement('a'),p=x[0];a.href=/^https/.test(p)?p:home+(zh&&!/^\/zh\//.test(p)?'/zh':'')+p;a.textContent=T(x[2],x[1]);
   if(!x[3]&&!a.hash&&a.origin+a.pathname===location.origin+location.pathname.replace(/index\.html$/,''))a.setAttribute('aria-current','page');box.appendChild(a)}
  b.textContent='';m.forEach(function(x){if(!x[3])return link(x,b);
   var w=document.createElement('div'),d=document.createElement('div');w.className='m3';d.className='d3';b.appendChild(w);link(x,w);w.appendChild(d);x[3].forEach(function(y){link(y,d)})});
  if(was&&!b.querySelector('[aria-current]'))[].some.call(b.querySelectorAll('a'),function(a){if(a.href===was){a.setAttribute('aria-current','page');return true}})});
 var s=document.createElement('style');s.textContent='.mn .m3{position:relative}.mn .m3>a::before{content:"";display:inline-block;width:6px;height:6px;margin-right:9px;border:solid;border-width:0 0 1.5px 1.5px;transform:rotate(45deg)}.mn .d3{position:absolute;right:100%;top:-10px;min-width:150px;padding:10px;background:var(--ink3);border-radius:var(--r2);opacity:0;visibility:hidden;transition:.18s}.mn .m3:hover .d3,.mn .m3:focus-within .d3{opacity:1;visibility:visible}.mn .d3 a{padding:7px 12px}'+
  '.sheet .m3{flex-basis:100%;order:1;border:0;padding:0}.sheet .m3>a{font-size:var(--s2);font-weight:400}.sheet .d3{display:flex;flex-wrap:wrap;gap:0 20px;border:0;border-left:2px solid var(--rule);padding:0 0 0 14px}.sheet .m3 .d3 a{font-size:var(--s2);font-weight:400}';document.head.appendChild(s)}
nav();more();
function seg(el,fn){el.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;[].forEach.call(el.children,function(x){x.classList.toggle('on',x===b)});fn(b.dataset.v)})}
/* A "save / share" button for one chart, made by the page's own script; share.js, which draws the picture, comes
   with the first click. spec is what ZShare takes. row() sets a heading and its button on one line.
   SV: raise it whenever share.js or shr.css changes, browsers keep them for hours. */
var SV='?n=2',lib=null,look=null;
function share(label,spec){var b=document.createElement('button');b.type='button';b.className='shr in';b.setAttribute('aria-label',T('保存或分享：','Save or share: ')+label);
 b.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 10V1.8M4.8 4.8 8 1.6l3.2 3.2M2 9v4.2A1.3 1.3 0 0 0 3.3 14.5h9.4a1.3 1.3 0 0 0 1.3-1.3V9"/></svg>'+T('保存 / 分享','Save / share');
 look=look||new Promise(function(ok){var l=document.createElement('link');l.rel='stylesheet';l.href='/assets/zx/shr.css'+SV;l.onload=l.onerror=ok;document.head.appendChild(l)});b.style.visibility='hidden';look.then(function(){b.style.visibility=''});
 b.onclick=function(){lib=lib||new Promise(function(ok,no){if(window.ZShare)return ok();var s=document.createElement('script');s.src='/assets/zx/share.js'+SV;s.onload=ok;s.onerror=function(){lib=null;no()};document.head.appendChild(s)});
  lib.then(function(){ZShare(b,function(){var s=spec();if(typeof s!=='string'&&!s.url)s.url='zxcapitalgroup.com'+location.pathname.replace(/(index)?\.html$/,'').replace(/\/$/,'');return s});b.click()},function(){})};return b}
function row(h,b){var d=document.createElement('div');d.className='shrow';h.parentNode.insertBefore(d,h);d.appendChild(h);d.appendChild(b)}
return {share:share,row:row,zh:zh,T:T,usd:usd,$:$,fmt:fmt,pc:pc,cl:cl,mix:mix,tone:tone,tip:tip,squares:squares,seg:seg,still:matchMedia('(prefers-reduced-motion:reduce)').matches}})();
/* The privacy page sits beside the licence link in every footer. */
(function(){var a=document.querySelector('.zf-bot a[href$="license.html"]'),b;if(!a||document.querySelector('.zf-bot a[href$="privacy.html"]'))return;
 b=a.cloneNode();b.href=a.href.replace('license.html','privacy.html');b.textContent=Z.T('隐私说明','Privacy');a.after(' · ',b)})();
/* A long passage or a table copied from the page carries its source along; short bits and form fields copy untouched. */
document.addEventListener('copy',function(e){try{
 if(e.defaultPrevented||!e.clipboardData)return;
 var s=getSelection(),a=document.activeElement;if(!s||!s.rangeCount||a&&/^(INPUT|TEXTAREA)$/.test(a.tagName))return;
 var t=s.toString(),n=t.replace(/\s/g,'').length;if(n<(Z.zh?60:140))return;
 var r=s.getRangeAt(0),d=document.createElement('div'),u=location.origin+location.pathname,b=Z.zh?'珍兴资本':'ZX Capital',l=Z.zh?'来源：':'Source: ',p=document.createElement('p'),k=document.createElement('a');
 d.appendChild(r.cloneContents());
 [].forEach.call(d.querySelectorAll('script,style,button,svg,canvas'),function(x){x.remove()});
 if(!d.querySelector('table')&&d.querySelector('tr,td,th')){var w=document.createElement('table');if(!d.querySelector('tr')){var q=document.createElement('tr');while(d.firstChild)q.appendChild(d.firstChild);d.appendChild(q)}while(d.firstChild)w.appendChild(d.firstChild);d.appendChild(w)}
 k.href=u;k.textContent=b+' '+u;p.appendChild(document.createTextNode(l));p.appendChild(k);d.appendChild(p);
 [].forEach.call(d.querySelectorAll('a[href]'),function(x){x.setAttribute('href',x.href)});
 e.clipboardData.setData('text/plain',t+'\n\n'+l+b+' '+u);e.clipboardData.setData('text/html',d.innerHTML);e.preventDefault();
 if(window.gtag)gtag('event','copy_text',{chars:n})}catch(x){}});
