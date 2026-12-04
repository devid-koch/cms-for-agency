import { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import { api } from '../api';
import {
  SERVICE_OPTIONS,
  PRIORITIES,
  LEAD_SOURCES,
  LEAD_STATUSES
} from '../constants';

export default function LeadFormModal({ isOpen, onClose, onSaved, users, initialLead = null }) {
  const isEdit = Boolean(initialLead);
  const [form, setForm] = useState({
    client_name: '',
    business_name: '',
    phone: '',
    email: '',
    website: '',
    services: ['Website Building'],
    budget: '',
    source: 'Website',
    priority: 'Medium',
    status: 'New',
    assigned_to: '',
    next_followup: '',
    notes: ''
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialLead) {
      setForm({
        client_name: initialLead.client_name || '',
        business_name: initialLead.business_name || '',
        phone: initialLead.phone || '',
        email: initialLead.email || '',
        website: initialLead.website || '',
        services: initialLead.services?.length ? initialLead.services : ['Website Building'],
        budget: initialLead.budget ? String(initialLead.budget) : '',
        source: initialLead.source || 'Website',
        priority: initialLead.priority || 'Medium',
        status: initialLead.status || 'New',
        assigned_to: initialLead.assigned_to ? String(initialLead.assigned_to) : '',
        next_followup: initialLead.next_followup || '',
        notes: initialLead.notes || ''
      });
    } else {
      setForm({
        client_name: '',
        business_name: '',
        phone: '',
        email: '',
        website: '',
        services: ['Website Building'],
        budget: '',
        source: 'Website',
        priority: 'Medium',
        status: 'New',
        assigned_to: '',
        next_followup: new Date().toISOString().slice(0, 10),
        notes: ''
      });
    }
    setError('');
  }, [initialLead, isOpen]);

  if (!isOpen) return null;

  const salesReps = (users || []).filter((u) => u.active);

  function toggleService(service) {
    setForm((prev) => {
      const exists = prev.services.includes(service);
      const next = exists
        ? prev.services.filter((s) => s !== service)
        : [...prev.services, service];
      return { ...prev, services: next };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.services.length === 0) {
      setError('Please select at least one service interest.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        budget: Number(form.budget) || 0,
        assigned_to: form.assigned_to ? Number(form.assigned_to) : null
      };
      if (isEdit) {
        await api.updateLead(initialLead.id, payload);
      } else {
        await api.createLead(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save lead');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171614]/45 backdrop-blur-[2px] p-0 sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E6E2D8] w-full max-w-2xl max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#E6E2D8] bg-[#FBF9F5] flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl text-[#171614]">
              {isEdit ? 'Edit Client Lead' : 'New Client Lead'}
            </h2>
            <p className="text-xs text-[#68635B]">
              Capture client details, service interests, and assign a caller.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#989287] hover:text-[#171614] hover:bg-[#EFECE4] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-[#C84B31]/10 border border-[#C84B31]/30 text-[#C84B31] text-xs font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#68635B] mb-1">
                Client Contact Name *
              </label>
              <input
                required
                value={form.client_name}
                onChange={(e) => setForm({ ...form, client_name: e.target.value })}
                placeholder="e.g. Sarah Jenkins"
                className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E6E2D8] rounded-lg focus:outline-none focus:border-[#171614]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#68635B] mb-1">
                Business / Company Name *
              </label>
              <input
                required
                value={form.business_name}
                onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                placeholder="e.g. Bloom & Co. Florals"
                className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E6E2D8] rounded-lg focus:outline-none focus:border-[#171614]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#68635B] mb-1">
                Phone Number *
              </label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 555-0199"
                className="w-full px-3 py-2 text-sm font-mono-num bg-[#FBF9F5] border border-[#E6E2D8] rounded-lg focus:outline-none focus:border-[#171614]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#68635B] mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="client@business.com"
                className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E6E2D8] rounded-lg focus:outline-none focus:border-[#171614]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#68635B] mb-1">
                Website URL
              </label>
              <input
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://business.com"
                className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E6E2D8] rounded-lg focus:outline-none focus:border-[#171614]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#68635B] mb-1">
                Estimated Budget (USD)
              </label>
              <input
                type="number"
                min="0"
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                placeholder="5000"
                className="w-full px-3 py-2 text-sm font-mono-num bg-[#FBF9F5] border border-[#E6E2D8] rounded-lg focus:outline-none focus:border-[#171614]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#68635B] mb-2">
              Interested Services *
            </label>
            <div className="flex flex-wrap gap-2">
              {SERVICE_OPTIONS.map((service) => {
                const selected = form.services.includes(service);
                return (
                  <button
                    key={service}
                    type="button"
                    onClick={() => toggleService(service)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#171614] text-white border-[#171614]'
                        : 'bg-[#FBF9F5] text-[#68635B] border-[#E6E2D8] hover:border-[#171614] hover:text-[#171614]'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5 text-[#C84B31]" />}
                    {service}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#68635B] mb-1">
                Assign To (Caller / Sales)
              </label>
              <select
                value={form.assigned_to}
                onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E6E2D8] rounded-lg bg-[#FBF9F5]"
              >
                <option value="">Unassigned</option>
                {salesReps.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#68635B] mb-1">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E6E2D8] rounded-lg bg-[#FBF9F5]"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#68635B] mb-1">
                Lead Source
              </label>
              <select
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E6E2D8] rounded-lg bg-[#FBF9F5]"
              >
                {LEAD_SOURCES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#68635B] mb-1">
                Next Follow-up Date
              </label>
              <input
                type="date"
                value={form.next_followup}
                onChange={(e) => setForm({ ...form, next_followup: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono-num bg-[#FBF9F5] border border-[#E6E2D8] rounded-lg"
              />
            </div>
            {isEdit && (
              <div>
                <label className="block text-xs font-semibold text-[#68635B] mb-1">
                  Stage
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E6E2D8] rounded-lg bg-[#FBF9F5]"
                >
                  {LEAD_STATUSES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#68635B] mb-1">
              Brief / Requirements
            </label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Client goals, timeline, ad spend, or technical requirements..."
              className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E6E2D8] rounded-lg focus:outline-none focus:border-[#171614]"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[#E6E2D8]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#68635B] hover:bg-[#F7F5F0] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#C84B31] hover:bg-[#AD3D25] disabled:opacity-60 rounded-lg cursor-pointer transition-colors"
            >
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
