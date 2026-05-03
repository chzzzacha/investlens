from http.server import BaseHTTPRequestHandler
import json
import urllib.parse
from datetime import datetime
import yfinance as yf

def safe_round(val, digits=1):
    if val is None or val == 0:
        return None
    try:
        return round(float(val), digits)
    except:
        return None

def get_pe(info):
    for key in ['trailingPE', 'forwardPE', 'trailingPe', 'forwardPe']:
        val = info.get(key)
        if val and val > 0:
            return safe_round(val, 1)
    return None

def get_pb(info):
    for key in ['priceToBook', 'pbRatio']:
        val = info.get(key)
        if val and val > 0:
            return safe_round(val, 2)
    price = info.get('currentPrice') or info.get('regularMarketPrice')
    book = info.get('bookValue')
    if price and book and book > 0:
        return safe_round(price / book, 2)
    return None

def get_dividend_yield(info):
    val = info.get('dividendYield')
    if val is None:
        return 0
    fval = float(val)
    if fval > 10:
        rate = info.get('dividendRate')
        price = info.get('currentPrice') or info.get('regularMarketPrice')
        if rate and price and price > 0:
            return safe_round((rate / price) * 100, 2)
        return 0
    elif fval > 1:
        return safe_round(fval, 2)
    else:
        return safe_round(fval * 100, 2)

def get_roe(info):
    val = info.get('returnOnEquity')
    if val is None:
        return None
    fval = float(val)
    if abs(fval) > 1:
        return safe_round(fval, 1)
    else:
        return safe_round(fval * 100, 1)

class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed_path = urllib.parse.urlparse(self.path)
        query = urllib.parse.parse_qs(parsed_path.query)
        
        symbols_param = query.get('symbols', [''])[0]
        if not symbols_param:
            self.send_response(400)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(json.dumps({'success': False, 'error': '종목 심볼을 입력해주세요.'}).encode('utf-8'))
            return
            
        symbol_list = [s.strip().upper() for s in symbols_param.split(',') if s.strip()]
        
        results = []
        for sym in symbol_list:
            try:
                ticker = yf.Ticker(sym)
                info = ticker.info
                name = info.get('longName') or info.get('shortName') or sym
                
                stock = {
                    "name": name,
                    "symbol": sym,
                    "price": info.get("currentPrice") or info.get("regularMarketPrice"),
                    "marketCap": round(info.get("marketCap", 0) / 100000000) if info.get("marketCap") else None,
                    "per": get_pe(info),
                    "pbr": get_pb(info),
                    "roe": get_roe(info),
                    "debtRatio": safe_round(info.get("debtToEquity")),
                    "high52w": info.get("fiftyTwoWeekHigh"),
                    "low52w": info.get("fiftyTwoWeekLow"),
                    "dividendYield": get_dividend_yield(info),
                    "sector": info.get("sector") or info.get("industry") or ""
                }
                if stock["price"]: # 가격 정보가 있는 유효한 종목만 추가
                    results.append(stock)
            except Exception as e:
                pass # 에러난 종목은 무시하고 다음 종목 진행
                
        self.send_response(200)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        
        response = {
            'success': True,
            'count': len(results),
            'timestamp': datetime.now().isoformat(),
            'data': results
        }
        self.wfile.write(json.dumps(response).encode('utf-8'))
