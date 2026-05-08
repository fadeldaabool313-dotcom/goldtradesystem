import MetaTrader5 as mt5
import time
import requests
import threading
from flask import Flask, request, jsonify

app = Flask(__name__)

# Configuration
NODE_SERVER_URL = "http://localhost:5000/api/v1/internal/tick"
SYMBOL = "XAUUSD"

def tick_loop():
    print(f"Starting tick loop for {SYMBOL}...")
    while True:
        if not mt5.terminal_info():
            print("MT5 not connected, waiting...")
            time.sleep(5)
            continue
            
        tick = mt5.symbol_info_tick(SYMBOL)
        if tick:
            data = {
                "symbol": SYMBOL,
                "bid": tick.bid,
                "ask": tick.ask,
                "last": tick.last,
                "volume": tick.volume,
                "time_msc": tick.time_msc
            }
            try:
                requests.post(NODE_SERVER_URL, json=data, timeout=0.1)
            except Exception as e:
                pass # Node server might be down temporarily
        
        time.sleep(0.1) # 10 ticks per second (100ms)

@app.route('/trade', methods=['POST'])
def execute_trade():
    data = request.json
    login = data.get('login')
    password = data.get('password')
    server = data.get('server')
    symbol = data.get('symbol', SYMBOL)
    action_type = data.get('type') # BUY or SELL
    volume = float(data.get('volume', 0.01))
    sl = data.get('sl')
    tp = data.get('tp')

    # Login to the specified demo account
    if not mt5.initialize(login=int(login), password=password, server=server):
        return jsonify({"error": f"Failed to login to MT5 account {login}: {mt5.last_error()}"}), 400

    point = mt5.symbol_info(symbol).point
    price = mt5.symbol_info_tick(symbol).ask if action_type == 'BUY' else mt5.symbol_info_tick(symbol).bid
    
    order_type = mt5.ORDER_TYPE_BUY if action_type == 'BUY' else mt5.ORDER_TYPE_SELL
    
    request_data = {
        "action": mt5.TRADE_ACTION_DEAL,
        "symbol": symbol,
        "volume": volume,
        "type": order_type,
        "price": price,
        "magic": 123456,
        "comment": "Gold-Lock Demo Trade",
        "type_time": mt5.ORDER_TIME_GTC,
        "type_filling": mt5.ORDER_FILLING_IOC,
    }

    if sl:
        request_data["sl"] = float(sl)
    if tp:
        request_data["tp"] = float(tp)

    result = mt5.order_send(request_data)
    
    if result.retcode != mt5.TRADE_RETCODE_DONE:
        return jsonify({"error": f"Trade failed: {result.comment}"}), 400

    return jsonify({
        "ticket": result.order,
        "price": result.price,
        "volume": result.volume,
        "comment": "Success"
    })

@app.route('/close', methods=['POST'])
def close_trade():
    data = request.json
    login = data.get('login')
    password = data.get('password')
    server = data.get('server')
    ticket = int(data.get('ticket'))
    symbol = data.get('symbol', SYMBOL)

    if not mt5.initialize(login=int(login), password=password, server=server):
        return jsonify({"error": f"Failed to login to MT5: {mt5.last_error()}"}), 400

    # Get the open position by ticket
    position = mt5.positions_get(ticket=ticket)
    if not position:
        return jsonify({"error": f"No open position with ticket {ticket}"}), 404

    pos = position[0]

    # Close by sending opposite direction trade
    close_type = mt5.ORDER_TYPE_SELL if pos.type == mt5.ORDER_TYPE_BUY else mt5.ORDER_TYPE_BUY
    close_price = mt5.symbol_info_tick(symbol).bid if close_type == mt5.ORDER_TYPE_SELL else mt5.symbol_info_tick(symbol).ask

    request_data = {
        "action": mt5.TRADE_ACTION_DEAL,
        "symbol": symbol,
        "volume": pos.volume,
        "type": close_type,
        "position": ticket,
        "price": close_price,
        "magic": 123456,
        "comment": "Gold-Lock Close",
        "type_time": mt5.ORDER_TIME_GTC,
        "type_filling": mt5.ORDER_FILLING_IOC,
    }

    result = mt5.order_send(request_data)

    if result.retcode != mt5.TRADE_RETCODE_DONE:
        return jsonify({"error": f"Close failed: {result.comment} (code {result.retcode})"}), 400

    return jsonify({
        "ticket": result.order,
        "close_price": result.price,
        "volume": result.volume,
        "comment": "Position closed"
    })

@app.route('/account', methods=['POST'])
def get_account_info():
    data = request.json
    login = data.get('login')
    password = data.get('password')
    server = data.get('server')

    if not mt5.initialize(login=int(login), password=password, server=server):
        return jsonify({"error": f"Failed to login to MT5: {mt5.last_error()}"}), 400

    account_info = mt5.account_info()
    if account_info is None:
        return jsonify({"error": "Failed to get account info"}), 400

    info_dict = account_info._asdict()
    return jsonify({
        "balance": info_dict.get("balance"),
        "equity": info_dict.get("equity"),
        "margin": info_dict.get("margin"),
        "margin_free": info_dict.get("margin_free"),
        "margin_level": info_dict.get("margin_level"),
        "currency": info_dict.get("currency")
    })

if __name__ == "__main__":
    if not mt5.initialize():
        print("MetaTrader5 initialisation failed, error code =", mt5.last_error())
        # We don't exit here because the /trade might handle it or user might start MT5 later
    
    # Start tick loop in background
    threading.Thread(target=tick_loop, daemon=True).start()
    
    # Start Flask API
    app.run(port=5001)
