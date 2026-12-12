import { useCallback, useEffect, useMemo, useState } from 'react';
import { ShieldCheck, AlertCircle, LogOut, X } from 'lucide-react';
import useDebounce from './hooks/useDebounce';
import {
  addTimelineNote,
  clearStoredUser,
  createIncident,
  createService,
  deleteIncident,
  deleteService,
  fetchIncidents,
  fetchServices,
  getStoredUser,
  setStoredUser,
  simulateOutage,
} from './services/api';
import FilterBar from './components/FilterBar';
import ServiceGrid from './components/ServiceGrid';
import IncidentFeed from './components/IncidentFeed';
import AddServiceModal from './components/AddServiceModal';
import IncidentModal from './components/IncidentModal';
import LoginPage from './components/LoginPage';

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());
  const [services, setServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [simulatingOutage, setSimulatingOutage] = useState(false);
  const [bannerError, setBannerError] = useState('');

  // Service filter states
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery);
  const [selectedEnvironment, setSelectedEnvironment] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedServiceFilter, setSelectedServiceFilter] = useState(null);

  // Modal states
  const [isAddServiceOpen, setIsAddServiceOpen] = useState(false);
  const [isReportIncidentOpen, setIsReportIncidentOpen] = useState(false);
  const [preselectedService, setPreselectedService] = useState(null);

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
    }

    try {
      const [servicesData, incidentsData] = await Promise.all([
        fetchServices(),
        fetchIncidents(),
      ]);
      setServices(servicesData);
      setIncidents(incidentsData);
      setBannerError('');
    } catch (err) {
      setBannerError(
        err.message || 'Unable to connect to the Frigga status API.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, loadData]);

  function handleLogin(loggedInUser) {
    setStoredUser(loggedInUser);
    setUser(loggedInUser);
  }

  function handleLogout() {
    clearStoredUser();
    setUser(null);
    setServices([]);
    setIncidents([]);
    setBannerError('');
    setSelectedServiceFilter(null);
    setIsAddServiceOpen(false);
    setIsReportIncidentOpen(false);
    setPreselectedService(null);
  }

  const filteredServices = useMemo(() => {
    const query = debouncedSearchQuery.trim().toLowerCase();
    return services.filter((service) => {
      if (
        selectedEnvironment !== 'All' &&
        service.environment !== selectedEnvironment
      ) {
        return false;
      }
      if (selectedStatus !== 'All' && service.status !== selectedStatus) {
        return false;
      }
      if (query) {
        const matchesName = service.name.toLowerCase().includes(query);
        const matchesDesc = (service.description || '')
          .toLowerCase()
          .includes(query);
        if (!matchesName && !matchesDesc) return false;
      }
      return true;
    });
  }, [services, debouncedSearchQuery, selectedEnvironment, selectedStatus]);

  async function handleCreateService(payload) {
    await createService(payload);
    await loadData({ silent: true });
  }

  async function handleDeleteService(service) {
    try {
      await deleteService(service._id);
      if (selectedServiceFilter === service._id) {
        setSelectedServiceFilter(null);
      }
      await loadData({ silent: true });
    } catch (err) {
      setBannerError(err.message || `Could not delete ${service.name}.`);
    }
  }

  async function handleCreateIncident(payload) {
    await createIncident(payload);
    await loadData({ silent: true });
  }

  async function handleAddTimelineNote(incidentId, payload) {
    await addTimelineNote(incidentId, payload);
    await loadData({ silent: true });
  }

  async function handleDeleteIncident(incident) {
    try {
      await deleteIncident(incident._id);
      await loadData({ silent: true });
    } catch (err) {
      setBannerError(err.message || 'Could not delete incident.');
    }
  }

  async function handleSimulateOutage() {
    setSimulatingOutage(true);
    try {
      await simulateOutage();
      await loadData({ silent: true });
    } catch (err) {
      setBannerError(err.message || 'Could not simulate outage.');
    } finally {
      setSimulatingOutage(false);
    }
  }

  function handleOpenReportForService(service = null) {
    setPreselectedService(service || null);
    setIsReportIncidentOpen(true);
  }

  function handleToggleServiceIncidentFilter(serviceId) {
    setSelectedServiceFilter((prev) => (prev === serviceId ? null : serviceId));
  }

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const isAdmin = user.role === 'admin';
  const roleLabel = isAdmin ? 'Admin' : 'Engineer';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                Frigga Status
              </h1>
              <p className="text-xs text-slate-500">
                Cloud Service Health &amp; Incident Tracker
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user.name && (
              <span className="hidden text-xs font-medium text-slate-500 sm:inline">
                {user.name}
              </span>
            )}
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                isAdmin
                  ? 'bg-indigo-50 text-indigo-700 ring-indigo-600/20'
                  : 'bg-slate-100 text-slate-700 ring-slate-500/20'
              }`}
            >
              {roleLabel}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {bannerError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{bannerError}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerError('')}
              aria-label="Dismiss error"
              className="rounded p-1 text-rose-500 hover:bg-rose-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <FilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedEnvironment={selectedEnvironment}
          onEnvironmentChange={setSelectedEnvironment}
          selectedStatus={selectedStatus}
          onStatusChange={setSelectedStatus}
          totalCount={services.length}
          filteredCount={filteredServices.length}
        />

        <ServiceGrid
          services={filteredServices}
          incidents={incidents}
          selectedServiceFilter={selectedServiceFilter}
          onFilterIncidents={handleToggleServiceIncidentFilter}
          onOpenAddService={() => setIsAddServiceOpen(true)}
          onSimulateOutage={handleSimulateOutage}
          simulatingOutage={simulatingOutage}
          onReportIncident={handleOpenReportForService}
          onDeleteService={handleDeleteService}
          canManageServices={isAdmin}
          loading={loading}
        />

        <IncidentFeed
          incidents={incidents}
          services={services}
          selectedServiceFilter={selectedServiceFilter}
          onClearServiceFilter={() => setSelectedServiceFilter(null)}
          onOpenReportIncident={() => handleOpenReportForService(null)}
          onAddTimelineNote={handleAddTimelineNote}
          onDeleteIncident={handleDeleteIncident}
          loading={loading}
        />
      </main>

      <AddServiceModal
        isOpen={isAddServiceOpen}
        onClose={() => setIsAddServiceOpen(false)}
        onSubmit={handleCreateService}
      />

      <IncidentModal
        isOpen={isReportIncidentOpen}
        services={services}
        preselectedService={preselectedService}
        onClose={() => {
          setIsReportIncidentOpen(false);
          setPreselectedService(null);
        }}
        onSubmit={handleCreateIncident}
      />
    </div>
  );
}
