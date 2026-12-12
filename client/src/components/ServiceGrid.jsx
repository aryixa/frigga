import { Plus, Server, Zap } from 'lucide-react';
import ServiceCard from './ServiceCard';

export default function ServiceGrid({
  services,
  incidents,
  selectedServiceFilter,
  onFilterIncidents,
  onOpenAddService,
  onSimulateOutage,
  simulatingOutage = false,
  onReportIncident,
  onDeleteService,
  canManageServices = true,
  loading,
}) {
  const activeCountByService = incidents.reduce((acc, inc) => {
    if (inc.status === 'Resolved') return acc;
    const svcId =
      typeof inc.serviceId === 'object' && inc.serviceId
        ? inc.serviceId._id
        : inc.serviceId;
    if (svcId) {
      acc[svcId] = (acc[svcId] || 0) + 1;
    }
    return acc;
  }, {});

  return (
    <section aria-label="Services">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Server className="h-5 w-5 text-slate-500" />
          <h2 className="text-lg font-semibold text-slate-900">
            Cloud Services
          </h2>
          <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            {services.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onSimulateOutage}
            disabled={simulatingOutage || loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-sm font-medium text-amber-800 shadow-sm transition hover:bg-amber-100 disabled:opacity-60"
          >
            <Zap className="h-4 w-4 text-amber-600" />
            {simulatingOutage ? 'Simulating...' : 'Simulate Outage'}
          </button>

          {canManageServices && (
            <button
              type="button"
              onClick={onOpenAddService}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Add Service
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Server className="h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-700">
            No matching services found
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Adjust your filters or add a new service to start monitoring.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <ServiceCard
              key={service._id}
              service={service}
              activeIncidentCount={activeCountByService[service._id] || 0}
              isSelectedForIncidents={selectedServiceFilter === service._id}
              onFilterIncidents={onFilterIncidents}
              onReportIncident={onReportIncident}
              onDeleteService={onDeleteService}
              canDeleteService={canManageServices}
            />
          ))}
        </div>
      )}
    </section>
  );
}
