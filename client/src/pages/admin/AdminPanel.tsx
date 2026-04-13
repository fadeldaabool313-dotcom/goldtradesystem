import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Shield, Users, BarChart2, Clock, Check, X, ArrowLeft } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface Stats {
  totalUsers: number;
  activeListings: number;
  totalTrades: number;
  pendingKyc: number;
}

interface PendingUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  company_name: string;
  kyc_status: string;
  created_at: string;
  documents: { id: string; type: string; url: string; status: string }[];
}

export default function AdminPanel() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats | null>(null);
  const [pending, setPending] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [acting, setActing] = useState<string | null>(null);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [s, p] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/kyc-pending'),
      ]);
      setStats(s.data);
      setPending(p.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const approve = async (userId: string) => {
    setActing(userId);
    try {
      await api.put(`/admin/kyc-approve/${userId}`);
      toast.success('Partner approved!');
      fetchAll();
    } catch { toast.error('Approval failed'); }
    finally { setActing(null); }
  };

  const reject = async (userId: string) => {
    setActing(userId);
    try {
      await api.put(`/admin/kyc-reject/${userId}`, { reason: 'Documents did not meet requirements.' });
      toast.success('User notified of rejection.');
      fetchAll();
    } catch { toast.error('Rejection failed'); }
    finally { setActing(null); }
  };

  const statCards = stats ? [
    { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'text-gold-400' },
    { label: 'Active Listings', value: stats.activeListings, icon: BarChart2, color: 'text-profit' },
    { label: 'Total Trades', value: stats.totalTrades, icon: BarChart2, color: 'text-blue-400' },
    { label: 'Pending KYC', value: stats.pendingKyc, icon: Clock, color: stats.pendingKyc > 0 ? 'text-amber-400' : 'text-slate-400' },
  ] : [];

  return (
    <div className="min-h-screen bg-navy-950 p-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => navigate('/dashboard')} className="p-2 rounded-xl hover:bg-navy-700 text-slate-400 hover:text-white transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-3">
            <Shield className="w-6 h-6 text-amber-400" />
            Admin Panel
          </h1>
          <p className="text-slate-400 text-sm">Logged in as <span className="text-amber-400 font-semibold">{user?.email}</span></p>
        </div>
        <button onClick={() => { logout(); navigate('/login'); }}
          className="ml-auto px-4 py-2 rounded-xl border border-navy-700 text-slate-400 hover:text-red-400 hover:border-red-500/30 transition-all text-sm">
          Logout
        </button>
      </div>

      {/* Stats */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          {[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-24 rounded-2xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          {statCards.map(s => (
            <div key={s.label} className="glass-panel p-5">
              <div className="flex items-center gap-2 mb-2">
                <s.icon className={`w-4 h-4 ${s.color}`} />
                <span className="text-xs text-slate-500">{s.label}</span>
              </div>
              <p className={`text-3xl font-extrabold ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* KYC Queue */}
      <div className="glass-panel overflow-hidden">
        <div className="p-5 border-b border-navy-700 flex items-center gap-3">
          <Clock className="w-5 h-5 text-amber-400" />
          <h2 className="font-bold text-white">KYC Review Queue</h2>
          {stats && stats.pendingKyc > 0 && (
            <span className="ml-auto px-2.5 py-0.5 rounded-full bg-amber-400/10 text-amber-400 text-xs font-bold">
              {stats.pendingKyc} pending
            </span>
          )}
        </div>

        {loading ? (
          <div className="p-5 space-y-4">{[1, 2].map(i => <div key={i} className="skeleton h-20 rounded-xl" />)}</div>
        ) : pending.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            <Check className="w-12 h-12 mx-auto mb-4 text-profit opacity-60" />
            <p>All KYC requests have been reviewed.</p>
          </div>
        ) : (
          <div className="divide-y divide-navy-700/50">
            {pending.map(u => (
              <div key={u.id} className="p-5 hover:bg-navy-800/30 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center text-navy-950 font-bold text-base">
                      {u.first_name[0]}{u.last_name[0]}
                    </div>
                    <div>
                      <p className="font-bold text-white text-sm">{u.first_name} {u.last_name}</p>
                      <p className="text-xs text-slate-400">{u.email}</p>
                      {u.company_name && <p className="text-xs text-gold-400">{u.company_name}</p>}
                    </div>
                  </div>

                  <div className="sm:ml-auto flex items-center gap-2">
                    <button
                      onClick={() => setExpandedId(expandedId === u.id ? null : u.id)}
                      className="px-3 py-1.5 rounded-lg text-xs border border-navy-600 text-slate-400 hover:border-navy-500 hover:text-white transition-all"
                    >
                      {expandedId === u.id ? 'Hide Docs' : 'View Docs'}
                    </button>
                    <button
                      onClick={() => reject(u.id)}
                      disabled={!!acting}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                    <button
                      onClick={() => approve(u.id)}
                      disabled={acting === u.id}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-profit/10 border border-profit/30 text-profit hover:bg-profit/20 transition-all disabled:opacity-50"
                    >
                      {acting === u.id
                        ? <span className="w-3.5 h-3.5 border border-profit/30 border-t-profit rounded-full animate-spin" />
                        : <Check className="w-3.5 h-3.5" />}
                      Approve
                    </button>
                  </div>
                </div>

                {expandedId === u.id && (
                  <div className="mt-4 pt-4 border-t border-navy-700/60 animate-fade-in">
                    <p className="text-xs text-slate-500 mb-3">Submitted Documents:</p>
                    {(!u.documents || u.documents.length === 0 || u.documents[0] === null) ? (
                      <p className="text-xs text-slate-500 italic">No documents uploaded yet.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {u.documents.filter(Boolean).map(doc => (
                          <a key={doc.id} href={doc.url} target="_blank" rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-navy-800 border border-navy-700 text-xs text-gold-400 hover:border-gold-500/30 transition-all">
                            {doc.type}
                          </a>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-slate-500 mt-3">
                      Registered: {new Date(u.created_at).toLocaleDateString()}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
