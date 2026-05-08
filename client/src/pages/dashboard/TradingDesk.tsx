import { useState, useEffect } from 'react';
import GoldChart from '../../components/chart/GoldChart';
import OrderPanel from '../../components/trading/OrderPanel';
import PositionsTable from '../../components/trading/PositionsTable';
import { getSocket } from '../../services/socket';
import { TrendingUp, TrendingDown, Activity, DollarSign, Shield, LogOut, RefreshCw, Eye, EyeOff, Wallet, PieChart, Percent } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

interface Tick {
  bid: number;
  ask: number;
  timestamp: number;
}

interface DemoFormState {
  login: string;
  password: string;
  server: string;
}

function DemoCredentialsForm({
  onSubmit,
  onCancel,
  isChange,
  loading,
}: {
  onSubmit: (form: DemoFormState) => Promise<void>;
  onCancel?: () => void;
  isChange: boolean;
  loading: boolean;
}) {
  const [form, setForm] = useState<DemoFormState>({ login: '', password: '', server: 'MetaQuotes-Demo' });
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <div className="glass-panel p-6 flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gold-500/10 flex items-center justify-center">
          <Shield className="w-5 h-5 text-gold-400" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-white">
            {isChange ? 'Switch MT5 Account' : 'Link MT5 Demo Account'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Enter your MetaTrader 5 credentials</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="text-xs text-slate-400 mb-1 block">MT5 Login Number</label>
          <input
            type="number"
            required
            placeholder="e.g. 12345678"
            value={form.login}
            onChange={e => setForm(f => ({ ...f, login: e.target.value }))}
            className="w-full px-3 py-2.5 rounded-xl bg-navy-800 border border-navy-700 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-gold-500/60 transition-all"
          />
        </div>

        <div>
          <label className="text-xs text-slate-400 mb-1 block">MT5 Password</label>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              required
              placeholder="Your MT5 password"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              className="w-full px-3 py-2.5 pr-10 rounded-xl bg-navy-800 border border-navy-700 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-gold-500/60 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPass(v => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="text-xs text-slate-400 mb-1 block">Server</label>
          <input
            type="text"
            required
            placeholder="e.g. MetaQuotes-Demo"
            value={form.server}
            onChange={e => setForm(f => ({ ...f, server: e.target.value }))}
            className="w-full px-3 py-2.5 rounded-xl bg-navy-800 border border-navy-700 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-gold-500/60 transition-all"
          />
        </div>

        <div className="flex gap-2 pt-1">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-xl border border-navy-700 text-slate-400 hover:text-white hover:border-navy-600 transition-all text-sm font-semibold"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={loading}
            className="flex-1 btn-gold text-sm py-2.5 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading && <span className="w-4 h-4 border-2 border-navy-900/30 border-t-navy-900 rounded-full animate-spin" />}
            {isChange ? 'Switch Account' : 'Link Account'}
          </button>
        </div>
      </form>

      <p className="text-xs text-slate-600 text-center leading-relaxed">
        Your credentials are encrypted and only used to execute trades via MetaTrader 5.
      </p>
    </div>
  );
}

export default function TradingDesk() {
  const [tick, setTick] = useState<Tick | null>(null);
  const [prevPrice, setPrevPrice] = useState<number | null>(null);
  const [refreshPositions, setRefreshPositions] = useState(0);
  const [demoAccount, setDemoAccount] = useState<any>(null);
  const [accountInfo, setAccountInfo] = useState<any>(null);
  const [loadingDemo, setLoadingDemo] = useState(true);
  const [formMode, setFormMode] = useState<'none' | 'open' | 'change'>('none');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchDemoStatus();
  }, []);

  const fetchAccountInfo = async () => {
    try {
      const res = await api.get('/trade/account-info');
      setAccountInfo(res.data);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    if (demoAccount) {
      fetchAccountInfo();
      const interval = setInterval(fetchAccountInfo, 1000); // 1-second updates for real-time equity
      return () => clearInterval(interval);
    } else {
      setAccountInfo(null);
    }
  }, [demoAccount]);

  const fetchDemoStatus = async () => {
    try {
      const res = await api.get('/trade/demo-account');
      setDemoAccount(res.data);
      if (!res.data) setFormMode('open');
    } catch (err: any) {
      console.error('Failed to fetch demo status', err.response?.status, err.message);
    } finally {
      setLoadingDemo(false);
    }
  };

  const submitCredentials = async (form: DemoFormState) => {
    setSubmitting(true);
    try {
      // If changing, disconnect current first
      if (formMode === 'change') {
        await api.delete('/trade/demo-account');
      }
      await api.post('/trade/request-demo', {
        login: form.login,
        password: form.password,
        server: form.server,
      });
      toast.success('MT5 account linked successfully!');
      setFormMode('none');
      fetchDemoStatus();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to link account');
    } finally {
      setSubmitting(false);
    }
  };

  const disconnectDemoAccount = async () => {
    try {
      await api.delete('/trade/demo-account');
      toast.success('Demo account disconnected.');
      setDemoAccount(null);
      setFormMode('open');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to disconnect account');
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
          { label: 'XAUUSD Bid', value: tick ? `$${tick.bid.toFixed(2)}` : '—', icon: TrendingUp, color: 'text-profit', bg: 'bg-profit/5' },
          { label: 'XAUUSD Ask', value: tick ? `$${tick.ask.toFixed(2)}` : '—', icon: TrendingDown, color: 'text-loss', bg: 'bg-loss/5' },
          { label: 'Spread', value: `$${spread}`, icon: Activity, color: 'text-gold-400', bg: 'bg-gold-500/5' },
          { label: 'Mid Price', value: mid ? `$${mid.toFixed(2)}` : '—', icon: DollarSign,
            color: priceUp ? 'text-profit' : priceDown ? 'text-loss' : 'text-white',
            bg: priceUp ? 'bg-profit/5' : priceDown ? 'bg-loss/5' : 'bg-navy-800/40' },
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

      {/* Account stats bar (shows only if demo account linked) */}
      {demoAccount && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Balance', value: accountInfo ? `$${accountInfo.balance?.toFixed(2)}` : '—', icon: Wallet, color: 'text-white', bg: 'bg-navy-800/40' },
            { label: 'Equity', value: accountInfo ? `$${accountInfo.equity?.toFixed(2)}` : '—', icon: PieChart, color: 'text-gold-400', bg: 'bg-gold-500/5' },
            { label: 'Free Margin', value: accountInfo ? `$${accountInfo.margin_free?.toFixed(2)}` : '—', icon: Activity, color: 'text-profit', bg: 'bg-profit/5' },
            { label: 'Margin Level', value: accountInfo?.margin_level ? `${accountInfo.margin_level.toFixed(2)}%` : '—', icon: Percent, color: 'text-slate-300', bg: 'bg-navy-800/40' },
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
      )}

      {/* Main workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 min-h-0">
        {/* Chart */}
        <div className="glass-panel p-4 flex flex-col min-h-[400px]">
          <GoldChart />
        </div>

        {/* Right panel */}
        <div className="flex flex-col gap-3 min-h-[400px]">

          {/* Loading */}
          {loadingDemo && (
            <div className="glass-panel p-6 flex-1 flex items-center justify-center">
              <span className="w-6 h-6 border-2 border-navy-700 border-t-gold-400 rounded-full animate-spin" />
            </div>
          )}

          {/* No account + no form shown yet */}
          {!loadingDemo && !demoAccount && formMode === 'none' && (
            <div className="glass-panel p-6 flex-1 flex flex-col items-center justify-center text-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gold-500/10 flex items-center justify-center">
                <Shield className="w-8 h-8 text-gold-500" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">No MT5 Account Linked</h3>
                <p className="text-sm text-slate-500 mt-1">Connect your MetaTrader 5 demo account to start trading XAUUSD.</p>
              </div>
              <button onClick={() => setFormMode('open')} className="btn-gold w-full mt-2">
                Link MT5 Account
              </button>
            </div>
          )}

          {/* Credentials form — open or change */}
          {!loadingDemo && (formMode === 'open' || formMode === 'change') && (
            <DemoCredentialsForm
              isChange={formMode === 'change'}
              loading={submitting}
              onSubmit={submitCredentials}
              onCancel={demoAccount ? () => setFormMode('none') : undefined}
            />
          )}

          {/* Active account — info strip + order panel */}
          {!loadingDemo && demoAccount && formMode === 'none' && (
            <>
              {/* Account info strip */}
              <div className="glass-panel px-4 py-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-profit animate-pulse" />
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">MT5 Demo Active</span>
                  </div>
                  <span className="text-xs font-mono text-gold-400 font-bold">#{demoAccount.mt5_login}</span>
                </div>
                {demoAccount.server_name && (
                  <p className="text-xs text-slate-600">{demoAccount.server_name}</p>
                )}

                <div className="flex gap-2 pt-1 mt-1 border-t border-navy-700/50 pt-2">
                  <button
                    onClick={() => setFormMode('change')}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-700 hover:bg-navy-600 border border-navy-600 hover:border-navy-500 text-slate-300 hover:text-white text-xs font-semibold transition-all"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Change Account
                  </button>
                  <button
                    onClick={disconnectDemoAccount}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-loss/10 hover:bg-loss/20 border border-loss/30 hover:border-loss/50 text-loss text-xs font-semibold transition-all"
                  >
                    <LogOut className="w-3 h-3" />
                    Disconnect
                  </button>
                </div>
              </div>

              <OrderPanel
                currentPrice={mid}
                onOrderPlaced={() => setRefreshPositions(n => n + 1)}
              />
            </>
          )}
        </div>
      </div>

      {/* Positions */}
      <div className="glass-panel p-4">
        <PositionsTable currentPrice={mid} key={refreshPositions} />
      </div>
    </div>
  );
}
