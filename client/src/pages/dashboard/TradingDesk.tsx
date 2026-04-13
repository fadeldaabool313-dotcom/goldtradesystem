import { useState, useEffect } from 'react';
import GoldChart from '../../components/chart/GoldChart';
import OrderPanel from '../../components/trading/OrderPanel';
import PositionsTable from '../../components/trading/PositionsTable';
import { getSocket } from '../../services/socket';
import { TrendingUp, TrendingDown, Activity, DollarSign } from 'lucide-react';

interface Tick {
  bid: number;
  ask: number;
  timestamp: number;
}

export default function TradingDesk() {
  const [tick, setTick] = useState<Tick | null>(null);
  const [prevPrice, setPrevPrice] = useState<number | null>(null);
  const [refreshPositions, setRefreshPositions] = useState(0);

  useEffect(() => {
    const socket = getSocket();
    socket.on('tick', (data: Tick) => {
      setTick(prev => {
        if (prev) setPrevPrice((prev.bid + prev.ask) / 2);
        return data;
      });
    });
    return () => { socket.off('tick'); };
  }, []);

  const mid = tick ? (tick.bid + tick.ask) / 2 : null;
  const priceUp = mid !== null && prevPrice !== null && mid > prevPrice;
  const priceDown = mid !== null && prevPrice !== null && mid < prevPrice;
  const spread = tick ? (tick.ask - tick.bid).toFixed(2) : '—';

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      {/* Quick stats bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: 'XAUUSD Bid',
            value: tick ? `$${tick.bid.toFixed(2)}` : '—',
            icon: TrendingUp,
            color: 'text-profit',
            bg: 'bg-profit/5',
          },
          {
            label: 'XAUUSD Ask',
            value: tick ? `$${tick.ask.toFixed(2)}` : '—',
            icon: TrendingDown,
            color: 'text-loss',
            bg: 'bg-loss/5',
          },
          {
            label: 'Spread',
            value: `$${spread}`,
            icon: Activity,
            color: 'text-gold-400',
            bg: 'bg-gold-500/5',
          },
          {
            label: 'Mid Price',
            value: mid ? `$${mid.toFixed(2)}` : '—',
            icon: DollarSign,
            color: priceUp ? 'text-profit' : priceDown ? 'text-loss' : 'text-white',
            bg: priceUp ? 'bg-profit/5' : priceDown ? 'bg-loss/5' : 'bg-navy-800/40',
          },
        ].map(stat => (
          <div key={stat.label} className={`glass-panel p-4 flex items-center gap-3 ${stat.bg} transition-all`}>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${stat.bg}`}>
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
            </div>
            <div>
              <p className="text-xs text-slate-500">{stat.label}</p>
              <p className={`text-base font-bold ${stat.color} transition-all`}>{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 min-h-0">
        {/* Chart area */}
        <div className="glass-panel p-4 flex flex-col min-h-[400px]">
          <GoldChart />
        </div>

        {/* Right panel — order entry */}
        <div className="min-h-[400px]">
          <OrderPanel
            currentPrice={mid}
            onOrderPlaced={() => setRefreshPositions(n => n + 1)}
          />
        </div>
      </div>

      {/* Bottom — positions */}
      <div className="glass-panel p-4">
        <PositionsTable currentPrice={mid} key={refreshPositions} />
      </div>
    </div>
  );
}
