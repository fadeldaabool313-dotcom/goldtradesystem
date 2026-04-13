export interface UserPayload {
  id: string;
  email: string;
  role: 'GUEST' | 'TRADER' | 'PARTNER' | 'ADMIN';
}

export interface TickData {
  symbol: string;
  bid: number;
  ask: number;
  timestamp: number;
}

export interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface TradeRequest {
  symbol: string;
  side: 'BUY' | 'SELL';
  orderType: 'MARKET' | 'LIMIT' | 'STOP';
  volume: number;
  price?: number;
  takeProfit?: number;
  stopLoss?: number;
}
