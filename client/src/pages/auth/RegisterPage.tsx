import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { TrendingUp, AlertCircle, Check } from 'lucide-react';
import toast from 'react-hot-toast';

const steps = ['Account', 'Profile', 'Done'];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    email: '', password: '', confirmPassword: '',
    firstName: '', lastName: '', phone: '',
    companyName: '', location: '',
  });

  const update = (field: string, value: string) =>
    setForm(prev => ({ ...prev, [field]: value }));

  const nextStep = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (step === 0) {
      if (form.password !== form.confirmPassword) {
        setError('Passwords do not match');
        return;
      }
      if (form.password.length < 6) {
        setError('Password must be at least 6 characters');
        return;
      }
    }
    setStep(s => Math.min(s + 1, 2));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({
        email: form.email,
        password: form.password,
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone,
        companyName: form.companyName,
        location: form.location,
      });
      toast.success('Account created! Welcome to Gold-Lock.');
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Registration failed.');
      setStep(0);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full px-4 py-3 rounded-xl bg-navy-800/80 border border-navy-700 text-white placeholder-slate-500 focus:outline-none focus:border-gold-500/50 focus:ring-2 focus:ring-gold-500/10 transition-all";

  return (
    <div className="min-h-screen bg-navy-950 flex items-center justify-center p-4">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 right-1/3 w-96 h-96 bg-gold-500/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10 animate-fade-in">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 mb-4 shadow-lg shadow-gold-500/20">
            <TrendingUp className="w-8 h-8 text-navy-950" />
          </div>
          <h1 className="text-3xl font-extrabold bg-gradient-to-r from-gold-400 to-gold-500 bg-clip-text text-transparent">
            Gold-Lock
          </h1>
        </div>

        <div className="glass-panel-strong p-8">
          {/* Step indicator */}
          <div className="flex items-center justify-between mb-8">
            {steps.map((label, i) => (
              <div key={label} className="flex items-center gap-2 flex-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all
                  ${i < step ? 'bg-gold-500 text-navy-950' : i === step ? 'bg-gold-500/20 border-2 border-gold-500 text-gold-400' : 'bg-navy-700 text-slate-500'}`}>
                  {i < step ? <Check className="w-4 h-4" /> : i + 1}
                </div>
                <span className={`text-xs hidden sm:block ${i === step ? 'text-gold-400' : i < step ? 'text-slate-300' : 'text-slate-600'}`}>
                  {label}
                </span>
                {i < steps.length - 1 && (
                  <div className={`flex-1 h-px mx-2 ${i < step ? 'bg-gold-500/40' : 'bg-navy-700'}`} />
                )}
              </div>
            ))}
          </div>

          {error && (
            <div className="flex items-center gap-2 mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Step 0: Account Info */}
          {step === 0 && (
            <form onSubmit={nextStep} className="space-y-4">
              <h2 className="text-lg font-bold text-white mb-4">Account Credentials</h2>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Email Address</label>
                <input type="email" value={form.email} onChange={e => update('email', e.target.value)} required placeholder="trader@example.com" className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Password</label>
                <input type="password" value={form.password} onChange={e => update('password', e.target.value)} required placeholder="Min. 6 characters" className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Confirm Password</label>
                <input type="password" value={form.confirmPassword} onChange={e => update('confirmPassword', e.target.value)} required placeholder="Repeat password" className={inputClass} />
              </div>
              <button type="submit" className="btn-gold w-full py-3 text-sm">Continue →</button>
            </form>
          )}

          {/* Step 1: Profile */}
          {step === 1 && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-lg font-bold text-white mb-4">Profile Details</h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">First Name</label>
                  <input type="text" value={form.firstName} onChange={e => update('firstName', e.target.value)} required placeholder="John" className={inputClass} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Last Name</label>
                  <input type="text" value={form.lastName} onChange={e => update('lastName', e.target.value)} required placeholder="Doe" className={inputClass} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Phone <span className="text-slate-500">(optional)</span></label>
                <input type="tel" value={form.phone} onChange={e => update('phone', e.target.value)} placeholder="+961 70 000 000" className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Company <span className="text-slate-500">(optional)</span></label>
                <input type="text" value={form.companyName} onChange={e => update('companyName', e.target.value)} placeholder="Your firm or company" className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Location <span className="text-slate-500">(optional)</span></label>
                <input type="text" value={form.location} onChange={e => update('location', e.target.value)} placeholder="Beirut, Lebanon" className={inputClass} />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setStep(0)} className="flex-1 py-3 text-sm rounded-xl border border-navy-700 text-slate-400 hover:border-navy-600 hover:text-white transition-all">
                  ← Back
                </button>
                <button type="submit" disabled={loading} className="btn-gold flex-1 py-3 text-sm flex items-center justify-center gap-2">
                  {loading ? <span className="w-4 h-4 border-2 border-navy-900/30 border-t-navy-900 rounded-full animate-spin" /> : 'Create Account'}
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="mt-4 text-center">
          <p className="text-slate-400 text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-gold-400 font-medium hover:text-gold-300 transition-colors">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
