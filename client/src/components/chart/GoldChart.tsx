import { useEffect, useRef, useState } from 'react';
import {
  createChart,
  CandlestickSeries,
  type IChartApi,
  type ISeriesApi,
  type CandlestickData,
  type Time,
} from 'lightweight-charts';
import { getSocket } from '../../services/socket';
import api from '../../services/api';
import { BarChart2 } from 'lucide-react';

interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

const TIMEFRAMES = [
  { label: '1m', value: 60 },
  { label: '5m', value: 300 },
  { label: '15m', value: 900 },
  { label: '1h', value: 3600 },
];

export default function GoldChart() {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const candlesRef = useRef<Candle[]>([]);
  const [timeframe, setTimeframe] = useState(60);
  const [loading, setLoading] = useState(true);
  const [currentPrice, setCurrentPrice] = useState<number | null>(null);

  // Initialise chart
  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { color: 'transparent' },
        textColor: '#94a3b8',
        fontFamily: 'Inter, sans-serif',
        fontSize: 12,
      },
      grid: {
        vertLines: { color: 'rgba(51,65,85,0.3)' },
        horzLines: { color: 'rgba(51,65,85,0.3)' },
      },
      crosshair: {
        mode: 1,
        vertLine: { color: 'rgba(234,179,8,0.4)', width: 1, style: 1 },
        horzLine: { color: 'rgba(234,179,8,0.4)', width: 1, style: 1 },
      },
      rightPriceScale: {
        borderColor: 'rgba(51,65,85,0.5)',
        textColor: '#94a3b8',
      },
      timeScale: {
        borderColor: 'rgba(51,65,85,0.5)',
        timeVisible: true,
        secondsVisible: false,
      },
      width: containerRef.current.clientWidth,
      height: containerRef.current.clientHeight,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderUpColor: '#22c55e',
      borderDownColor: '#ef4444',
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
    });

    chartRef.current = chart;
    seriesRef.current = series;

    // Resize observer
    const ro = new ResizeObserver(() => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    });
    if (containerRef.current) ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      chart.remove();
    };
  }, []);

  // Load historical candles
  useEffect(() => {
    if (!seriesRef.current) return;
    setLoading(true);

    api.get(`/candles?count=150&timeframe=${timeframe}`)
      .then(res => {
        const data: CandlestickData[] = res.data.map((c: Candle) => ({
          time: c.time as Time,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }));
        seriesRef.current?.setData(data);
        candlesRef.current = res.data;
        if (res.data.length > 0) {
          setCurrentPrice(res.data[res.data.length - 1].close);
        }
        chartRef.current?.timeScale().fitContent();
      })
      .finally(() => setLoading(false));
  }, [timeframe]);

  // Live tick feed via WebSocket
  useEffect(() => {
    const socket = getSocket();

    socket.on('XAUUSD_TICK', (tick: { bid: number; ask: number; last?: number; timestamp: number }) => {
      const mid = tick.last || (tick.bid + tick.ask) / 2;
      const nowSec = Math.floor(tick.timestamp / 1000);
      const tf = timeframe;
      const barTime = nowSec - (nowSec % tf);

      setCurrentPrice(mid);

      if (!seriesRef.current) return;

      const candles = candlesRef.current;
      const last = candles[candles.length - 1];

      if (last && last.time === barTime) {
        // Update current bar
        const updated = {
          ...last,
          high: Math.max(last.high, mid),
          low: Math.min(last.low, mid),
          close: mid,
        };
        candles[candles.length - 1] = updated;
        seriesRef.current.update({
          time: barTime as Time,
          open: updated.open,
          high: updated.high,
          low: updated.low,
          close: updated.close,
        });
      } else if (!last || barTime > last.time) {
        // New bar
        const open = last ? last.close : mid;
        const newCandle = { time: barTime, open, high: mid, low: mid, close: mid };
        candles.push(newCandle);
        seriesRef.current.update({
          time: barTime as Time,
          open,
          high: mid,
          low: mid,
          close: mid,
        });
      }
    });

    return () => { socket.off('XAUUSD_TICK'); };
  }, [timeframe]);

  return (
    <div className="flex flex-col h-full">
      {/* Chart toolbar */}
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-gold-400" />
          <span className="text-sm font-semibold text-white">XAUUSD</span>
          {currentPrice && (
            <span className="text-lg font-bold text-gold-400 ml-2">
              ${currentPrice.toFixed(2)}
            </span>
          )}
        </div>
        <div className="flex gap-1">
          {TIMEFRAMES.map(tf => (
            <button
              key={tf.value}
              onClick={() => setTimeframe(tf.value)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all
                ${timeframe === tf.value
                  ? 'bg-gold-500/20 text-gold-400 border border-gold-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-navy-700'
                }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chart container */}
      <div className="relative flex-1">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center">
            <div className="skeleton w-full h-full rounded-xl" />
          </div>
        )}
        <div ref={containerRef} className="w-full h-full" />
      </div>
    </div>
  );
}
