import type { TickData, CandleData } from '../types/index.js';

/**
 * MT5 Price Service
 * 
 * In production, this would connect to MetaApi's WebSocket streaming API.
 * For development, it simulates realistic gold price movements.
 */

let currentPrice = 2345.50;
let subscribers: ((tick: TickData) => void)[] = [];
let intervalId: NodeJS.Timeout | null = null;

// Simulated tick data with realistic random walk
function generateTick(): TickData {
  const change = (Math.random() - 0.5) * 2.5; // ±$1.25 movement
  currentPrice = Math.max(2200, Math.min(2500, currentPrice + change));
  const spread = 0.30 + Math.random() * 0.20; // 30-50 cent spread

  return {
    symbol: 'XAUUSD',
    bid: parseFloat(currentPrice.toFixed(2)),
    ask: parseFloat((currentPrice + spread).toFixed(2)),
    timestamp: Date.now(),
  };
}

// Generate candle data for initial chart load
export function generateHistoricalCandles(count: number = 100, timeframe: number = 60): CandleData[] {
  const candles: CandleData[] = [];
  let price = 2300 + Math.random() * 100;
  const now = Math.floor(Date.now() / 1000);
  const currentBarTime = now - (now % timeframe);

  for (let i = count; i >= 1; i--) {
    const open = price;
    const volatility = 1.5 + Math.random() * 3;
    const high = open + Math.random() * volatility;
    const low = open - Math.random() * volatility;
    const close = low + Math.random() * (high - low);
    price = close;

    candles.push({
      time: currentBarTime - i * timeframe,
      open: parseFloat(open.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(close.toFixed(2)),
      volume: Math.floor(100 + Math.random() * 500),
    });
  }

  currentPrice = price;
  return candles;
}

export function subscribe(callback: (tick: TickData) => void): () => void {
  subscribers.push(callback);
  return () => {
    subscribers = subscribers.filter(cb => cb !== callback);
  };
}

export function startPriceStream(): void {
  if (intervalId) return;
  console.log('[MT5 Service] Starting price stream simulation...');

  intervalId = setInterval(() => {
    const tick = generateTick();
    subscribers.forEach(cb => cb(tick));
  }, 1000); // Emit every 1 second
}

export function stopPriceStream(): void {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

export function getCurrentPrice(): TickData {
  return generateTick();
}
