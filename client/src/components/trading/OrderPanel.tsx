import { useState, FormEvent } from 'react';
import { ArrowUp, ArrowDown, Target, ShieldAlert, TrendingUp } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface Props {
  currentPrice: number | null;
  onOrderPlaced?: () => void;
}

export default function OrderPanel({ currentPrice, onOrderPlaced }: Props) {
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [volume, setVolume] = useState('0.01');
  const [price, setPrice] = useState('');
  const [tp, setTp] = useState('');
  const [sl, setSl] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/trading/order', {
        symbol: 'XAUUSD',
        side,
        orderType,
        volume: parseFloat(volume),
        price: orderType === 'LIMIT' ? parseFloat(price) : undefined,
        takeProfit: tp ? parseFloat(tp) : undefined,
        stopLoss: sl ? parseFloat(sl) : undefined,
      });
      toast.success(`${side} order placed successfully!`);
      setTp(''); setSl(''); setPrice('');
      onOrderPlaced?.();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Order failed');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full px-3 py-2.5 rounded-xl bg-navy-800/80 border border-navy-700 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-gold-500/50 transition-all";

  return (
    <div className="glass-panel p-4 h-full flex flex-col">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-4 h-4 text-gold-400" />
        <h3 className="font-bold text-white text-sm">Order Panel</h3>
        <span className="ml-auto text-xs font-semibold text-gold-400">XAUUSD</span>
      </div>

      {/* Buy / Sell toggle */}
      <div className="grid grid-cols-2 gap-1.5 mb-4 p-1 rounded-xl bg-navy-800/80">
        <button
          onClick={() => setSide('BUY')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-bold transition-all
            ${side === 'BUY' ? 'bg-profit text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
        >
          <ArrowUp className="w-4 h-4" />
          BUY
        </button>
        <button
          onClick={() => setSide('SELL')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-bold transition-all
            ${side === 'SELL' ? 'bg-loss text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
        >
          <ArrowDown className="w-4 h-4" />
          SELL
        </button>
      </div>

      {/* Current price display */}
      {currentPrice && (
        <div className="mb-4 p-3 rounded-xl bg-navy-800/60 text-center">
          <span className="text-xs text-slate-500">Market Price</span>
          <div className="text-xl font-bold text-gold-400">${currentPrice.toFixed(2)}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 flex-1">
        {/* Order type */}
        <div className="flex gap-2">
          {(['MARKET', 'LIMIT'] as const).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setOrderType(t)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all border
                ${orderType === t
                  ? 'bg-gold-500/10 border-gold-500/30 text-gold-400'
                  : 'border-navy-700 text-slate-500 hover:text-slate-300'
                }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Volume */}
        <div>
          <label className="text-xs text-slate-500 mb-1 block">Volume (lots)</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={volume}
            onChange={e => setVolume(e.target.value)}
            required
            className={inputClass}
          />
        </div>

        {/* Limit price */}
        {orderType === 'LIMIT' && (
          <div>
            <label className="text-xs text-slate-500 mb-1 block">Limit Price</label>
            <input
              type="number"
              step="0.01"
              value={price}
              onChange={e => setPrice(e.target.value)}
              placeholder={currentPrice?.toFixed(2) ?? '—'}
              className={inputClass}
            />
          </div>
        )}

        {/* TP / SL */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-slate-500 mb-1 flex items-center gap-1">
              <Target className="w-3 h-3 text-profit" /> Take Profit
            </label>
            <input type="number" step="0.01" value={tp} onChange={e => setTp(e.target.value)} placeholder="Optional" className={inputClass} />
          </div>
          <div>
            <label className="text-xs text-slate-500 mb-1 flex items-center gap-1">
              <ShieldAlert className="w-3 h-3 text-loss" /> Stop Loss
            </label>
            <input type="number" step="0.01" value={sl} onChange={e => setSl(e.target.value)} placeholder="Optional" className={inputClass} />
          </div>
        </div>

        <div className="flex-1" />

        {/* Submit button */}
        <button
          type="submit"
          disabled={loading}
          className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60
            ${side === 'BUY' ? 'btn-buy' : 'btn-sell'}`}
        >
          {loading
            ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            : <>{side === 'BUY' ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />} Place {side}</>
          }
        </button>
      </form>
    </div>
  );
}
