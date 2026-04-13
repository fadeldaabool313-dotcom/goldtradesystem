import { useEffect, useState, FormEvent } from 'react';
import { Store, Plus, Filter, MapPin, Scale, X } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getSocket } from '../../services/socket';
import toast from 'react-hot-toast';

interface Listing {
  id: string;
  title: string;
  purity: number;
  total_quantity_grams: number;
  available_quantity_grams: number;
  premium_per_gram: number;
  location: string;
  seller_first_name: string;
  seller_last_name: string;
  seller_company: string;
  created_at: string;
}

export default function Marketplace() {
  const { user } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [spotPrice, setSpotPrice] = useState<number>(2350);
  const [showCreate, setShowCreate] = useState(false);
  const [reservingId, setReservingId] = useState<string | null>(null);
  const [reserveQty, setReserveQty] = useState('');

  // Track live spot price
  useEffect(() => {
    const socket = getSocket();
    socket.on('tick', (tick: { bid: number; ask: number }) => {
      setSpotPrice((tick.bid + tick.ask) / 2);
    });
    return () => { socket.off('tick'); };
  }, []);

  const fetchListings = () => {
    api.get('/market/listings').then(res => setListings(res.data)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchListings(); }, []);

  const handleReserve = async (listingId: string) => {
    if (!reserveQty || parseFloat(reserveQty) <= 0) {
      toast.error('Enter a valid quantity');
      return;
    }
    try {
      await api.post('/market/reserve', { listingId, quantityGrams: parseFloat(reserveQty) });
      toast.success('Reservation placed!');
      setReservingId(null);
      setReserveQty('');
      fetchListings();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Reservation failed');
    }
  };

  const [createForm, setCreateForm] = useState({ title: '', purity: '99.99', totalQuantityGrams: '', premiumPerGram: '0', location: '', deliveryTerms: '' });

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/market/listings', {
        title: createForm.title,
        purity: parseFloat(createForm.purity),
        totalQuantityGrams: parseFloat(createForm.totalQuantityGrams),
        premiumPerGram: parseFloat(createForm.premiumPerGram),
        location: createForm.location,
        deliveryTerms: createForm.deliveryTerms,
      });
      toast.success('Listing created!');
      setShowCreate(false);
      fetchListings();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to create listing');
    }
  };

  const inputClass = "w-full px-3 py-2.5 rounded-xl bg-navy-800/80 border border-navy-700 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-gold-500/50 transition-all";

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-3">
            <Store className="w-6 h-6 text-gold-400" />
            Physical Gold Market
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Live Spot: <span className="text-gold-400 font-bold">${spotPrice.toFixed(2)}/oz</span>
            {' '}· Final price = spot + seller premium
          </p>
        </div>
        {(user?.role === 'PARTNER' || user?.role === 'ADMIN') && (
          <button onClick={() => setShowCreate(true)} className="btn-gold flex items-center gap-2 text-sm py-2.5">
            <Plus className="w-4 h-4" /> New Listing
          </button>
        )}
      </div>

      {/* Listings grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <div key={i} className="skeleton h-48 rounded-2xl" />)}
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-20 text-slate-500">
          <Store className="w-12 h-12 mx-auto mb-4 opacity-40" />
          <p>No active listings yet.</p>
          {(user?.role === 'PARTNER' || user?.role === 'ADMIN') && (
            <button onClick={() => setShowCreate(true)} className="btn-gold inline-flex items-center gap-2 mt-4 text-sm">
              <Plus className="w-4 h-4" /> Create First Listing
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {listings.map(l => {
            const totalPricePerGram = spotPrice / 31.1035 + l.premium_per_gram;
            const totalValue = totalPricePerGram * l.available_quantity_grams;
            return (
              <div key={l.id} className="glass-panel p-5 flex flex-col gap-4 hover:border-gold-500/20 transition-all group">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-white group-hover:text-gold-400 transition-colors">{l.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {l.seller_company || `${l.seller_first_name} ${l.seller_last_name}`}
                    </p>
                  </div>
                  <span className="px-2 py-1 rounded-lg bg-gold-500/10 text-gold-400 text-xs font-bold">
                    {l.purity}%
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="p-2 rounded-xl bg-navy-800/60">
                    <p className="text-xs text-slate-500 flex items-center gap-1"><Scale className="w-3 h-3" /> Available</p>
                    <p className="font-bold text-white">{l.available_quantity_grams.toFixed(1)}g</p>
                  </div>
                  <div className="p-2 rounded-xl bg-navy-800/60">
                    <p className="text-xs text-slate-500">Premium/g</p>
                    <p className={`font-bold ${l.premium_per_gram >= 0 ? 'text-profit' : 'text-loss'}`}>
                      {l.premium_per_gram >= 0 ? '+' : ''}${l.premium_per_gram.toFixed(2)}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Live Total Price / gram</p>
                  <p className="text-lg font-extrabold text-gold-400">${totalPricePerGram.toFixed(2)}</p>
                  <p className="text-xs text-slate-500 mt-0.5">Total available value: ${totalValue.toFixed(0)}</p>
                </div>

                {l.location && (
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {l.location}
                  </p>
                )}

                {reservingId === l.id ? (
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0.1" step="0.1"
                      value={reserveQty}
                      onChange={e => setReserveQty(e.target.value)}
                      placeholder="Grams to reserve"
                      className="flex-1 px-3 py-2 rounded-xl bg-navy-800 border border-gold-500/30 text-white text-sm focus:outline-none"
                    />
                    <button onClick={() => handleReserve(l.id)} className="btn-gold px-3 py-2 text-sm">Reserve</button>
                    <button onClick={() => setReservingId(null)} className="p-2 rounded-xl hover:bg-navy-700 text-slate-400"><X className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <button
                    onClick={() => { setReservingId(l.id); setReserveQty(''); }}
                    className="w-full py-2.5 rounded-xl border border-gold-500/30 text-gold-400 text-sm font-semibold hover:bg-gold-500/10 transition-all"
                  >
                    Reserve & Lock In
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create listing modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="glass-panel-strong w-full max-w-md p-6 animate-fade-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-white">Create Listing</h2>
              <button onClick={() => setShowCreate(false)} className="p-2 hover:bg-navy-700 rounded-xl text-slate-400"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <input value={createForm.title} onChange={e => setCreateForm(f => ({ ...f, title: e.target.value }))} required placeholder="Listing title" className={inputClass} />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-500 mb-1 block">Purity (%)</label>
                  <input type="number" step="0.01" value={createForm.purity} onChange={e => setCreateForm(f => ({ ...f, purity: e.target.value }))} className={inputClass} />
                </div>
                <div>
                  <label className="text-xs text-slate-500 mb-1 block">Quantity (grams)</label>
                  <input type="number" step="0.1" required value={createForm.totalQuantityGrams} onChange={e => setCreateForm(f => ({ ...f, totalQuantityGrams: e.target.value }))} className={inputClass} />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-500 mb-1 block">Premium per gram (USD) — use negative for discount</label>
                <input type="number" step="0.01" value={createForm.premiumPerGram} onChange={e => setCreateForm(f => ({ ...f, premiumPerGram: e.target.value }))} className={inputClass} />
              </div>
              <input value={createForm.location} onChange={e => setCreateForm(f => ({ ...f, location: e.target.value }))} placeholder="Location (e.g. Beirut, Lebanon)" className={inputClass} />
              <textarea value={createForm.deliveryTerms} onChange={e => setCreateForm(f => ({ ...f, deliveryTerms: e.target.value }))} placeholder="Delivery terms (optional)" rows={2} className={inputClass + ' resize-none'} />
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="flex-1 py-2.5 rounded-xl border border-navy-700 text-slate-400 hover:border-navy-600 hover:text-white transition-all text-sm">Cancel</button>
                <button type="submit" className="btn-gold flex-1 py-2.5 text-sm">Create Listing</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
