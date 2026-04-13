import { useEffect, useState, useCallback } from 'react';
import { ArrowUp, ArrowDown, X, RefreshCcw } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface Trade {
  id: string;
  symbol: string;
  side: string;
  order_type: string;
  volume: number;
  open_price: number;
  take_profit: number | null;
  stop_loss: number | null;
  pnl: number;
  opened_at: string;
}

export default function PositionsTable({ currentPrice }: { currentPrice: number | null }) {
  const [positions, setPositions] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [closing, setClosing] = useState<string | null>(null);

  const fetchPositions = useCallback(async () => {
    try {
      const res = await api.get('/trading/positions');
      setPositions(res.data);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPositions();
    const interval = setInterval(fetchPositions, 5000);
    return () => clearInterval(interval);
  }, [fetchPositions]);

  const closePosition = async (id: string) => {
    setClosing(id);
    try {
      await api.delete(`/trading/order/${id}?closePrice=${currentPrice ?? 2350}`);
      toast.success('Position closed');
      fetchPositions();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to close');
    } finally {
      setClosing(null);
    }
  };

  const getLivePnl = (trade: Trade) => {
    if (!currentPrice) return trade.pnl;
    const diff = trade.side === 'BUY'
      ? currentPrice - trade.open_price
      : trade.open_price - currentPrice;
    return diff * trade.volume * 100;
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-white">Open Positions ({positions.length})</h3>
        <button onClick={fetchPositions} className="p-1.5 rounded-lg hover:bg-navy-700 text-slate-400 hover:text-white transition-colors">
          <RefreshCcw className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[1, 2].map(i => <div key={i} className="skeleton h-12 w-full rounded-xl" />)}
        </div>
      ) : positions.length === 0 ? (
        <div className="text-center py-8 text-slate-500 text-sm">
          No open positions
        </div>
      ) : (
        <div className="space-y-2 overflow-y-auto max-h-52">
          {positions.map(pos => {
            const livePnl = getLivePnl(pos);
            const isPositive = livePnl >= 0;
            return (
              <div key={pos.id} className="flex items-center gap-3 p-3 rounded-xl bg-navy-800/60 border border-navy-700/60 hover:border-navy-600 transition-all group">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${pos.side === 'BUY' ? 'bg-profit/10' : 'bg-loss/10'}`}>
                  {pos.side === 'BUY'
                    ? <ArrowUp className="w-4 h-4 text-profit" />
                    : <ArrowDown className="w-4 h-4 text-loss" />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">{pos.symbol}</span>
                    <span className={`text-xs px-1.5 py-0.5 rounded font-semibold ${pos.side === 'BUY' ? 'bg-profit/10 text-profit' : 'bg-loss/10 text-loss'}`}>
                      {pos.side}
                    </span>
                    <span className="text-xs text-slate-500">{pos.volume} lot</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    @ ${pos.open_price.toFixed(2)}
                    {pos.take_profit && <span className="ml-2 text-profit">TP: {pos.take_profit}</span>}
                    {pos.stop_loss && <span className="ml-2 text-loss">SL: {pos.stop_loss}</span>}
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-sm font-bold ${isPositive ? 'text-profit' : 'text-loss'}`}>
                    {isPositive ? '+' : ''}${livePnl.toFixed(2)}
                  </div>
                </div>
                <button
                  onClick={() => closePosition(pos.id)}
                  disabled={closing === pos.id}
                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-red-500/10 text-slate-500 hover:text-red-400 transition-all"
                  title="Close position"
                >
                  {closing === pos.id
                    ? <span className="w-4 h-4 border border-slate-500 border-t-white rounded-full animate-spin block" />
                    : <X className="w-4 h-4" />
                  }
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
