import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Kanban,
  CalendarClock,
  Users,
  LogOut,
  Menu,
  X,
  Plus
} from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api';
import LoginView from './components/LoginView';
import DashboardView from './components/DashboardView';
import LeadsView from './components/LeadsView';
import TeamView from './components/TeamView';
import LeadFormModal from './components/LeadFormModal';
import LeadDetailDrawer from './components/LeadDetailDrawer';

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [stats, setStats] = useState(null);
  const [leads, setLeads] = useState([]);
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    status: 'All',
    service: 'All',
    priority: 'All',
    assigned_to: 'All',
    followup: 'All'
  });

  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [selectedLeadId, setSelectedLeadId] = useState(null);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    api
      .getMe()
      .then((res) => setUser(res.user))
      .catch(() => setStoredToken(null))
      .finally(() => setAuthChecking(false));
  }, []);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const [statsRes, leadsRes, usersRes] = await Promise.all([
        api.getLeadStats(),
        api.getLeads(filters),
        api.getUsers()
      ]);
      setStats(statsRes);
      setLeads(leadsRes.leads || []);
      setUsers(usersRes.users || []);
    } catch (err) {
      if (err.status === 401) {
        setStoredToken(null);
        setUser(null);
      }
    }
  }, [user, filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleLoginSuccess({ token, user: loggedInUser }) {
    setStoredToken(token);
    setUser(loggedInUser);
    setActiveTab('dashboard');
  }

  function handleLogout() {
    setStoredToken(null);
    setUser(null);
    setSelectedLeadId(null);
  }

  function navigateToLeads(preset = {}) {
    setFilters({
      search: '',
      status: preset.status || 'All',
      service: preset.service || 'All',
      priority: preset.priority || 'All',
      assigned_to: preset.assigned_to || 'All',
      followup: preset.followup || 'All'
    });
    setActiveTab(preset.followup === 'due' ? 'followups' : 'leads');
    setMobileNavOpen(false);
  }

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F5F0] text-sm text-[#68635B]">
        Loading AgencyFlow...
      </div>
    );
  }

  if (!user) {
    return <LoginView onSuccess={handleLoginSuccess} />;
  }

  const navItems = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'leads', label: 'Leads Pipeline', icon: Kanban },
    { id: 'followups', label: 'Follow-ups Due', icon: CalendarClock },
    ...(user.role === 'admin' ? [{ id: 'team', label: 'Team & Callers', icon: Users }] : [])
  ];

  function handleTabClick(id) {
    setActiveTab(id);
    setMobileNavOpen(false);
    if (id === 'followups') {
      setFilters((f) => ({ ...f, followup: 'due', status: 'All' }));
    } else if (id === 'leads') {
      setFilters((f) => ({ ...f, followup: 'All' }));
    }
  }

  const dueCount = stats ? stats.followupsDueToday + stats.overdueFollowups : 0;

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#171614] flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-20 bg-[#171614]/40 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* Light Architectural Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-60 bg-[#FBF9F5] border-r border-[#E6E2D8] flex flex-col transition-transform lg:static lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-5 h-16 border-b border-[#E6E2D8] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-[#171614] text-white flex items-center justify-center text-xs font-bold tracking-tight">
              AF
            </div>
            <span className="text-sm font-bold tracking-tight text-[#171614]">AgencyFlow</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden text-[#68635B] hover:text-[#171614]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-3 pt-4 pb-2">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => {
                setEditingLead(null);
                setLeadModalOpen(true);
                setMobileNavOpen(false);
              }}
              className="w-full py-2 px-3 bg-[#C84B31] hover:bg-[#AD3D25] text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Client Lead
            </button>
          )}
        </div>

        <nav className="flex-1 px-3 py-2 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabClick(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EFECE4] text-[#171614] font-semibold'
                    : 'text-[#68635B] hover:bg-[#F3F0E8] hover:text-[#171614]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#C84B31]' : 'text-[#989287]'
                    }`}
                  />
                  {item.label}
                </span>
                {item.id === 'followups' && dueCount > 0 && (
                  <span className="font-mono-num text-[11px] px-1.5 py-0.5 rounded bg-[#C84B31]/12 text-[#C84B31] font-semibold">
                    {dueCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E6E2D8]">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#E6E2D8] text-[#171614] flex items-center justify-center text-xs font-bold shrink-0">
                {user.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#171614] truncate">{user.name}</div>
                <div className="text-[11px] text-[#68635B] truncate">
                  {user.role === 'admin' ? 'Admin' : 'Caller / Sales'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="p-1.5 rounded-lg text-[#989287] hover:text-[#171614] hover:bg-[#EFECE4] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-10 bg-[#FBF9F5]/95 backdrop-blur-xs border-b border-[#E6E2D8] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
              className="p-1.5 -ml-1.5 rounded-lg text-[#68635B] hover:bg-[#EFECE4]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-bold text-[#171614]">AgencyFlow</span>
          </div>
          <div className="flex items-center gap-2">
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={() => {
                  setEditingLead(null);
                  setLeadModalOpen(true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#C84B31] text-white text-xs font-semibold rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                Lead
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="p-1.5 rounded-lg text-[#68635B] hover:bg-[#EFECE4]"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 sm:p-8 sm:pb-10 lg:p-10 max-w-6xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              stats={stats}
              user={user}
              onNavigateLeads={navigateToLeads}
              onOpenAddLead={() => {
                setEditingLead(null);
                setLeadModalOpen(true);
              }}
            />
          )}

          {(activeTab === 'leads' || activeTab === 'followups') && (
            <LeadsView
              leads={leads}
              users={users}
              user={user}
              filters={filters}
              onFilterChange={setFilters}
              onSelectLead={(id) => setSelectedLeadId(id)}
              onOpenAddLead={() => {
                setEditingLead(null);
                setLeadModalOpen(true);
              }}
            />
          )}

          {activeTab === 'team' && user.role === 'admin' && (
            <TeamView users={users} onRefresh={loadData} />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-20 bg-[#FBF9F5]/95 backdrop-blur-sm border-t border-[#E6E2D8] flex items-center justify-around px-1 py-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTabClick(item.id)}
              className={`relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                active ? 'text-[#C84B31] font-semibold' : 'text-[#68635B]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label.split(' ')[0]}</span>
              {item.id === 'followups' && dueCount > 0 && (
                <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-[#C84B31]" />
              )}
            </button>
          );
        })}
      </nav>

      <LeadFormModal
        isOpen={leadModalOpen}
        onClose={() => {
          setLeadModalOpen(false);
          setEditingLead(null);
        }}
        onSaved={loadData}
        users={users}
        initialLead={editingLead}
      />

      <LeadDetailDrawer
        leadId={selectedLeadId}
        user={user}
        users={users}
        onClose={() => setSelectedLeadId(null)}
        onUpdated={loadData}
        onEditLead={(lead) => {
          setSelectedLeadId(null);
          setEditingLead(lead);
          setLeadModalOpen(true);
        }}
      />
    </div>
  );
}
