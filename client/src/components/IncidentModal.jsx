import { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function IncidentModal({
  isOpen,
  services,
  preselectedService = null,
  onClose,
  onSubmit,
}) {
  const [serviceId, setServiceId] = useState('');
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState('High');
  const [status, setStatus] = useState('Investigating');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setServiceId(preselectedService?._id || services[0]?._id || '');
    setError('');
  }, [isOpen, preselectedService, services]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!serviceId) {
      setError('Please select an affected service.');
      return;
    }
    if (!title.trim()) {
      setError('Incident title is required.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onSubmit({
        serviceId,
        title: title.trim(),
        severity,
        status,
        note: note.trim() || `${title.trim()} investigation opened.`,
      });
      setTitle('');
      setSeverity('High');
      setStatus('Investigating');
      setNote('');
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to report incident.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-incident-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-rose-600" />
            <h3
              id="report-incident-title"
              className="text-lg font-semibold text-slate-900"
            >
              Report Incident
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="incident-service"
              className="block text-sm font-medium text-slate-700"
            >
              Affected Service
            </label>
            {preselectedService ? (
              <select
                id="incident-service"
                value={preselectedService._id}
                disabled
                aria-readonly="true"
                className="mt-1.5 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-700"
              >
                <option value={preselectedService._id}>
                  {preselectedService.name} ({preselectedService.environment})
                </option>
              </select>
            ) : (
              <select
                id="incident-service"
                required
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {services.map((svc) => (
                  <option key={svc._id} value={svc._id}>
                    {svc.name} ({svc.environment})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label
              htmlFor="incident-title"
              className="block text-sm font-medium text-slate-700"
            >
              Incident Title
            </label>
            <input
              id="incident-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Elevated 504 errors on checkout endpoints"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="incident-severity"
                className="block text-sm font-medium text-slate-700"
              >
                Severity
              </label>
              <select
                id="incident-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="incident-status"
                className="block text-sm font-medium text-slate-700"
              >
                Initial Status
              </label>
              <select
                id="incident-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="Investigating">Investigating</option>
                <option value="Identified">Identified</option>
                <option value="Monitoring">Monitoring</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="incident-note"
              className="block text-sm font-medium text-slate-700"
            >
              Initial Timeline Note
            </label>
            <textarea
              id="incident-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Summarize symptoms, customer impact, and initial investigation steps..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-rose-700 disabled:opacity-60"
            >
              {submitting ? 'Reporting...' : 'Report Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
