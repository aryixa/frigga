import { AlertCircle, Trash2 } from 'lucide-react';
import {
  ENVIRONMENT_META,
  SERVICE_STATUS_META,
  formatRelativeTime,
} from '../utils/statusStyles';

export default function ServiceCard({
  service,
  activeIncidentCount,
  onReportIncident,
  onFilterIncidents,
  onDeleteService,
  canDeleteService = true,
  isSelectedForIncidents,
}) {
  const statusMeta =
    SERVICE_STATUS_META[service.status] || SERVICE_STATUS_META.Operational;
  const envBadge =
    ENVIRONMENT_META[service.environment] || ENVIRONMENT_META.Production;

  return (
    <article
      className={`group flex flex-col justify-between rounded-xl border border-slate-200 border-l-4 ${statusMeta.borderAccent} bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-slate-900">
              {service.name}
            </h3>
            <span
              className={`mt-1.5 inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${envBadge}`}
            >
              {service.environment}
            </span>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${statusMeta.badge}`}
          >
            <span className="relative flex h-2 w-2">
              {statusMeta.pulse && (
                <span
                  className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${statusMeta.dot}`}
                />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${statusMeta.dot}`}
              />
            </span>
            {service.status}
          </span>
        </div>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {service.description || 'No service description provided.'}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <div className="flex items-center gap-2">
          {activeIncidentCount > 0 ? (
            <button
              type="button"
              onClick={() => onFilterIncidents(service._id)}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                isSelectedForIncidents
                  ? 'bg-rose-600 text-white'
                  : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
              }`}
            >
              <AlertCircle className="h-3.5 w-3.5" />
              {activeIncidentCount} Active
            </button>
          ) : (
            <span className="text-xs text-slate-400">
              Updated {formatRelativeTime(service.updatedAt)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onReportIncident(service)}
            title="Report incident for this service"
            className="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            Report
          </button>
          {canDeleteService && (
            <button
              type="button"
              onClick={() => onDeleteService(service)}
              title="Delete service"
              aria-label={`Delete ${service.name}`}
              className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
