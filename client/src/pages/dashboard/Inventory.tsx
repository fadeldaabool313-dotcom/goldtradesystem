import { useEffect, useState } from 'react';
import { Warehouse, Clock, CheckCircle, XCircle, RefreshCcw } from 'lucide-react';
import api from '../../services/api';

interface Reservation {
  id: string;
  listing_title: string;
  purity: number;
  reserved_quantity_grams: number;
  locked_spot_price: number | null;
  premium_per_gram: number;
  status: string;
  created_at: string;
  expires_at: string;
}

const statusConfig: Record<string, { label: string; color: string; icon: typeof Clock }> = {
  PENDING: { label: 'Pending', color: 'text-gold-400 bg-gold-500/10', icon: Clock },
  APPROVED: { label: 'Approved', color: 'text-profit bg-profit/10', icon: CheckCircle },
  COMPLETED: { label: 'Completed', color: 'text-slate-400 bg-navy-700', icon: CheckCircle },
  CANCELLED: { label: 'Cancelled', color: 'text-loss bg-loss/10', icon: XCircle },
  EXPIRED: { label: 'Expired', color: 'text-slate-500 bg-navy-800', icon: XCircle },
};

export default function Inventory() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [myListings, setMyListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'reservations' | 'listings'>('reservations');

  const fetch = () => {
    setLoading(true);
    Promise.all([
      api.get('/market/reservations'),
      api.get('/market/my-listings'),
    ]).then(([r, l]) => {
      setReservations(r.data);
      setMyListings(l.data);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, []);

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-white flex items-center gap-3">
          <Warehouse className="w-6 h-6 text-gold-400" />
          Inventory & Vault
        </h1>
        <button onClick={fetch} className="p-2 rounded-xl hover:bg-navy-700 text-slate-400 hover:text-white transition-colors">
          <RefreshCcw className="w-5 h-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-navy-700 pb-0">
        {([['reservations', 'My Reservations'], ['listings', 'My Listings']] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`pb-3 px-1 text-sm font-semibold border-b-2 transition-all
              ${tab === key ? 'border-gold-500 text-gold-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="skeleton h-20 rounded-2xl" />)}</div>
      ) : tab === 'reservations' ? (
        reservations.length === 0 ? (
          <div className="text-center py-16 text-slate-500">No reservations found.</div>
        ) : (
          <div className="space-y-3">
            {reservations.map(r => {
              const cfg = statusConfig[r.status] || statusConfig.PENDING;
              const Icon = cfg.icon;
              return (
                <div key={r.id} className="glass-panel p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-white text-sm">{r.listing_title}</h3>
                      <span className="text-xs text-slate-500">·</span>
                      <span className="text-xs text-slate-400">{r.purity}% purity</span>
                    </div>
                    <p className="text-sm text-slate-400">
                      <span className="font-semibold text-white">{r.reserved_quantity_grams}g</span> reserved
                      {r.premium_per_gram !== null && (
                        <span className="ml-2 text-xs">Premium: ${r.premium_per_gram}/g</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Created {new Date(r.created_at).toLocaleDateString()}
                      {r.expires_at && ` · Expires ${new Date(r.expires_at).toLocaleDateString()}`}
                    </p>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${cfg.color}`}>
                    <Icon className="w-3.5 h-3.5" />
                    {cfg.label}
                  </span>
                </div>
              );
            })}
          </div>
        )
      ) : (
        myListings.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            <p>You have no listings. Become a Partner to create listings.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {myListings.map(l => (
              <div key={l.id} className="glass-panel p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1">
                  <h3 className="font-bold text-white text-sm">{l.title}</h3>
                  <p className="text-sm text-slate-400 mt-0.5">
                    {l.purity}% · Total: <span className="font-semibold text-white">{l.total_quantity_grams}g</span>
                    {' '}· Available: <span className="font-semibold text-gold-400">{l.available_quantity_grams}g</span>
                  </p>
                  {l.location && <p className="text-xs text-slate-500 mt-1">{l.location}</p>}
                </div>
                <span className={`px-3 py-1.5 rounded-lg text-xs font-bold
                  ${l.status === 'ACTIVE' ? 'bg-profit/10 text-profit' : 'bg-navy-700 text-slate-400'}`}>
                  {l.status}
                </span>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
