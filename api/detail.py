from http.server import BaseHTTPRequestHandler
import json
import urllib.parse
import urllib.request
from datetime import datetime
import yfinance as yf

# 한국 주요 종목 이름 → 티커 매핑
KR_NAME_MAP = {
    "삼성전자": "005930.KS", "삼전": "005930.KS",
    "sk하이닉스": "000660.KS", "에스케이하이닉스": "000660.KS",
    "현대차": "005380.KS", "현대자동차": "005380.KS",
    "네이버": "035420.KS", "naver": "035420.KS",
    "카카오": "035720.KS",
    "삼성바이오로직스": "207940.KS", "삼성바이오": "207940.KS",
    "kb금융": "105560.KS",
    "셀트리온": "068270.KS",
    "lg에너지솔루션": "373220.KS", "lg엔솔": "373220.KS",
    "포스코홀딩스": "005490.KS", "포스코": "005490.KS",
    "신한지주": "055550.KS",
    "하나금융지주": "086790.KS",
    "현대모비스": "012330.KS",
    "삼성sdi": "006400.KS",
    "lg화학": "051910.KS",
    "기아": "000270.KS", "기아차": "000270.KS",
    "카카오뱅크": "323410.KS",
    "크래프톤": "259960.KS",
    "엔씨소프트": "036570.KS",
    "두산에너빌리티": "034020.KS",
    "한국전력": "015760.KS",
    "코스피": "^KS11", "코스닥": "^KQ11",
}


def resolve_symbol(query):
    """종목명 또는 티커를 Yahoo Finance 심볼로 변환."""
    q = query.strip()
    q_key = q.lower().replace(" ", "").replace("(주)", "").replace(".", "")

    # 1. 한국 이름 테이블
    if q_key in KR_NAME_MAP:
        return KR_NAME_MAP[q_key]

    # 2. 직접 티커로 시도
    sym = q.upper().replace(" ", "")
    try:
        t = yf.Ticker(sym)
        info = t.info or {}
        if info.get("currentPrice") or info.get("regularMarketPrice"):
            return sym
    except Exception:
        pass

    # 3. yfinance Search 시도
    try:
        search = yf.Search(q, max_results=5)
        for r in (search.quotes or []):
            if r.get("quoteType") in ("EQUITY", "ETF"):
                return r["symbol"]
    except Exception:
        pass

    # 4. Yahoo Finance 검색 API 직접 호출
    try:
        url = (
            "https://query1.finance.yahoo.com/v1/finance/search"
            f"?q={urllib.parse.quote(q)}&quotesCount=5&newsCount=0"
        )
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read())
            for r in data.get("quotes", []):
                if r.get("quoteType") in ("EQUITY", "ETF"):
                    return r["symbol"]
    except Exception:
        pass

    return sym


def safe_val(val, digits=None):
    if val is None:
        return None
    try:
        f = float(val)
        return round(f, digits) if digits is not None else f
    except Exception:
        return None


def safe_str(val):
    if not val:
        return None
    s = str(val).strip()
    return s if s and s.lower() != "none" else None


def fmt_mktcap(v, currency="USD"):
    if not v:
        return None
    v = float(v)
    p = "₩" if currency == "KRW" else "$"
    if v >= 1e12:
        return f"{p}{v/1e12:.2f}T"
    if v >= 1e9:
        return f"{p}{v/1e9:.2f}B"
    if v >= 1e6:
        return f"{p}{v/1e6:.2f}M"
    return f"{p}{v:.0f}"


def fmt_large(v, currency="USD"):
    if v is None:
        return None
    v = float(v)
    p = "₩" if currency == "KRW" else "$"
    if abs(v) >= 1e12:
        return f"{p}{v/1e12:.2f}T"
    if abs(v) >= 1e9:
        return f"{p}{v/1e9:.2f}B"
    if abs(v) >= 1e6:
        return f"{p}{v/1e6:.2f}M"
    if abs(v) >= 1e3:
        return f"{p}{v/1e3:.1f}K"
    return f"{p}{v:.0f}"


def get_pe(info):
    for k in ["trailingPE", "forwardPE"]:
        v = info.get(k)
        if v is not None:
            return safe_val(v, 1)
    return None


def get_roe(info):
    v = info.get("returnOnEquity")
    if v is None:
        return None
    fv = float(v)
    return round(fv * 100, 1) if abs(fv) <= 1 else round(fv, 1)


def get_div_yield(info):
    v = info.get("dividendYield")
    if v is None:
        return 0
    fv = float(v)
    if fv > 10:
        rate = info.get("dividendRate")
        price = info.get("currentPrice") or info.get("regularMarketPrice")
        if rate and price and float(price) > 0:
            return round(float(rate) / float(price) * 100, 2)
        return 0
    return round(fv if fv > 1 else fv * 100, 2)


def get_news(ticker_obj, limit=5):
    items = []
    try:
        for raw in (ticker_obj.news or [])[:limit]:
            content = raw.get("content") or {}
            title = (
                raw.get("title")
                or (content.get("title") if isinstance(content, dict) else None)
                or ""
            )
            if not title:
                continue
            ts = raw.get("providerPublishTime") or raw.get("publishTime")
            date_str = ""
            if ts:
                try:
                    date_str = datetime.fromtimestamp(ts).strftime("%Y-%m-%d")
                except Exception:
                    pass
            url = raw.get("link") or ""
            if isinstance(content, dict) and not url:
                url = (content.get("canonicalUrl") or {}).get("url", "")
            publisher = raw.get("publisher") or (
                content.get("provider", {}).get("displayName", "")
                if isinstance(content, dict)
                else ""
            )
            items.append(
                {"title": title, "date": date_str, "publisher": publisher, "url": url}
            )
    except Exception:
        pass
    return items


EXCHANGE_MAP = {
    "NMS": "NASDAQ", "NYQ": "NYSE", "KSC": "KRX", "KOE": "KOSDAQ",
    "ASE": "AMEX", "NGM": "NASDAQ", "PCX": "NYSE Arca",
}


class handler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        params = urllib.parse.parse_qs(parsed.query)
        query = (
            params.get("q", [""])[0].strip()
            or params.get("symbol", [""])[0].strip()
        )

        def respond(code, body):
            self.send_response(code)
            self.send_header("Content-type", "application/json; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Cache-Control", "s-maxage=180, stale-while-revalidate=360")
            self.end_headers()
            self.wfile.write(json.dumps(body, ensure_ascii=False).encode("utf-8"))

        if not query:
            return respond(400, {"success": False, "error": "종목명 또는 심볼을 입력해주세요."})

        try:
            symbol = resolve_symbol(query)
            ticker = yf.Ticker(symbol)
            info = ticker.info or {}

            price = info.get("currentPrice") or info.get("regularMarketPrice")
            if not price:
                return respond(
                    404,
                    {
                        "success": False,
                        "error": f"'{query}' 종목을 찾을 수 없습니다. 정확한 이름이나 티커를 입력해주세요.",
                    },
                )

            prev_close = info.get("previousClose") or info.get("regularMarketPreviousClose")
            change = info.get("regularMarketChange")
            change_pct = info.get("regularMarketChangePercent")

            if change is None and prev_close and price:
                change = round(float(price) - float(prev_close), 4)
            if change_pct is None and prev_close and change is not None and float(prev_close) != 0:
                change_pct = round(float(change) / float(prev_close) * 100, 2)

            currency = info.get("currency", "USD")
            exchange = EXCHANGE_MAP.get(info.get("exchange", ""), info.get("exchange", ""))

            analyst_target = None
            t_mean = info.get("targetMeanPrice")
            if t_mean:
                analyst_target = {
                    "low": safe_val(info.get("targetLowPrice"), 2),
                    "mean": safe_val(t_mean, 2),
                    "high": safe_val(info.get("targetHighPrice"), 2),
                    "recommendation": info.get("recommendationKey", ""),
                }

            earnings_date = None
            for ts_key in ["earningsTimestamp", "earningsTimestampStart"]:
                ts = info.get(ts_key)
                if ts:
                    try:
                        earnings_date = datetime.fromtimestamp(ts).strftime("%Y-%m-%d")
                        break
                    except Exception:
                        pass

            data = {
                "name": safe_str(info.get("longName") or info.get("shortName")) or symbol,
                "symbol": symbol,
                "exchange": exchange,
                "currency": currency,
                "price": safe_val(price, 4),
                "prevClose": safe_val(prev_close, 4),
                "change": safe_val(change, 4),
                "changePct": safe_val(change_pct, 2),
                "marketCap": fmt_mktcap(info.get("marketCap"), currency),
                "per": get_pe(info),
                "pbr": safe_val(info.get("priceToBook"), 2),
                "roe": get_roe(info),
                "debtRatio": safe_val(info.get("debtToEquity"), 1),
                "high52w": safe_val(info.get("fiftyTwoWeekHigh"), 4),
                "low52w": safe_val(info.get("fiftyTwoWeekLow"), 4),
                "beta": safe_val(info.get("beta"), 2),
                "sharesOutstanding": info.get("sharesOutstanding"),
                "dividendYield": get_div_yield(info),
                "revenue": fmt_large(info.get("totalRevenue"), currency),
                "netIncome": fmt_large(info.get("netIncomeToCommon"), currency),
                "netIncomeRaw": info.get("netIncomeToCommon"),
                "eps": safe_val(info.get("trailingEps"), 2),
                "earningsDate": earnings_date,
                "analystTarget": analyst_target,
                "sector": safe_str(info.get("sector")),
                "industry": safe_str(info.get("industry")),
                "description": safe_str(info.get("longBusinessSummary")),
                "news": get_news(ticker),
            }

            respond(200, {"success": True, "data": data})

        except Exception as e:
            respond(500, {"success": False, "error": f"서버 오류: {str(e)}"})
