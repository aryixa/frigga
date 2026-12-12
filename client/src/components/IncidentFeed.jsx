import { useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Lock,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  INCIDENT_SEVERITY_META,
  INCIDENT_STATUS_META,
  formatRelativeTime,
  formatTimestamp,
} from '../utils/statusStyles';

function IncidentItem({ incident, onAddTimelineNote, onDeleteIncident }) {
  const isResolved = incident.status === 'Resolved';
  const [expanded, setExpanded] = useState(!isResolved);
  const [nextStatus, setNextStatus] = useState(incident.status);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const statusMeta =
    INCIDENT_STATUS_META[incident.status] || INCIDENT_STATUS_META.Investigating;
  const severityBadge =
    INCIDENT_SEVERITY_META[incident.severity] || INCIDENT_SEVERITY_META.Low;
  const serviceName =
    typeof incident.serviceId === 'object' && incident.serviceId
      ? incident.serviceId.name
      : 'Unknown Service';
  const serviceEnv =
    typeof incident.serviceId === 'object' && incident.serviceId
      ? incident.serviceId.environment
      : '';
  const notes = Array.isArray(incident.timelineNotes)
    ? incident.timelineNotes
    : [];

  async function handlePostUpdate(e) {
    e.preventDefault();
    if (!message.trim()) {
      setError('Please enter a status update note.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onAddTimelineNote(incident._id, {
        status: nextStatus,
        message: message.trim(),
      });
      setMessage('');
    } catch (err) {
      setError(err.message || 'Failed to post update.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-slate-300">
      <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${severityBadge}`}
            >
              {incident.severity}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badge}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
              {incident.status}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              {serviceName}
              {serviceEnv ? ` · ${serviceEnv}` : ''}
            </span>
          </div>

          <h3 className="mt-2.5 text-base font-semibold text-slate-900">
            {incident.title}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Opened {formatTimestamp(incident.createdAt)} (
            {formatRelativeTime(incident.createdAt)}) · {notes.length} update
            {notes.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-start">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {expanded ? (
              <>
                Hide Timeline
                <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Timeline ({notes.length})
                <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onDeleteIncident(incident)}
            title="Delete incident"
            aria-label={`Delete incident ${incident.title}`}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4">
          {notes.length === 0 ? (
            <p className="text-xs text-slate-500">No timeline notes yet.</p>
          ) : (
            <ol className="relative ml-2 space-y-4 border-l-2 border-slate-200 pl-5">
              {notes.map((entry, idx) => {
                const entryMeta =
                  INCIDENT_STATUS_META[entry.status] ||
                  INCIDENT_STATUS_META.Investigating;
                return (
                  <li key={`${entry.createdAt || idx}-${idx}`} className="relative">
                    <span
                      className={`absolute -left-[25px] top-1.5 h-3 w-3 rounded-full border-2 border-white shadow-sm ${entryMeta.dot}`}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-800">
                        {entry.status}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatTimestamp(entry.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">
                      {entry.message}
                    </p>
                  </li>
                );
              })}
            </ol>
          )}

          {isResolved ? (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              Incident resolved — timeline is locked from further updates.
            </div>
          ) : (
            <form
              onSubmit={handlePostUpdate}
              className="mt-5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Post Status Update
                </span>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  aria-label="Update incident status"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="Investigating">Investigating</option>
                  <option value="Identified">Identified</option>
                  <option value="Monitoring">Monitoring</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>

              {error && (
                <p className="mb-2 text-xs font-medium text-rose-600">{error}</p>
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe mitigation steps, root cause, or recovery progress..."
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60 sm:self-end"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting ? 'Posting...' : 'Post Update'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </article>
  );
}

export default function IncidentFeed({
  incidents,
  services,
  selectedServiceFilter,
  onClearServiceFilter,
  onOpenReportIncident,
  onAddTimelineNote,
  onDeleteIncident,
  loading,
}) {
  const [tab, setTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('All');

  const selectedService = services.find(
    (s) => s._id === selectedServiceFilter
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleIncidents = incidents.filter((inc) => {
    if (tab === 'active' && inc.status === 'Resolved') return false;
    if (tab === 'resolved' && inc.status !== 'Resolved') return false;
    if (severityFilter !== 'All' && inc.severity !== severityFilter) {
      return false;
    }
    if (selectedServiceFilter) {
      const incSvcId =
        typeof inc.serviceId === 'object' && inc.serviceId
          ? inc.serviceId._id
          : inc.serviceId;
      if (incSvcId !== selectedServiceFilter) return false;
    }
    if (normalizedQuery) {
      const svcName =
        typeof inc.serviceId === 'object' && inc.serviceId
          ? inc.serviceId.name || ''
          : '';
      const svcEnv =
        typeof inc.serviceId === 'object' && inc.serviceId
          ? inc.serviceId.environment || ''
          : '';
      const notesText = Array.isArray(inc.timelineNotes)
        ? inc.timelineNotes.map((n) => n.message || '').join(' ')
        : '';

      const haystack = [
        inc.title,
        inc.severity,
        inc.status,
        svcName,
        svcEnv,
        notesText,
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(normalizedQuery)) return false;
    }
    return true;
  });

  const activeCount = incidents.filter((i) => i.status !== 'Resolved').length;
  const resolvedCount = incidents.filter((i) => i.status === 'Resolved').length;
  const hasIncidentFilters =
    normalizedQuery !== '' || severityFilter !== 'All' || Boolean(selectedServiceFilter);

  return (
    <section aria-label="Incident Feed">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <Activity className="h-5 w-5 text-slate-500" />
          <h2 className="text-lg font-semibold text-slate-900">
            Incident Feed
          </h2>

          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setTab('all')}
              className={`rounded-md px-2.5 py-1 transition ${
                tab === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({incidents.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('active')}
              className={`rounded-md px-2.5 py-1 transition ${
                tab === 'active'
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setTab('resolved')}
              className={`rounded-md px-2.5 py-1 transition ${
                tab === 'resolved'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Resolved ({resolvedCount})
            </button>
          </div>

          {selectedService && (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
              Service: {selectedService.name}
              <button
                type="button"
                onClick={onClearServiceFilter}
                aria-label="Clear service incident filter"
                className="rounded-full p-0.5 hover:bg-indigo-100"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenReportIncident}
          disabled={services.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Report Incident
        </button>
      </div>

      <div className="mb-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search incidents by title, service, severity, or timeline notes..."
            aria-label="Search incidents"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear incident search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-500">
            Severity
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              aria-label="Filter incidents by severity"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="All">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </label>

          {hasIncidentFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSeverityFilter('All');
                if (selectedServiceFilter) onClearServiceFilter();
              }}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              Reset ({visibleIncidents.length}/{incidents.length})
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : visibleIncidents.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Activity className="h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-700">
            No incidents match the current view
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Everything looks quiet here, or adjust the active filter tabs above.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleIncidents.map((incident) => (
            <IncidentItem
              key={incident._id}
              incident={incident}
              onAddTimelineNote={onAddTimelineNote}
              onDeleteIncident={onDeleteIncident}
            />
          ))}
        </div>
      )}
    </section>
  );
}
