import { useState } from 'react';
import {
  Search,
  Plus,
  LayoutGrid,
  List,
  Phone,
  Calendar,
  ArrowUpRight,
  FilterX
} from 'lucide-react';
import {
  LEAD_STATUSES,
  SERVICE_OPTIONS,
  PRIORITIES,
  STATUS_DOTS,
  PRIORITY_COLORS,
  formatCurrency
} from '../constants';

export default function LeadsView({
  leads,
  users,
  user,
  filters,
  onFilterChange,
  onSelectLead,
  onOpenAddLead
}) {
  const [viewMode, setViewMode] = useState('table');
  const today = new Date().toISOString().slice(0, 10);

  const hasActiveFilters =
    filters.search ||
    (filters.status && filters.status !== 'All') ||
    (filters.service && filters.service !== 'All') ||
    (filters.priority && filters.priority !== 'All') ||
    (filters.assigned_to && filters.assigned_to !== 'All') ||
    (filters.followup && filters.followup !== 'All');

  function clearFilters() {
    onFilterChange({
      search: '',
      status: 'All',
      service: 'All',
      priority: 'All',
      assigned_to: 'All',
      followup: 'All'
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-5 border-b border-[#E6E2D8]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#989287] mb-1">
            {filters.followup === 'due' ? 'Action Queue' : 'Pipeline'}
          </p>
          <h1 className="font-display text-3xl text-[#171614] tracking-tight">
            {filters.followup === 'due' ? 'Follow-ups Due' : 'Client Leads'}
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex rounded-lg border border-[#E6E2D8] bg-[#FBF9F5] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                viewMode === 'table'
                  ? 'bg-[#171614] text-white'
                  : 'text-[#68635B] hover:text-[#171614]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                viewMode === 'board'
                  ? 'bg-[#171614] text-white'
                  : 'text-[#68635B] hover:text-[#171614]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Board
            </button>
          </div>

          {user.role === 'admin' && (
            <button
              type="button"
              onClick={onOpenAddLead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#C84B31] hover:bg-[#AD3D25] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Lead
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-xl border border-[#E6E2D8] p-3 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
        <div className="relative col-span-2 sm:flex-1 sm:min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-[#989287] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={filters.search || ''}
            onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
            placeholder="Search client, business, phone, or email..."
            className="w-full pl-8 pr-3 py-2 sm:py-1.5 text-xs bg-[#FBF9F5] border border-[#E6E2D8] rounded-lg focus:outline-none focus:border-[#171614]"
          />
        </div>

        <select
          value={filters.status || 'All'}
          onChange={(e) => onFilterChange({ ...filters, status: e.target.value })}
          className="px-2.5 py-1.5 text-xs font-medium border border-[#E6E2D8] rounded-lg bg-[#FBF9F5] text-[#171614]"
        >
          <option value="All">All Stages</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          value={filters.service || 'All'}
          onChange={(e) => onFilterChange({ ...filters, service: e.target.value })}
          className="px-2.5 py-1.5 text-xs font-medium border border-[#E6E2D8] rounded-lg bg-[#FBF9F5] text-[#171614]"
        >
          <option value="All">All Services</option>
          {SERVICE_OPTIONS.map((svc) => (
            <option key={svc} value={svc}>{svc}</option>
          ))}
        </select>

        <select
          value={filters.priority || 'All'}
          onChange={(e) => onFilterChange({ ...filters, priority: e.target.value })}
          className="px-2.5 py-1.5 text-xs font-medium border border-[#E6E2D8] rounded-lg bg-[#FBF9F5] text-[#171614]"
        >
          <option value="All">All Priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        <select
          value={filters.followup || 'All'}
          onChange={(e) => onFilterChange({ ...filters, followup: e.target.value })}
          className="px-2.5 py-1.5 text-xs font-medium border border-[#E6E2D8] rounded-lg bg-[#FBF9F5] text-[#171614]"
        >
          <option value="All">Any Follow-up</option>
          <option value="due">Due Today or Overdue</option>
          <option value="today">Due Today</option>
          <option value="overdue">Overdue</option>
        </select>

        {user.role === 'admin' && (
          <select
            value={filters.assigned_to || 'All'}
            onChange={(e) => onFilterChange({ ...filters, assigned_to: e.target.value })}
            className="px-2.5 py-1.5 text-xs font-medium border border-[#E6E2D8] rounded-lg bg-[#FBF9F5] text-[#171614]"
          >
            <option value="All">All Reps</option>
            <option value="unassigned">Unassigned</option>
            {(users || []).map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        )}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#C84B31] hover:bg-[#C84B31]/8 rounded-lg cursor-pointer"
          >
            <FilterX className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      {/* Content */}
      {leads.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E6E2D8] p-12 text-center">
          <p className="text-sm font-medium text-[#171614]">No leads match your current filters.</p>
          <p className="text-xs text-[#68635B] mt-1">
            {user.role === 'admin'
              ? 'Reset filters or add a new client lead.'
              : 'Reset filters or check with your admin for new assignments.'}
          </p>
        </div>
      ) : viewMode === 'table' ? (
        <>
          {/* Mobile Card List */}
          <div className="md:hidden space-y-3">
            {leads.map((lead) => {
              const isOverdue =
                lead.next_followup &&
                lead.next_followup < today &&
                lead.status !== 'Won' &&
                lead.status !== 'Lost';
              return (
                <div
                  key={lead.id}
                  onClick={() => onSelectLead(lead.id)}
                  className="bg-white rounded-xl border border-[#E6E2D8] p-4 space-y-3 active:bg-[#FBF9F5]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#171614] truncate">
                        {lead.business_name}
                      </div>
                      <div className="text-xs text-[#68635B] mt-0.5">{lead.client_name}</div>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded text-[11px] font-medium border ${PRIORITY_COLORS[lead.priority]}`}
                    >
                      {lead.priority}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(lead.services || []).map((svc) => (
                      <span
                        key={svc}
                        className="px-2 py-0.5 rounded bg-[#F7F5F0] border border-[#E6E2D8] text-[#171614] text-[11px] font-medium"
                      >
                        {svc}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-[#EFECE4] text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#171614]">
                      <span className={`w-2 h-2 rounded-full ${STATUS_DOTS[lead.status]}`} />
                      {lead.status}
                    </span>
                    <span className="font-mono-num font-semibold text-[#171614]">
                      {formatCurrency(lead.budget)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <a
                      href={`tel:${lead.phone}`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-mono-num inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#C84B31]/10 text-[#C84B31] font-semibold"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {lead.phone}
                    </a>
                    <div className="text-right text-[11px] text-[#68635B]">
                      <div>{lead.assigned_name || 'Unassigned'}</div>
                      {lead.next_followup && (
                        <div className={`font-mono-num ${isOverdue ? 'text-[#C84B31] font-semibold' : ''}`}>
                          Due {lead.next_followup}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-xl border border-[#E6E2D8] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6E2D8] bg-[#FBF9F5] text-[11px] font-semibold text-[#68635B] uppercase tracking-wider">
                    <th className="py-3 px-4">Business &amp; Contact</th>
                    <th className="py-3 px-4">Services</th>
                    <th className="py-3 px-4">Stage</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Budget</th>
                    <th className="py-3 px-4">Assigned</th>
                    <th className="py-3 px-4">Follow-up</th>
                    <th className="py-3 px-4 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] text-sm">
                  {leads.map((lead) => {
                    const isOverdue =
                      lead.next_followup &&
                      lead.next_followup < today &&
                      lead.status !== 'Won' &&
                      lead.status !== 'Lost';
                    return (
                      <tr
                        key={lead.id}
                        onClick={() => onSelectLead(lead.id)}
                        className="hover:bg-[#FBF9F5] transition-colors cursor-pointer group"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#171614] group-hover:text-[#C84B31] transition-colors">
                            {lead.business_name}
                          </div>
                          <div className="text-xs text-[#68635B] flex items-center gap-2 mt-0.5">
                            <span>{lead.client_name}</span>
                            <span className="text-[#D4CFC4]">•</span>
                            <span className="font-mono-num inline-flex items-center gap-1 text-[11px]">
                              <Phone className="w-3 h-3 text-[#989287]" />
                              {lead.phone}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1 max-w-[230px]">
                            {(lead.services || []).map((svc) => (
                              <span
                                key={svc}
                                className="px-2 py-0.5 rounded bg-[#F7F5F0] border border-[#E6E2D8] text-[#171614] text-[11px] font-medium"
                              >
                                {svc}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171614]">
                            <span className={`w-2 h-2 rounded-full ${STATUS_DOTS[lead.status]}`} />
                            {lead.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium border ${PRIORITY_COLORS[lead.priority]}`}
                          >
                            {lead.priority}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono-num text-xs font-semibold text-[#171614]">
                          {formatCurrency(lead.budget)}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#68635B]">
                          {lead.assigned_name || (
                            <span className="text-[#C84B31] font-medium">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono-num text-xs">
                          {lead.next_followup ? (
                            <span
                              className={`inline-flex items-center gap-1 ${
                                isOverdue ? 'text-[#C84B31] font-semibold' : 'text-[#68635B]'
                              }`}
                            >
                              <Calendar className="w-3 h-3" />
                              {lead.next_followup}
                            </span>
                          ) : (
                            <span className="text-[#989287]">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#68635B] group-hover:text-[#C84B31]">
                            Open
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Kanban Board View */
        <div className="flex gap-3.5 overflow-x-auto pb-4">
          {LEAD_STATUSES.map((status) => {
            const colLeads = leads.filter((l) => l.status === status);
            return (
              <div
                key={status}
                className="w-72 shrink-0 bg-[#FBF9F5] rounded-xl border border-[#E6E2D8] flex flex-col max-h-[72vh]"
              >
                <div className="px-3.5 py-2.5 border-b border-[#E6E2D8] flex items-center justify-between bg-white rounded-t-xl">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#171614]">
                    <span className={`w-2 h-2 rounded-full ${STATUS_DOTS[status]}`} />
                    {status}
                  </span>
                  <span className="font-mono-num text-xs text-[#989287]">{colLeads.length}</span>
                </div>
                <div className="p-2.5 space-y-2.5 overflow-y-auto">
                  {colLeads.map((lead) => (
                    <div
                      key={lead.id}
                      onClick={() => onSelectLead(lead.id)}
                      className="bg-white rounded-lg border border-[#E6E2D8] p-3 hover:border-[#171614] cursor-pointer space-y-2 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-[#171614] leading-snug">
                            {lead.business_name}
                          </div>
                          <div className="text-[11px] text-[#68635B] mt-0.5">{lead.client_name}</div>
                        </div>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${PRIORITY_COLORS[lead.priority]}`}>
                          {lead.priority}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(lead.services || []).slice(0, 3).map((svc) => (
                          <span
                            key={svc}
                            className="px-1.5 py-0.5 rounded bg-[#F7F5F0] text-[#68635B] text-[10px] font-medium"
                          >
                            {svc}
                          </span>
                        ))}
                      </div>
                      <div className="pt-2 border-t border-[#EFECE4] flex items-center justify-between text-[11px]">
                        <span className="font-mono-num font-semibold text-[#171614]">
                          {formatCurrency(lead.budget)}
                        </span>
                        <span className="text-[#68635B] truncate max-w-[120px]">
                          {lead.assigned_name || 'Unassigned'}
                        </span>
                      </div>
                    </div>
                  ))}
                  {colLeads.length === 0 && (
                    <div className="py-8 text-center text-xs text-[#989287]">Empty</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
