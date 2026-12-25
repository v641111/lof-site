# -*- coding: utf-8 -*-
"""index.html of lof.zxcapitalgroup.com, in the look of the main site.

    python scripts/build.py        needs the main site's folder beside this one (../zxcapital-site)

Head, menu, footer and the shared files come from the main site, so run this again after its menu or design changes.
The page's own parts are assets/zx/lof.css and lof.js here. The numbers are not built in: the browser reads
data/limits.json (scripts/update_limits.py, three times a day) and asks Tencent for live quotes.
"""
import json
import os
import re
import shutil
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAIN = os.path.join(os.path.dirname(HERE), "zxcapital-site")
sys.path.insert(0, os.path.join(MAIN, "scripts"))
os.chdir(MAIN)
import zx_ui as ui  # noqa: E402

SITE, OWN = "https://zxcapitalgroup.com", "https://lof.zxcapitalgroup.com"
SHARED = ["zx/zx.css", "zx/zx.js", "zx/share.js", "zx/shr.css", "zx/wheel.svg", "logo.svg", "wechat-qr.png"]
TITLE = "LOF 基金溢价套利：实时溢价率、申购限额和净空间 | 珍兴资本"
DESC = "只列现在能申购的 LOF 基金，按扣掉申购费后的净空间排序。估算净值跟随指数实时变化，附日限额、申购费和日均成交额。"
QA = [("LOF 溢价套利怎么做？", "LOF 基金既能在场外按净值申购，也能在交易所里像股票一样买卖。场内价格高于净值时，按净值申购，等份额到账后在场内卖出，赚中间的差价。"),
      ("从申购到卖出要几天？", "用证券账户做场内申购，一般 T 日申购，T+2 可以卖。在场外平台申购要先办转托管，会再多几天。这几天里价格和净值都会变，溢价可能消失，这是最主要的风险。"),
      ("净空间怎么算？", "用现在能立刻卖出的价格（买一价）除以估算净值，减 1，再减申购费。申购费用天天基金的折扣价，不同券商可能不一样，有的场内申购不打折。没有算卖出佣金。"),
      ("估算净值准吗？", "跟踪指数的基金，用最新公布的净值乘以对应指数之后的涨跌。每只都在 2026 年 12 月拿真实净值核对过 20 个交易日，点开一行能看到误差。主动管理的基金没有指数可以跟，只能粗估：昨天收盘的溢价和现价对最新净值的溢价，取低的那个。"),
      ("为什么有的基金没列出来？", "暂停申购的买不进，溢价再高也做不了，单独放在“暂停申购”里，等重新开放时再看。日均成交不到 10 万元的放在“成交太少”里，买得到，但很难按显示的价格卖掉。"),
      ("为什么溢价高的多半暂停申购？", "溢价高的时候申购的人多，基金公司会限额或暂停，尤其是受外汇额度限制的海外基金。没有新份额进来，溢价就降不下来。")]


def body():
    seg = "".join(f'<button type="button" data-v="{v}"{" class=on" if v == "ok" else ""}>{t}<small id="n_{v}"></small></button>' for v, t in (("ok", "可以申购"), ("thin", "成交太少"), ("off", "暂停申购")))
    cols = [("name", "基金", ""), ("net", "净空间", "买一价 ÷ 估算净值 − 1 − 申购费"), ("prem", "溢价率", "现价 ÷ 估算净值 − 1"), ("p", "现价", ""), ("est", "估算净值", ""), ("lim", "日限额", "每人每天最多申购多少"), ("earn", "约赚", "按上面填的金额，超过限额按限额算"), ("amt", "日均成交", "近 5 个交易日，场内")]
    head = "".join(f'<button type="button" data-k="{k}"{f" title={chr(34)}{h}{chr(34)}" if h else ""}>{t}</button>' for k, t, h in cols)
    return ('<main class="lof"><header class="ph"><div><h1>LOF 溢价套利</h1><p class="sub" id="lead">按净值申购，在交易所里按更高的价格卖出。这里只列现在能申购的基金，按扣掉申购费后的净空间排序。</p>'
            '<p class="stt n" id="stt" aria-live="polite"></p></div><div class="pf"><b class="n" id="top">&nbsp;</b><small id="topn">&nbsp;</small></div></header>'
            f'<section class="ls"><div class="lc"><div class="sg" id="tab">{seg}</div>'
            '<label class="am">每次申购<input id="amt" type="number" inputmode="numeric" min="10" step="1000" value="10000">元</label>'
            '<input id="q" type="search" placeholder="名称或代码" aria-label="搜名称或代码" autocomplete="off"><span class="r" id="shb"></span></div>'
            f'<p class="why" id="why"></p><div class="lt" id="lt"><div class="lh">{head}</div><div id="rows"><p class="em">正在读取行情……</p></div></div><button class="more" id="more" type="button" hidden></button>'
            '</section><section class="light"><h2>三步做完</h2><div class="st3"><div><b>申购</b><p>开放申购的交易日 15:00 前，用证券账户做场内申购，按当天收盘后算出的净值成交，下单时还不知道准确价格。</p></div>'
            '<div><b>等份额到账</b><p>一般 T+2 可以卖。这几天里净值和场内价格都在变，溢价可能收窄，也可能变成折价。</p></div>'
            '<div><b>场内卖出</b><p>先看买盘够不够。成交少的基金，卖几万元就能把价格砸到净值以下。</p></div></div></section>'
            '<section class="qa"><h2>常见问题</h2><div>' + "".join(f'<details{"" if i else " open"}><summary>{ui.esc(q)}</summary><p>{ui.esc(a)}</p></details>' for i, (q, a) in enumerate(QA)) + "</div></section>"
            f'<section style="padding-top:0"><p class="nt">行情来自腾讯财经，净值、限额和申购费来自天天基金，每个交易日更新三次。限额和费率以基金公司公告为准。估算有误差，仅供参考，不构成投资建议。</p><p class="lk"><a class="go" href="/zh/cb/">可转债</a><a class="go" href="/zh/btc/arbitrage.html">资金费率套利</a><a class="go" href="/zh/a-share/">A 股</a></p></section></main>')


def main():
    for f in SHARED:
        os.makedirs(os.path.dirname(os.path.join(HERE, "assets", f)), exist_ok=True)
        shutil.copyfile(os.path.join(MAIN, "assets", f), os.path.join(HERE, "assets", f))
    own = os.path.join(HERE, "assets", "zx")
    asset = ui.asset

    def local(name):
        """The main site's hash function, for the two files that live here."""
        if not name.startswith("lof."):
            return asset(name)
        root, ui.ROOT = ui.ROOT, HERE
        try:
            return asset(name)
        finally:
            ui.ROOT = root
    ui.asset = local
    assert os.path.exists(os.path.join(own, "lof.js"))
    with open(os.path.join(HERE, "scripts", "funds.json"), encoding="utf-8") as f:
        funds = json.load(f)
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in QA]}
    h = ui.g.head(TITLE, DESC, "/zh/lof/", "zh")
    h = re.sub(r'<link rel="alternate" hreflang="[^"]*"[^>]*>\n?', "", h)
    h = h.replace(ui._old_head(), ui._head("zh", "zx.css", "shr.css", "lof.css"))
    h = h.replace('<meta charset="UTF-8">', '<meta charset="UTF-8"><meta name="msvalidate.01" content="249DFA1C95B31F5E05AB70A0BA49879D">', 1).replace(SITE + "/zh/lof/", OWN + "/")
    h += ui.nav("zh", "/zh/", OWN + "/", SITE + "/a-share/") + body() + ui.footer("zh") + '<div class="tip n" id="tip"></div>'
    h += f"<script>var D={ui.dumps(dict(f=funds))}</script>" + "".join(f'<script src="{local(x)}"></script>' for x in ("zx.js", "share.js", "lof.js"))
    h += '<script type="application/ld+json">' + ui.dumps(ld) + "</script></body></html>"
    # everything but the copied files lives on the main site
    keep = "|".join(re.escape("/assets/" + f) for f in SHARED + ["zx/lof.css", "zx/lof.js"])
    h = re.sub(rf'(href|src)="(?!(?:{keep})(?:\?|"))(/(?!/)[^"]*)"', rf'\1="{SITE}\2"', h)
    h = h.replace("fetch('/data/wechat.json')", f"fetch('{SITE}/data/wechat.json')")
    with open(os.path.join(HERE, "index.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(h)
    print("wrote index.html", len(h.encode()) // 1024, "KB; canonical", re.search(r'canonical" href="([^"]+)', h)[1])


if __name__ == "__main__":
    main()
