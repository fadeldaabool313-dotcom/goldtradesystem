import { useEffect, useState } from 'react';
import { BookOpen, ArrowUp, ArrowDown, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import api from '../../services/api';

interface Trade {
  id: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  order_type: string;
  volume: number;
  open_price: number;
  close_price: number | null;
  pnl: number;
  status: string;
  opened_at: string;
  closed_at: string | null;
}

export default function Journal() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/trading/history?limit=100').then(res => setTrades(res.data)).finally(() => setLoading(false));
  }, []);

  const closed = trades.filter(t => t.status === 'CLOSED');
  const wins = closed.filter(t => t.pnl > 0);
  const totalPnl = closed.reduce((sum, t) => sum + t.pnl, 0);
  const winRate = closed.length > 0 ? ((wins.length / closed.length) * 100).toFixed(1) : '0.0';

  const stats = [
    { label: 'Total Trades', value: closed.length, icon: BookOpen, color: 'text-white' },
    { label: 'Win Rate', value: `${winRate}%`, icon: TrendingUp, color: parseFloat(winRate) >= 50 ? 'text-profit' : 'text-loss' },
    { label: 'Total P&L', value: `${totalPnl >= 0 ? '+' : ''}$${totalPnl.toFixed(2)}`, icon: DollarSign, color: totalPnl >= 0 ? 'text-profit' : 'text-loss' },
    { label: 'Winning Trades', value: wins.length, icon: TrendingUp, color: 'text-profit' },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      <h1 className="text-2xl font-extrabold text-white flex items-center gap-3">
        <BookOpen className="w-6 h-6 text-gold-400" />
        Trade Journal & Analytics
      </h1>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map(s => (
          <div key={s.label} className="glass-panel p-4">
            <div className="flex items-center gap-2 mb-2">
              <s.icon className={`w-4 h-4 ${s.color}`} />
              <span className="text-xs text-slate-500">{s.label}</span>
            </div>
            <p className={`text-2xl font-extrabold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Trade history table */}
      <div className="glass-panel overflow-hidden">
        <div className="p-4 border-b border-navy-700">
          <h2 className="font-bold text-white text-sm">Trade History</h2>
        </div>
        {loading ? (
          <div className="p-4 space-y-3">{[1, 2, 3].map(i => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>
        ) : trades.length === 0 ? (
          <div className="text-center py-16 text-slate-500 text-sm">No trade history yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-500 border-b border-navy-700">
                  {['Symbol', 'Side', 'Type', 'Volume', 'Open', 'Close', 'P&L', 'Status', 'Date'].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-700/50">
                {trades.map(t => (
                  <tr key={t.id} className="hover:bg-navy-800/40 transition-colors">
                    <td className="px-4 py-3 font-semibold text-white">{t.symbol}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold
                        ${t.side === 'BUY' ? 'bg-profit/10 text-profit' : 'bg-loss/10 text-loss'}`}>
                        {t.side === 'BUY' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
                        {t.side}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{t.order_type}</td>
                    <td className="px-4 py-3 text-slate-300">{t.volume}</td>
                    <td className="px-4 py-3 text-slate-300">${t.open_price?.toFixed(2)}</td>
                    <td className="px-4 py-3 text-slate-300">{t.close_price ? `$${t.close_price.toFixed(2)}` : '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`font-bold ${t.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                        {t.pnl >= 0 ? '+' : ''}${t.pnl?.toFixed(2)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-semibold
                        ${t.status === 'OPEN' ? 'bg-gold-500/10 text-gold-400' : t.status === 'CLOSED' ? 'bg-slate-700 text-slate-400' : 'bg-navy-700 text-slate-500'}`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                      {new Date(t.opened_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
