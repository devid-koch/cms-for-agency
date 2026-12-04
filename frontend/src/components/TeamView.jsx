import { useState } from 'react';
import {
  UserPlus,
  ShieldCheck,
  PhoneCall,
  CheckCircle2,
  XCircle,
  X,
  Eye,
  EyeOff,
  KeyRound
} from 'lucide-react';
import { api } from '../api';

export default function TeamView({ users, onRefresh }) {
  const [showModal, setShowModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'sales',
    phone: ''
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [resetTarget, setResetTarget] = useState(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSaving, setResetSaving] = useState(false);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.createUser(form);
      setForm({ name: '', email: '', password: '', role: 'sales', phone: '' });
      setShowPassword(false);
      setShowModal(false);
      onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to create team member');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(member) {
    try {
      await api.updateUser(member.id, { active: !member.active });
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError('');
    setResetSaving(true);
    try {
      await api.updateUser(resetTarget.id, { password: resetPassword });
      setResetTarget(null);
      setResetPassword('');
      onRefresh();
    } catch (err) {
      setResetError(err.message || 'Failed to reset password');
    } finally {
      setResetSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-5 border-b border-[#E6E2D8]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#989287] mb-1">
            Directory
          </p>
          <h1 className="font-display text-3xl text-[#171614] tracking-tight">
            Team &amp; Callers
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#171614] hover:bg-[#2F2D29] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer self-start sm:self-auto"
        >
          <UserPlus className="w-3.5 h-3.5" />
          Add Team Member
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {users.map((member) => (
          <div
            key={member.id}
            className="bg-white rounded-xl border border-[#E6E2D8] p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#171614]">{member.name}</h3>
                  <p className="text-xs text-[#68635B]">{member.email}</p>
                  {member.phone && (
                    <p className="font-mono-num text-[11px] text-[#989287] mt-0.5">{member.phone}</p>
                  )}
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border ${
                    member.role === 'admin'
                      ? 'bg-[#C84B31]/8 text-[#C84B31] border-[#C84B31]/25'
                      : 'bg-[#1F6E58]/8 text-[#1F6E58] border-[#1F6E58]/25'
                  }`}
                >
                  {member.role === 'admin' ? (
                    <ShieldCheck className="w-3 h-3" />
                  ) : (
                    <PhoneCall className="w-3 h-3" />
                  )}
                  {member.role === 'admin' ? 'Admin' : 'Caller'}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 divide-x divide-[#E6E2D8] bg-[#FBF9F5] rounded-lg py-2.5 border border-[#E6E2D8] text-center">
                <div>
                  <div className="font-mono-num text-lg font-semibold text-[#171614]">
                    {member.lead_count}
                  </div>
                  <div className="text-[11px] text-[#68635B]">Assigned</div>
                </div>
                <div>
                  <div className="font-mono-num text-lg font-semibold text-[#1F6E58]">
                    {member.won_count}
                  </div>
                  <div className="text-[11px] text-[#68635B]">Won</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#EFECE4] text-xs">
              <span
                className={`inline-flex items-center gap-1 font-medium ${
                  member.active ? 'text-[#1F6E58]' : 'text-[#989287]'
                }`}
              >
                {member.active ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                {member.active ? 'Active' : 'Inactive'}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setResetTarget(member);
                    setResetPassword('');
                    setResetError('');
                  }}
                  className="inline-flex items-center gap-1 text-[#68635B] hover:text-[#171614] font-medium cursor-pointer"
                >
                  <KeyRound className="w-3 h-3" />
                  Reset PW
                </button>
                <button
                  type="button"
                  onClick={() => toggleActive(member)}
                  className="text-[#68635B] hover:text-[#C84B31] font-semibold cursor-pointer"
                >
                  {member.active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create Team Member Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171614]/45 backdrop-blur-[2px] p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E6E2D8] w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E6E2D8] bg-[#FBF9F5] flex items-center justify-between">
              <h3 className="font-display text-xl text-[#171614]">Add Team Member</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-[#989287] hover:text-[#171614] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-[#C84B31]/10 border border-[#C84B31]/30 text-[#C84B31] text-xs">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#68635B] mb-1">Full Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Samira Khan"
                  className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E6E2D8] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#68635B] mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="samira@agency.com"
                  className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E6E2D8] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#68635B] mb-1">Phone</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1 555-0155"
                  className="w-full px-3 py-2 text-sm font-mono-num bg-[#FBF9F5] border border-[#E6E2D8] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#68635B] mb-1">Role *</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#E6E2D8] rounded-lg bg-[#FBF9F5]"
                  >
                    <option value="sales">Caller / Salesperson</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#68635B] mb-1">Password *</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Min 6 chars"
                      className="w-full pl-3 pr-9 py-2 text-sm bg-[#FBF9F5] border border-[#E6E2D8] rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#989287] hover:text-[#171614] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-medium text-[#68635B] hover:bg-[#F7F5F0] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#C84B31] hover:bg-[#AD3D25] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {saving ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171614]/45 backdrop-blur-[2px] p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E6E2D8] w-full max-w-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E6E2D8] bg-[#FBF9F5] flex items-center justify-between">
              <h3 className="font-display text-xl text-[#171614]">Reset Password</h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="p-1 rounded-lg text-[#989287] hover:text-[#171614] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleResetPassword} className="p-6 space-y-4">
              <p className="text-xs text-[#68635B]">
                Set a new password for <strong className="text-[#171614]">{resetTarget.name}</strong> ({resetTarget.email}).
              </p>

              {resetError && (
                <div className="p-3 rounded-lg bg-[#C84B31]/10 border border-[#C84B31]/30 text-[#C84B31] text-xs">
                  {resetError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#68635B] mb-1">New Password *</label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E6E2D8] rounded-lg"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-[#68635B] hover:bg-[#F7F5F0] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetSaving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#C84B31] hover:bg-[#AD3D25] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {resetSaving ? 'Saving...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
