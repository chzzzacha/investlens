# fetch_data.py
# yfinance로 Yahoo Finance 데이터를 가져와서 demo_data.json으로 저장하는 스크립트
# 사용법: python fetch_data.py

import json
import sys
import io

# Windows 콘솔 인코딩 문제 해결
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

try:
    import yfinance as yf
except ImportError:
    print("yfinance 설치 중...")
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "yfinance"])
    import yfinance as yf

# ===== 여기서 원하는 종목을 수정하세요 =====
SYMBOLS = {
    "005930.KS": "삼성전자",
    "000660.KS": "SK하이닉스",
    "005380.KS": "현대차",
    "035420.KS": "NAVER",
    "035720.KS": "카카오",
    "207940.KS": "삼성바이오로직스",
    "105560.KS": "KB금융",
    "068270.KS": "셀트리온",
}

def safe_round(val, digits=1):
    """None이면 None, 있으면 반올림"""
    if val is None or val == 0:
        return None
    try:
        return round(float(val), digits)
    except:
        return None

def get_pe(info):
    """PER을 여러 키에서 시도"""
    for key in ['trailingPE', 'forwardPE', 'trailingPe', 'forwardPe']:
        val = info.get(key)
        if val and val > 0:
            return safe_round(val, 1)
    return None

def get_pb(info):
    """PBR을 여러 키에서 시도, 없으면 price/bookValue로 직접 계산"""
    for key in ['priceToBook', 'pbRatio']:
        val = info.get(key)
        if val and val > 0:
            return safe_round(val, 2)
    # 직접 계산 시도
    price = info.get('currentPrice') or info.get('regularMarketPrice')
    book = info.get('bookValue')
    if price and book and book > 0:
        return safe_round(price / book, 2)
    return None

def get_dividend_yield(info):
    """배당수익률 (%)"""
    val = info.get('dividendYield')
    if val is None:
        return 0
    fval = float(val)
    if fval > 10:
        # 비정상 (103 등) → dividendRate / price로 재계산 시도
        rate = info.get('dividendRate')
        price = info.get('currentPrice') or info.get('regularMarketPrice')
        if rate and price and price > 0:
            return safe_round((rate / price) * 100, 2)
        return 0  # 신뢰할 수 없으므로 0 처리
    elif fval > 1:
        return safe_round(fval, 2)
    else:
        return safe_round(fval * 100, 2)

def get_roe(info):
    """ROE (%)"""
    val = info.get('returnOnEquity')
    if val is None:
        return None
    fval = float(val)
    if abs(fval) > 1:
        # 이미 퍼센트
        return safe_round(fval, 1)
    else:
        return safe_round(fval * 100, 1)

def fetch_stock_data():
    results = []
    
    for symbol, korean_name in SYMBOLS.items():
        print(f"[FETCH] {korean_name} ({symbol}) ...")
        try:
            ticker = yf.Ticker(symbol)
            info = ticker.info
            
            # 디버그: 사용 가능한 키 출력
            pe_keys = {k: v for k, v in info.items() if 'pe' in k.lower() or 'earning' in k.lower() or 'pb' in k.lower() or 'book' in k.lower()}
            print(f"  Available PE/PB keys: {pe_keys}")
            
            stock = {
                "name": korean_name,
                "symbol": symbol,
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
            
            results.append(stock)
            print(f"  -> PER={stock['per']}, PBR={stock['pbr']}, ROE={stock['roe']}%, DIV={stock['dividendYield']}%")
            
        except Exception as e:
            print(f"  FAIL: {e}")
    
    return results

def main():
    print("=" * 50)
    print("InvestLens - Yahoo Finance Data Fetcher")
    print("=" * 50)
    
    data = fetch_stock_data()
    
    if not data:
        print("\nNo data fetched.")
        return
    
    output_file = "demo_data.json"
    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    
    print(f"\n{'=' * 50}")
    print(f"DONE: {len(data)} stocks saved to {output_file}")
    print(f"{'=' * 50}")

if __name__ == "__main__":
    main()
