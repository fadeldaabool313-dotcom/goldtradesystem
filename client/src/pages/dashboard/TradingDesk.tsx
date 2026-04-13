import { useState, useEffect } from 'react';
import GoldChart from '../../components/chart/GoldChart';
import OrderPanel from '../../components/trading/OrderPanel';
import PositionsTable from '../../components/trading/PositionsTable';
import { getSocket } from '../../services/socket';
import { TrendingUp, TrendingDown, Activity, DollarSign, Shield } from 'lucide-react';
import toast from 'react-hot-toast';

interface Tick {
  bid: number;
  ask: number;
  timestamp: number;
}

export default function TradingDesk() {
  const [tick, setTick] = useState<Tick | null>(null);
  const [prevPrice, setPrevPrice] = useState<number | null>(null);
  const [refreshPositions, setRefreshPositions] = useState(0);
  const [demoAccount, setDemoAccount] = useState<any>(null);
  const [loadingDemo, setLoadingDemo] = useState(true);

  useEffect(() => {
    fetchDemoStatus();
  }, []);

  const fetchDemoStatus = async () => {
    try {
      console.log('[DEBUG] Calling /trade/demo-account...');
      const res = await api.get('/trade/demo-account');
      console.log('[DEBUG] Response:', res.data);
      setDemoAccount(res.data);
    } catch (err: any) {
      console.error('Failed to fetch demo status', err.response?.status, err.message);
    } finally {
      setLoadingDemo(false);
    }
  };

  const openDemoAccount = async () => {
    try {
      await api.post('/trade/request-demo');
      toast.success('MT5 Demo Account Assigned!');
      fetchDemoStatus();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to open demo account');
    }
  };

  useEffect(() => {
    const socket = getSocket();
    socket.on('XAUUSD_TICK', (data: Tick) => {
      setTick(prev => {
        if (prev) setPrevPrice((prev.bid + prev.ask) / 2);
        return data;
      });
    });
    return () => { socket.off('XAUUSD_TICK'); };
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
          {!demoAccount && !loadingDemo ? (
            <div className="glass-panel p-6 h-full flex flex-col items-center justify-center text-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gold-500/10 flex items-center justify-center">
                <Shield className="w-8 h-8 text-gold-500" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">No MT5 Demo Linked</h3>
                <p className="text-sm text-slate-500 mt-1">Open an automatic demo account to start trading XAUUSD in real-time.</p>
              </div>
              <button 
                onClick={openDemoAccount}
                className="btn-gold w-full mt-2"
              >
                Open Demo Account
              </button>
            </div>
          ) : (
            <OrderPanel
              currentPrice={mid}
              onOrderPlaced={() => setRefreshPositions(n => n + 1)}
            />
          )}
        </div>
      </div>

      {/* Bottom — positions */}
      <div className="glass-panel p-4">
        <PositionsTable currentPrice={mid} key={refreshPositions} />
      </div>
    </div>
  );
}
