import { ArrowUpRight, PhoneCall, AlertCircle } from 'lucide-react';
import {
  formatCurrency,
  formatDateTime,
  LEAD_STATUSES,
  STATUS_DOTS
} from '../constants';

export default function DashboardView({ stats, user, onNavigateLeads, onOpenAddLead }) {
  if (!stats) {
    return (
      <div className="p-12 text-center text-sm text-[#68635B]">Loading overview...</div>
    );
  }

  const totalByService = Object.values(stats.byService || {}).reduce((a, b) => a + b, 0) || 1;
  const serviceEntries = Object.entries(stats.byService || {}).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-[#E6E2D8]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#989287] mb-1">
            {user.role === 'admin' ? 'Agency Overview' : 'Sales Desk'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl text-[#171614] tracking-tight">
            Good day, {user.name.split(' ')[0]}.
          </h1>
        </div>
        {user.role === 'admin' && (
          <button
            type="button"
            onClick={onOpenAddLead}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#171614] hover:bg-[#2F2D29] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer self-start sm:self-auto"
          >
            + Add Client Lead
          </button>
        )}
      </div>

      {/* Unified Metric Strip */}
      <div className="bg-white rounded-xl border border-[#E6E2D8] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E6E2D8]">
        <div className="p-6">
          <div className="text-xs font-medium text-[#68635B]">Total Leads</div>
          <div className="font-mono-num text-3xl font-medium text-[#171614] mt-2">
            {stats.totalLeads}
          </div>
          <div className="text-xs text-[#68635B] mt-2">
            <span className="font-mono-num font-semibold text-[#171614]">{stats.newLeads}</span> awaiting first call
          </div>
        </div>

        <div className="p-6">
          <div className="text-xs font-medium text-[#68635B]">Open Pipeline</div>
          <div className="font-mono-num text-3xl font-medium text-[#171614] mt-2">
            {formatCurrency(stats.pipelineValue)}
          </div>
          <div className="text-xs text-[#68635B] mt-2">
            Active deals in progress
          </div>
        </div>

        <div className="p-6">
          <div className="text-xs font-medium text-[#68635B]">Closed Won</div>
          <div className="font-mono-num text-3xl font-medium text-[#1F6E58] mt-2">
            {formatCurrency(stats.wonValue)}
          </div>
          <div className="text-xs text-[#68635B] mt-2">
            <span className="font-mono-num font-semibold text-[#1F6E58]">{stats.wonCount}</span> converted client{stats.wonCount === 1 ? '' : 's'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigateLeads({ followup: 'due' })}
          className="p-6 text-left hover:bg-[#FBF9F5] transition-colors cursor-pointer group rounded-b-xl lg:rounded-r-xl lg:rounded-bl-none"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#68635B]">Follow-ups Due</span>
            <ArrowUpRight className="w-4 h-4 text-[#989287] group-hover:text-[#C84B31] transition-colors" />
          </div>
          <div className="font-mono-num text-3xl font-medium text-[#171614] mt-2">
            {stats.followupsDueToday + stats.overdueFollowups}
          </div>
          <div className="text-xs mt-2 flex items-center gap-2.5">
            <span className="text-[#68635B]">
              <span className="font-mono-num font-semibold text-[#171614]">{stats.followupsDueToday}</span> today
            </span>
            {stats.overdueFollowups > 0 && (
              <span className="text-[#C84B31] font-semibold inline-flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {stats.overdueFollowups} overdue
              </span>
            )}
          </div>
        </button>
      </div>

      {/* Stage & Service Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#E6E2D8] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-bold text-[#171614]">Pipeline by Stage</h2>
            <button
              type="button"
              onClick={() => onNavigateLeads({})}
              className="text-xs font-semibold text-[#C84B31] hover:underline cursor-pointer"
            >
              Open Pipeline →
            </button>
          </div>
          <div className="space-y-3.5">
            {LEAD_STATUSES.map((status) => {
              const count = stats.byStatus?.[status] || 0;
              const pct = stats.totalLeads ? Math.round((count / stats.totalLeads) * 100) : 0;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => onNavigateLeads({ status })}
                  className="w-full text-left group cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="flex items-center gap-2 font-medium text-[#171614] group-hover:text-[#C84B31]">
                      <span className={`w-2 h-2 rounded-full ${STATUS_DOTS[status]}`} />
                      {status}
                    </span>
                    <span className="font-mono-num text-[#68635B]">
                      {count} <span className="text-[#989287]">({pct}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#F1EDE4] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#171614] group-hover:bg-[#C84B31] rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E6E2D8] p-6">
          <h2 className="text-sm font-bold text-[#171614] mb-5">Service Interest Breakdown</h2>
          {serviceEntries.length === 0 ? (
            <p className="text-sm text-[#68635B]">No service data yet.</p>
          ) : (
            <div className="space-y-4">
              {serviceEntries.map(([service, count]) => {
                const pct = Math.round((count / totalByService) * 100);
                return (
                  <button
                    key={service}
                    type="button"
                    onClick={() => onNavigateLeads({ service })}
                    className="w-full text-left group cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-[#171614] group-hover:text-[#C84B31]">
                        {service}
                      </span>
                      <span className="font-mono-num text-[#68635B]">{count} leads</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#F1EDE4] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1F6E58] rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl border border-[#E6E2D8] p-6">
        <h2 className="text-sm font-bold text-[#171614] mb-4">Recent Call &amp; Sales Log</h2>
        {(!stats.recentActivities || stats.recentActivities.length === 0) ? (
          <p className="text-sm text-[#68635B]">No activity logged yet.</p>
        ) : (
          <div className="divide-y divide-[#EFECE4]">
            {stats.recentActivities.map((act) => (
              <div key={act.id} className="py-3.5 flex items-start gap-3.5">
                <div className="w-7 h-7 rounded-full bg-[#F7F5F0] border border-[#E6E2D8] text-[#171614] flex items-center justify-center shrink-0 mt-0.5">
                  <PhoneCall className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#171614]">{act.user_name || 'System'}</span>
                    <span className="text-[#989287]">logged</span>
                    <span className="font-medium text-[#C84B31]">{act.type}</span>
                    {act.outcome && (
                      <span className="px-1.5 py-0.5 rounded bg-[#F7F5F0] border border-[#E6E2D8] text-[#68635B] text-[11px]">
                        {act.outcome}
                      </span>
                    )}
                    <span className="text-[#989287]">for</span>
                    <span className="font-semibold text-[#171614]">
                      {act.business_name}
                    </span>
                  </div>
                  <p className="text-xs text-[#68635B] mt-1 leading-relaxed">{act.summary}</p>
                </div>
                <span className="font-mono-num text-[11px] text-[#989287] shrink-0">
                  {formatDateTime(act.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
