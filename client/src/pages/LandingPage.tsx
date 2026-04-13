import { Link } from 'react-router-dom';
import { TrendingUp, Shield, Activity, Globe, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-navy-950 text-slate-300">
      {/* Background glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/4 -right-1/4 w-[800px] h-[800px] bg-gold-500/10 rounded-full blur-[120px]" />
        <div className="absolute -bottom-1/4 -left-1/4 w-[800px] h-[800px] bg-blue-500/10 rounded-full blur-[120px]" />
      </div>

      {/* Navbar */}
      <nav className="relative z-10 border-b border-navy-800/50 bg-navy-950/50 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-navy-950" />
              </div>
              <span className="text-xl font-extrabold bg-gradient-to-r from-gold-400 to-gold-600 bg-clip-text text-transparent">
                Gold-Lock
              </span>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/login" className="text-sm font-semibold text-slate-300 hover:text-white transition-colors">
                Sign In
              </Link>
              <Link to="/register" className="btn-gold text-sm px-5 py-2.5">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-32">
          <div className="text-center max-w-4xl mx-auto animate-fade-in">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gold-500/30 bg-gold-500/10 text-gold-400 text-sm font-semibold mb-8">
              <span className="w-2 h-2 rounded-full bg-gold-400 animate-pulse" />
              Institutional Grade Platform
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold text-white tracking-tight mb-8 leading-tight">
              The Future of <br className="hidden sm:block" />
              <span className="bg-gradient-to-r from-gold-400 via-yellow-200 to-gold-500 bg-clip-text text-transparent">
                Gold Trading
              </span>
            </h1>
            <p className="text-lg md:text-xl text-slate-400 mb-10 max-w-2xl mx-auto leading-relaxed">
              Trade physical gold with institutional liquidity, real-time pricing powered by MetaTrader 5, and bank-grade security.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/register" className="btn-gold w-full sm:w-auto px-8 py-4 text-base flex items-center justify-center gap-2">
                Open Account <ArrowRight className="w-5 h-5" />
              </Link>
              <Link to="/login" className="w-full sm:w-auto px-8 py-4 text-base font-semibold text-white bg-navy-800 hover:bg-navy-700 rounded-xl transition-all border border-navy-700 hover:border-navy-600 flex items-center justify-center gap-2">
                View Live Markets
              </Link>
            </div>
          </div>

          {/* Features Grid */}
          <div className="mt-32 grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: Activity,
                title: 'Real-Time MT5 Data',
                desc: 'Millisecond price updates derived directly from MetaTrader 5 live feeds.',
              },
              {
                icon: Shield,
                title: 'Secure Vault Network',
                desc: 'Institutional peer-to-peer network with verified partners and KYC compliance.',
              },
              {
                icon: Globe,
                title: 'Global Delivery',
                desc: 'Reserve and lock physical gold from verified suppliers worldwide.',
              },
            ].map((f, i) => (
              <div key={i} className="glass-panel p-8 animate-fade-in" style={{ animationDelay: `${i * 150}ms` }}>
                <div className="w-12 h-12 rounded-xl bg-navy-800 flex items-center justify-center mb-6 border border-navy-700">
                  <f.icon className="w-6 h-6 text-gold-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{f.title}</h3>
                <p className="text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
          
          {/* Trust Indicators */}
          <div className="mt-32 border-t border-navy-800/50 pt-16">
            <p className="text-center text-sm font-semibold text-slate-500 uppercase tracking-wider mb-8">
              Trusted by Institutions Worldwide
            </p>
            <div className="flex flex-wrap justify-center gap-8 md:gap-16 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
               {/* Placeholders for partner logos */}
               <div className="text-xl font-bold font-serif text-white">LBMA Member</div>
               <div className="text-xl font-bold font-sans tracking-tighter text-white">GlobalVaults</div>
               <div className="text-xl font-bold font-mono text-white">METAQUOTES</div>
            </div>
          </div>
        </div>
      </main>
      
      <footer className="border-t border-navy-800/50 py-12 text-center text-slate-500 text-sm relative z-10">
        <p>&copy; {new Date().getFullYear()} Gold-Lock Institutional. All rights reserved.</p>
      </footer>
    </div>
  );
}
