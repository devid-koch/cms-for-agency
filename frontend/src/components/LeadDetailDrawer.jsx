import { useState, useEffect } from 'react';
import {
  X,
  Phone,
  Mail,
  Globe,
  Building2,
  Calendar,
  Trash2,
  Edit3,
  Send,
  UserCheck
} from 'lucide-react';
import { api } from '../api';
import {
  LEAD_STATUSES,
  PRIORITIES,
  ACTIVITY_TYPES,
  CALL_OUTCOMES,
  STATUS_DOTS,
  PRIORITY_COLORS,
  formatCurrency,
  formatDateTime
} from '../constants';

export default function LeadDetailDrawer({
  leadId,
  user,
  users,
  onClose,
  onUpdated,
  onEditLead
}) {
  const [lead, setLead] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);

  const [actType, setActType] = useState('Call');
  const [actOutcome, setActOutcome] = useState('Interested');
  const [actSummary, setActSummary] = useState('');
  const [nextStatus, setNextStatus] = useState('');
  const [nextFollowup, setNextFollowup] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function loadDetail() {
    if (!leadId) return;
    setLoading(true);
    try {
      const data = await api.getLead(leadId);
      setLead(data.lead);
      setActivities(data.activities || []);
      setNextStatus(data.lead.status);
      setNextFollowup(data.lead.next_followup || '');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDetail();
  }, [leadId]);

  if (!leadId) return null;

  async function handleQuickPatch(patch) {
    try {
      const data = await api.updateLead(lead.id, patch);
      setLead(data.lead);
      await loadDetail();
      onUpdated();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleLogActivity(e) {
    e.preventDefault();
    if (!actSummary.trim()) return;
    setSubmitting(true);
    try {
      const data = await api.addLeadActivity(lead.id, {
        type: actType,
        outcome: actType === 'Call' ? actOutcome : '',
        summary: actSummary.trim(),
        next_status: nextStatus !== lead.status ? nextStatus : undefined,
        next_followup: nextFollowup
      });
      setLead(data.lead);
      setActivities((prev) => [data.activity, ...prev]);
      setActSummary('');
      onUpdated();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete lead for ${lead.business_name}?`)) return;
    try {
      await api.deleteLead(lead.id);
      onUpdated();
      onClose();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-[#171614]/35 backdrop-blur-[2px]">
      <div className="w-full max-w-xl bg-[#FBF9F5] h-full shadow-2xl border-l border-[#E6E2D8] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E6E2D8] bg-white flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="font-display text-2xl text-[#171614] truncate">
              {lead ? lead.business_name : 'Loading...'}
            </h2>
            {lead && (
              <p className="text-xs text-[#68635B]">
                {lead.client_name} • Source: {lead.source}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1">
            {lead && user.role === 'admin' && (
              <>
                <button
                  type="button"
                  onClick={() => onEditLead(lead)}
                  title="Edit lead"
                  className="p-2 rounded-lg text-[#68635B] hover:text-[#171614] hover:bg-[#F7F5F0] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  title="Delete lead"
                  className="p-2 rounded-lg text-[#68635B] hover:text-[#C84B31] hover:bg-[#C84B31]/8 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-[#989287] hover:text-[#171614] hover:bg-[#F7F5F0] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {loading || !lead ? (
          <div className="p-8 text-center text-sm text-[#68635B]">Loading lead details...</div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6">
            {/* Summary Card */}
            <div className="bg-white rounded-xl border border-[#E6E2D8] p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171614]">
                    <span className={`w-2 h-2 rounded-full ${STATUS_DOTS[lead.status]}`} />
                    {lead.status}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-medium border ${PRIORITY_COLORS[lead.priority]}`}>
                    {lead.priority} Priority
                  </span>
                </div>
                <span className="font-mono-num text-sm font-semibold text-[#171614]">
                  {formatCurrency(lead.budget)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">
                <a
                  href={`tel:${lead.phone}`}
                  className="font-mono-num flex items-center gap-2 text-[#C84B31] font-semibold hover:underline"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  {lead.phone}
                </a>
                {lead.email && (
                  <a
                    href={`mailto:${lead.email}`}
                    className="flex items-center gap-2 text-[#171614] hover:text-[#C84B31] truncate"
                  >
                    <Mail className="w-3.5 h-3.5 shrink-0 text-[#989287]" />
                    <span className="truncate">{lead.email}</span>
                  </a>
                )}
                {lead.website && (
                  <a
                    href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-[#171614] hover:text-[#C84B31] truncate"
                  >
                    <Globe className="w-3.5 h-3.5 shrink-0 text-[#989287]" />
                    <span className="truncate">{lead.website}</span>
                  </a>
                )}
                <div className="flex items-center gap-2 text-[#68635B]">
                  <Building2 className="w-3.5 h-3.5 shrink-0 text-[#989287]" />
                  <span>Rep: <strong className="text-[#171614]">{lead.assigned_name || 'Unassigned'}</strong></span>
                </div>
              </div>

              <div className="pt-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#989287] mb-1.5">
                  Interested Services
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(lead.services || []).map((svc) => (
                    <span
                      key={svc}
                      className="px-2.5 py-1 rounded bg-[#F7F5F0] border border-[#E6E2D8] text-xs font-medium text-[#171614]"
                    >
                      {svc}
                    </span>
                  ))}
                </div>
              </div>

              {lead.notes && (
                <div className="pt-2.5 border-t border-[#EFECE4] text-xs text-[#68635B] leading-relaxed">
                  <span className="font-semibold text-[#171614]">Brief: </span>
                  {lead.notes}
                </div>
              )}
            </div>

            {/* Quick Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#68635B] mb-1">Stage</label>
                <select
                  value={lead.status}
                  onChange={(e) => handleQuickPatch({ status: e.target.value })}
                  className="w-full px-2.5 py-2 text-xs font-medium border border-[#E6E2D8] rounded-lg bg-white text-[#171614]"
                >
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#68635B] mb-1">Priority</label>
                <select
                  value={lead.priority}
                  onChange={(e) => handleQuickPatch({ priority: e.target.value })}
                  className="w-full px-2.5 py-2 text-xs font-medium border border-[#E6E2D8] rounded-lg bg-white text-[#171614]"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              {user.role === 'admin' ? (
                <div>
                  <label className="block text-[11px] font-semibold text-[#68635B] mb-1">Assigned Rep</label>
                  <select
                    value={lead.assigned_to || ''}
                    onChange={(e) =>
                      handleQuickPatch({ assigned_to: e.target.value ? Number(e.target.value) : null })
                    }
                    className="w-full px-2.5 py-2 text-xs font-medium border border-[#E6E2D8] rounded-lg bg-white text-[#171614]"
                  >
                    <option value="">Unassigned</option>
                    {(users || []).filter((u) => u.active).map((u) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="flex items-end">
                  {!lead.assigned_to && (
                    <button
                      type="button"
                      onClick={() => handleQuickPatch({ assigned_to: user.id })}
                      className="w-full py-2 px-3 bg-[#1F6E58] hover:bg-[#175745] text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Claim Lead
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Log Call / Activity Form */}
            <form
              onSubmit={handleLogActivity}
              className="bg-white border border-[#E6E2D8] rounded-xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#171614]">
                  Log Call / Activity
                </h3>
                <div className="flex flex-wrap gap-1">
                  {ACTIVITY_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setActType(t)}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                        actType === t
                          ? 'bg-[#171614] text-white'
                          : 'bg-[#F7F5F0] text-[#68635B] hover:text-[#171614]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {actType === 'Call' && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#68635B] mb-1">
                    Call Outcome
                  </label>
                  <select
                    value={actOutcome}
                    onChange={(e) => setActOutcome(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E6E2D8] rounded-lg bg-[#FBF9F5]"
                  >
                    {CALL_OUTCOMES.map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <textarea
                  rows={2}
                  required
                  value={actSummary}
                  onChange={(e) => setActSummary(e.target.value)}
                  placeholder={`Notes from this ${actType.toLowerCase()}...`}
                  className="w-full px-3 py-2 text-sm border border-[#E6E2D8] rounded-lg bg-[#FBF9F5] focus:outline-none focus:border-[#171614]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#68635B] mb-1">
                    Update Stage
                  </label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E6E2D8] rounded-lg bg-[#FBF9F5]"
                  >
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#68635B] mb-1">
                    Next Follow-up
                  </label>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-[#989287] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      value={nextFollowup}
                      onChange={(e) => setNextFollowup(e.target.value)}
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs font-mono-num border border-[#E6E2D8] rounded-lg bg-[#FBF9F5]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#C84B31] hover:bg-[#AD3D25] disabled:opacity-60 text-white text-xs font-semibold rounded-lg cursor-pointer transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Saving...' : `Save ${actType}`}
                </button>
              </div>
            </form>

            {/* Activity Timeline */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#989287] mb-3">
                Timeline
              </h3>
              {activities.length === 0 ? (
                <p className="text-xs text-[#68635B]">No activities logged yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {activities.map((act) => (
                    <div
                      key={act.id}
                      className="p-3.5 rounded-xl border border-[#E6E2D8] bg-white text-sm"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-semibold text-[#171614]">{act.user_name || 'System'}</span>
                          <span className="text-[#C84B31] font-medium">{act.type}</span>
                          {act.outcome && (
                            <span className="px-1.5 py-0.5 rounded bg-[#F7F5F0] border border-[#E6E2D8] text-[#68635B] text-[11px]">
                              {act.outcome}
                            </span>
                          )}
                        </div>
                        <span className="font-mono-num text-[11px] text-[#989287]">
                          {formatDateTime(act.created_at)}
                        </span>
                      </div>
                      <p className="text-[#68635B] text-xs leading-relaxed">{act.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
