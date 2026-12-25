#!/usr/bin/env python3
"""
What the LOF page needs that a browser cannot fetch itself: data/limits.json

  _meta  {updated, total, parsed, paused, limited, ...}
  idx    {symbol: {name, c: {day: close}}}    the last dozen closes of every index in benchmarks.py
  data   {code: {
      apply, redeem      "开放申购" | "限大额" | "暂停申购", "开放赎回" | "暂停赎回"
      limit, limit_text  yuan a day; null means there is NO limit when apply is 开放申购, never zero
      fee, fee1          subscription fee in %, list price and Eastmoney's discounted one
      nav: {dwjz, jzrq   latest published net value and its day
            navDateClose exchange close of that day
            prevDwjz, prevJzrq, amt   average turnover of the last five full days, in 10,000 yuan}
      index: [symbol, share, error]   see benchmarks.py; absent when no index fits
  }}
"""
import http.client, json, re, sys, time, os
import urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from pathlib import Path

# Ensure local imports (benchmarks.py) work regardless of cwd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

ROOT = Path(__file__).resolve().parent.parent
CODES_FILE = ROOT / "scripts" / "lof-codes.txt"
OUT_FILE = ROOT / "data" / "limits.json"

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
URL_TPL = "https://fundf10.eastmoney.com/jjgg_{code}_3.html"

# Regex to extract the "交易状态" block. Handles three patterns:
#   <span>开放申购</span><span>开放赎回</span>          (no limit)
#   <span>暂停申购 </span><span>开放赎回</span>          (no limit number)
#   <span>暂停申购 </span>（<span>单日累计...10元</span>）<span>开放赎回</span>
TRADESTATE_RE = re.compile(
    r"交易状态[:：][^<]*"
    r"<span>([^<]+?)</span>"           # group 1: apply status
    r"(?:[^<]*<span>（<span>([^<]+?)</span>）</span>)?"  # group 2: optional limit phrase
    r"[^<]*<span>([^<]+?)</span>",     # group 3: redeem status
    re.DOTALL,
)

LIMIT_NUM_RE = re.compile(r"(\d+(?:\.\d+)?)\s*(万元|元)")


def parse_limit_text(text: str):
    """Extract an integer 元 amount from text like '单日累计购买上限10元' or '1.00万元'."""
    if not text:
        return None
    m = LIMIT_NUM_RE.search(text)
    if not m:
        return None
    n = float(m.group(1))
    return int(n * 10000) if m.group(2) == "万元" else int(n)


SPAN_RE = re.compile(r"<span[^>]*>([^<]*)</span>", re.DOTALL)
LIMIT_BRACKET_RE = re.compile(r"（\s*<span[^>]*>([^<]+?)</span>\s*）")
FEE_RE = re.compile(r'class="sourcerate">([\d.]+)%</b>(?:(?:\s|&nbsp;)*<b[^>]*>([\d.]+)%</b>)?')
CLOSING_TAG_RE = re.compile(r"</(?:label|p|div)>")


def parse(html: str) -> dict:
    """
    Format observed:
      交易状态：<span>{apply}</span>
                    [<span>（<span>{limit_phrase}</span>）</span>]
                    <span>{redeem}</span>
                  </label>

    {apply}  ∈ {"开放申购", "暂停申购", "限大额", "暂停大额", "拒绝大额"}
    {redeem} ∈ {"开放赎回", "暂停赎回"}
    """
    idx = html.find("交易状态")
    if idx < 0:
        return {"apply": None, "limit": None, "redeem": None}
    # Slice until the </label> that closes this status block
    chunk = html[idx:idx + 1500]
    end = CLOSING_TAG_RE.search(chunk)
    if end:
        chunk = chunk[: end.start()]

    # Extract limit phrase (inside brackets)
    lm = LIMIT_BRACKET_RE.search(chunk)
    limit_text = lm.group(1).strip() if lm else None

    # Remove the bracketed portion entirely so it doesn't interfere with apply/redeem detection
    chunk_clean = LIMIT_BRACKET_RE.sub("", chunk)

    apply_s = None
    redeem_s = None
    for sm in SPAN_RE.finditer(chunk_clean):
        t = sm.group(1).replace("&nbsp;", "").strip()
        if not t:
            continue
        if apply_s is None:
            apply_s = t  # first non-empty span = apply status
        elif "赎回" in t:
            redeem_s = t
            break

    fm = FEE_RE.search(html)
    return {
        "apply": apply_s,
        "limit": parse_limit_text(limit_text),
        "redeem": redeem_s,
        "limit_text": limit_text,
        "fee": float(fm.group(1)) if fm else None,
        "fee1": float(fm.group(2)) if fm and fm.group(2) else None,
    }


def fetch_one(code: str, retries: int = 3) -> tuple:
    url = URL_TPL.format(code=code)
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Referer": "https://fund.eastmoney.com/"})
    last_err = None
    for attempt in range(retries + 1):
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                html = resp.read().decode("utf-8", errors="replace")
            return code, parse(html)
        # A dropped connection is raised as it is, not as URLError. One such fund must not
        # end the run for the other 349.
        except (OSError, http.client.HTTPException) as e:
            last_err = e
            if attempt < retries:
                time.sleep(2 ** attempt)
    return code, {"error": f"fetch failed: {last_err}"}


def _json(url: str, **headers):
    req = urllib.request.Request(url, headers={"User-Agent": UA, **headers})
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8", errors="replace"))


def index_closes(symbol: str) -> dict:
    """{day: close} for the last dozen trading days, each day in the market's own time."""
    if symbol[:2] in ("sz", "sh"):
        try:
            assert not TENCENT_BLOCKED
            node = _json(f"https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param={symbol},day,,,12,")["data"][symbol]
            rows = [(r[0], r[2]) for r in node.get("day") or node.get("qfqday") or []]
            assert len(rows) > 5
        except Exception:
            try:
                rows = [(r["day"][:10], r["close"]) for r in _json("https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/"
                        f"CN_MarketData.getKLineData?symbol={symbol}&scale=240&ma=no&datalen=12")]
            except Exception:
                return {}
        return {d: float(c) for d, c in rows}
    try:
        y = urllib.parse.quote({"hkHSI": "^HSI", "hkHSCEI": "^HSCE"}.get(symbol, symbol))
        r = _json(f"https://query1.finance.yahoo.com/v8/finance/chart/{y}?range=15d&interval=1d")["chart"]["result"][0]
        off = r["meta"].get("gmtoffset", 0)
        return {datetime.fromtimestamp(t + off, timezone.utc).date().isoformat(): round(c, 4)
                for t, c in zip(r["timestamp"], r["indicators"]["quote"][0]["close"]) if c}
    except Exception:
        return {}


def _within_days(d1: str, d2: str, limit: int) -> bool:
    """Both "YYYY-MM-DD"; True when they are at most `limit` calendar days apart."""
    try:
        a = datetime.strptime(d1, "%Y-%m-%d")
        b = datetime.strptime(d2, "%Y-%m-%d")
        return abs((b - a).days) <= limit
    except Exception:
        return False


TENCENT_BLOCKED = []     # filled at the first answer that is a firewall page: from then on only Sina is asked


def fund_days(symbol: str) -> list:
    """[[date, open, close, high, low, hands of 100 units], ...] for the last 15 trading days, prices not adjusted.
    Tencent first. After a few hundred requests in a row it may answer with a firewall page, so Sina is the second source."""
    if not TENCENT_BLOCKED:
        try:
            node = _json(f"https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param={symbol},day,,,15,")["data"][symbol]
            return node.get("day") or node.get("qfqday") or []
        except urllib.error.HTTPError as e:
            if e.code in (403, 501):
                TENCENT_BLOCKED.append(symbol)
        except ValueError:
            TENCENT_BLOCKED.append(symbol)
        except Exception:
            pass
    rows = _json("https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/"
                 f"CN_MarketData.getKLineData?symbol={symbol}&scale=240&ma=no&datalen=15")
    return [[r["day"][:10], r["open"], r["close"], r["high"], r["low"], float(r["volume"]) / 100] for r in rows or []]


def fetch_kline_and_nav(code: str, mkt_hint: str | None = None) -> dict | None:
    """Fetch (a) latest published NAV from Eastmoney f10/lsjz,
    and (b) the LOF closing price on that NAV's date from Tencent K-line.

    Returns: {dwjz, jzrq, navDateClose, prevDwjz, prevJzrq} or None.
    """
    import json as _j
    # 1. Latest NAVs (most recent 5)
    try:
        url = f"https://api.fund.eastmoney.com/f10/lsjz?fundCode={code}&pageIndex=1&pageSize=5"
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Referer": "https://fundf10.eastmoney.com/"})
        with urllib.request.urlopen(req, timeout=10) as resp:
            j = _j.loads(resp.read().decode("utf-8", errors="replace"))
        items = (j.get("Data") or {}).get("LSJZList") or []
        if not items:
            return None
        latest = items[0]
        dwjz = float(latest.get("DWJZ") or 0)
        jzrq = latest.get("FSRQ")  # "YYYY-MM-DD"
        prev = items[1] if len(items) > 1 else None
        prevDwjz = float(prev.get("DWJZ") or 0) if prev else None
        prevJzrq = prev.get("FSRQ") if prev else None
    except Exception:
        return None
    if not dwjz or not jzrq:
        return None

    # 2. K-line close on jzrq date
    #
    # 不复权 (fq 参数留空, 结果在 "day" 键下)，不是 qfq：
    #   • dwjz 和实时价都是不复权口径，拿前复权的收盘价当分母是混用口径；
    #   • 更要命的是腾讯对部分基金的 qfq 序列本身是残缺的 —— 501017 的
    #     qfqday 只有 2019-07-01、2019-07-03 两行，然后直接跳到今天，
    #     没有净值日那条。下面"取 ≤ 净值日的最后一条"的兜底于是拿到
    #     2019 年的 0.805 当成 2026-11-30 的收盘价，算出 -39% 的假折价。
    # 正常基金两种口径取值相同（163402 都是 0.743），所以切换不影响它们。
    nav_date_close = amt = None
    # Try both prefixes if mkt unknown
    prefixes = [mkt_hint] if mkt_hint else ["sz", "sh"]
    for pre in prefixes:
        try:
            day_rows = fund_days(pre + code)
            if not day_rows:
                continue
            for row in day_rows:
                # row: [date, open, close, high, low, ...]
                if row[0] == jzrq:
                    nav_date_close = float(row[2])
                    break
            # If exact date not found (rare), use the LAST close on/before jzrq —
            # but only if it is actually near the NAV date. Without this the loop
            # will happily reach back years for a sparse series.
            if nav_date_close is None:
                for row in reversed(day_rows):
                    if row[0] <= jzrq and _within_days(row[0], jzrq, 10):
                        nav_date_close = float(row[2])
                        break
            # Turnover: hands of 100 units at the close, over the last five full days on record.
            # Today's bar is still growing, so it is left out until the market has closed.
            now = datetime.now(timezone(timedelta(hours=8)))
            today = now.date().isoformat()
            full = [r for r in day_rows if _within_days(r[0], today, 14) and (r[0] < today or now.hour >= 15)][-5:]
            if full:
                amt = round(sum(float(r[5]) * float(r[2]) for r in full) / len(full) / 100, 2)
            if nav_date_close:
                break
        except Exception:
            continue

    return {
        "dwjz": dwjz,
        "jzrq": jzrq,
        "navDateClose": nav_date_close,
        "prevDwjz": prevDwjz,
        "prevJzrq": prevJzrq,
        "amt": amt,
    }


MAX_FAILED = .2      # above this share the source is down or blocking us


def keep_last_known(results: dict) -> int:
    """Give funds that could not be read the status of the previous run: the page shows a
    fund without one as open for subscription. Returns how many were filled in."""
    try:
        old = json.loads(OUT_FILE.read_text(encoding="utf-8"))["data"]
    except (OSError, ValueError, KeyError):
        return 0
    n = 0
    for code, r in results.items():
        prev = old.get(code) or {}
        if "error" in r and prev.get("apply"):
            results[code] = {k: prev.get(k) for k in ("apply", "limit", "redeem", "limit_text", "fee", "fee1")}
            results[code]["stale"] = True
            n += 1
    return n


def main():
    if not CODES_FILE.exists():
        print(f"ERROR: {CODES_FILE} not found", file=sys.stderr)
        sys.exit(1)
    codes = [ln.strip() for ln in CODES_FILE.read_text().splitlines() if ln.strip()]
    print(f"Scraping {len(codes)} LOF funds from Eastmoney...")

    results: dict = {}
    done = 0
    with ThreadPoolExecutor(max_workers=8) as ex:
        futures = {ex.submit(fetch_one, c): c for c in codes}
        for fut in as_completed(futures):
            code, data = fut.result()
            results[code] = data
            done += 1
            if done % 50 == 0 or done == len(codes):
                print(f"  progress: {done}/{len(codes)}")

    failed = [c for c, r in results.items() if "error" in r]
    if len(failed) > MAX_FAILED * len(codes):
        print(f"ERROR: {len(failed)}/{len(codes)} funds could not be read; keeping the old file", file=sys.stderr)
        sys.exit(1)
    if failed:
        print(f"  not read: {len(failed)} {failed[:10]}, previous status kept for {keep_last_known(results)}")

    # 对所有基金拉 (最新已公布净值 + K线收盘价) — 这是新的"自算"baseline
    # 公式 estNav_今 = NAV_published × (rtPrice / closeOnNAVDate)
    # 这种 close-on-NAV-date pair 是修复"24%虚高"问题的关键
    print("\nFetching NAV + K-line for all funds (for accurate estNav)...")
    with ThreadPoolExecutor(max_workers=6) as ex:
        kn = {ex.submit(fetch_kline_and_nav, c): c for c in codes}
        kn_ok = 0
        for i, fut in enumerate(as_completed(kn)):
            c = kn[fut]
            r = fut.result()
            if r:
                results.setdefault(c, {})["nav"] = r
                kn_ok += 1
            if (i+1) % 50 == 0:
                print(f"  nav progress: {i+1}/{len(codes)}")
    print(f"  NAV+K-line ok: {kn_ok}/{len(codes)}")
    with_close = sum(1 for v in results.values() if v.get("nav") and v["nav"].get("navDateClose"))
    print(f"  navDateClose available: {with_close}/{kn_ok}")

    # Closes of the indices the funds follow; the page multiplies them by the live quote.
    from benchmarks import INDEX
    names = {sym: name for sym, name, _b, _e in INDEX.values()}
    with ThreadPoolExecutor(max_workers=5) as ex:
        closes = dict(zip(names, ex.map(index_closes, names)))
    try:
        before = json.loads(OUT_FILE.read_text(encoding="utf-8")).get("idx") or {}
    except (OSError, ValueError):
        before = {}
    idx = {s: {"name": n, "c": closes[s]} if closes[s] else before[s] for s, n in names.items() if closes[s] or s in before}
    for code, (sym, _n, share, err) in INDEX.items():
        if sym in idx and code in results:
            results[code]["index"] = [sym, share, err]
    print(f"  index closes: {sum(bool(c) for c in closes.values())}/{len(names)}, missing {[s for s in names if not closes[s]]}")

    # Compute summary stats
    ok = sum(1 for v in results.values() if "error" not in v and v.get("apply"))
    paused = sum(1 for v in results.values() if v.get("apply") and "暂停" in v["apply"])
    limited = sum(1 for v in results.values() if v.get("limit") is not None and v["limit"] > 0)
    open_funds = sum(1 for v in results.values() if v.get("apply") and "开放" in v["apply"] and v.get("limit") is None)
    over_100 = sum(1 for v in results.values() if v.get("limit") is None or (v.get("limit") and v["limit"] >= 100))
    nav_complete = sum(1 for v in results.values() if v.get("nav") and v["nav"].get("dwjz") and v["nav"].get("navDateClose"))
    with_benchmark = sum(1 for v in results.values() if v.get("index"))

    out = {
        "_meta": {
            "updated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "source": "eastmoney(jjgg/lsjz) + tencent(kline) + yahoo(chart)",
            "total": len(codes),
            "parsed": ok,
            "paused": paused,
            "limited": limited,
            "open": open_funds,
            "eligible_arb": over_100,
            "nav_complete": nav_complete,
            "with_benchmark": with_benchmark,
        },
        "idx": idx,
        "data": results,
    }
    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUT_FILE.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"\nWrote {OUT_FILE} ({OUT_FILE.stat().st_size} bytes)")
    print(f"  parsed={ok}/{len(codes)}, paused={paused}, limited={limited}, fully-open={open_funds}, arb-eligible(>=100)={over_100}")


if __name__ == "__main__":
    main()
