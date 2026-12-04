import { useState } from 'react';
import { Lock, Mail, ArrowRight, ShieldCheck, PhoneCall, Eye, EyeOff } from 'lucide-react';
import { api } from '../api';

export default function LoginView({ onSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api.login(email, password);
      onSuccess(data);
    } catch (err) {
      setError(err.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(role) {
    if (role === 'admin') {
      setEmail('admin@agency.com');
      setPassword('admin123');
    } else {
      setEmail('sales@agency.com');
      setPassword('sales123');
    }
    setError('');
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#171614] flex flex-col lg:flex-row">
      {/* Left Editorial Panel */}
      <div className="lg:w-[46%] bg-[#171614] text-[#F7F5F0] p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md bg-[#C84B31] flex items-center justify-center text-white font-bold text-sm tracking-tight">
            AF
          </div>
          <span className="text-sm font-semibold tracking-wide uppercase text-[#E6E2D8]">
            AgencyFlow
          </span>
        </div>

        <div className="my-12 lg:my-0 max-w-md">
          <p className="text-xs uppercase tracking-[0.2em] text-[#C84B31] font-semibold mb-4">
            Client Acquisition &amp; Sales Desk
          </p>
          <h1 className="font-display text-4xl sm:text-5xl leading-[1.08] tracking-tight text-white mb-5">
            Every client inquiry, from first call to signed retainer.
          </h1>
          <p className="text-sm text-[#A8A298] leading-relaxed">
            Built for agencies delivering Software Development, Website Building, Digital Marketing, and Meta Ads Management.
          </p>
        </div>

        <div className="pt-8 border-t border-white/10 grid grid-cols-3 gap-6 text-xs">
          <div>
            <div className="font-mono-num text-lg font-medium text-white">01</div>
            <div className="text-[#A8A298] mt-0.5">Admin Lead Intake</div>
          </div>
          <div>
            <div className="font-mono-num text-lg font-medium text-white">02</div>
            <div className="text-[#A8A298] mt-0.5">Caller Assignment</div>
          </div>
          <div>
            <div className="font-mono-num text-lg font-medium text-white">03</div>
            <div className="text-[#A8A298] mt-0.5">Pipeline &amp; Follow-ups</div>
          </div>
        </div>
      </div>

      {/* Right Sign-In Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <h2 className="font-display text-3xl text-[#171614] tracking-tight">
              Sign in to workspace
            </h2>
            <p className="text-sm text-[#68635B] mt-1">
              Enter your agency credentials to continue.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-[#C84B31]/10 border border-[#C84B31]/30 text-[#C84B31] text-xs font-medium">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#68635B] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#989287] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@agency.com"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-[#E6E2D8] rounded-lg focus:outline-none focus:border-[#171614] transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#68635B] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#989287] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-[#E6E2D8] rounded-lg focus:outline-none focus:border-[#171614] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#989287] hover:text-[#171614] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[#C84B31] hover:bg-[#AD3D25] disabled:opacity-60 text-white font-semibold text-sm rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-[#E6E2D8]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#989287] mb-3">
              Demo Credentials
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo('admin')}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#E6E2D8] hover:border-[#171614] text-xs font-medium text-[#171614] transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#C84B31]" />
                Admin
              </button>
              <button
                type="button"
                onClick={() => fillDemo('sales')}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#E6E2D8] hover:border-[#171614] text-xs font-medium text-[#171614] transition-colors cursor-pointer"
              >
                <PhoneCall className="w-3.5 h-3.5 text-[#1F6E58]" />
                Caller / Sales
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
