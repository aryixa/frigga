import { useCallback, useEffect, useMemo, useState } from 'react';
import { ShieldCheck, AlertCircle, X } from 'lucide-react';
import useDebounce from './hooks/useDebounce';
import {
  addTimelineNote,
  createIncident,
  createService,
  deleteIncident,
  deleteService,
  fetchIncidents,
  fetchServices,
} from './services/api';
import StatusBanner from './components/StatusBanner';
import FilterBar from './components/FilterBar';
import ServiceGrid from './components/ServiceGrid';
import IncidentFeed from './components/IncidentFeed';
import AddServiceModal from './components/AddServiceModal';
import IncidentModal from './components/IncidentModal';

export default function App() {
  const [services, setServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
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
  const [defaultIncidentServiceId, setDefaultIncidentServiceId] = useState('');

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const [servicesData, incidentsData] = await Promise.all([
        fetchServices(),
        fetchIncidents(),
      ]);
      setServices(servicesData);
      setIncidents(incidentsData);
      setLastUpdated(new Date().toISOString());
      setBannerError('');
    } catch (err) {
      setBannerError(
        err.message || 'Unable to connect to the Frigga status API.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  function handleOpenReportForService(serviceId) {
    setDefaultIncidentServiceId(serviceId || services[0]?._id || '');
    setIsReportIncidentOpen(true);
  }

  function handleToggleServiceIncidentFilter(serviceId) {
    setSelectedServiceFilter((prev) => (prev === serviceId ? null : serviceId));
  }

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

          <span className="hidden rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 sm:inline-flex">
            Live Status Dashboard
          </span>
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

        <StatusBanner
          services={services}
          incidents={incidents}
          lastUpdated={lastUpdated}
          isRefreshing={refreshing}
          onRefresh={() => loadData({ silent: true })}
        />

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
          onReportIncident={handleOpenReportForService}
          onDeleteService={handleDeleteService}
          loading={loading}
        />

        <IncidentFeed
          incidents={incidents}
          services={services}
          selectedServiceFilter={selectedServiceFilter}
          onClearServiceFilter={() => setSelectedServiceFilter(null)}
          onOpenReportIncident={() => handleOpenReportForService('')}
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
        defaultServiceId={defaultIncidentServiceId}
        onClose={() => setIsReportIncidentOpen(false)}
        onSubmit={handleCreateIncident}
      />
    </div>
  );
}
