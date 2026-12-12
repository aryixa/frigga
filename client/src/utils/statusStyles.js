export const SERVICE_STATUS_META = {
  Operational: {
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
    dot: 'bg-emerald-500',
    pulse: false,
    borderAccent: 'border-l-emerald-500',
  },
  Degraded: {
    badge: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/25',
    dot: 'bg-amber-500',
    pulse: true,
    borderAccent: 'border-l-amber-500',
  },
  Outage: {
    badge: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/25',
    dot: 'bg-rose-500',
    pulse: true,
    borderAccent: 'border-l-rose-500',
  },
};

export const ENVIRONMENT_META = {
  Production: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/20',
  Staging: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20',
  Development: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20',
};

export const INCIDENT_SEVERITY_META = {
  Critical: 'bg-rose-100 text-rose-800 ring-1 ring-inset ring-rose-600/25',
  High: 'bg-orange-100 text-orange-800 ring-1 ring-inset ring-orange-600/25',
  Medium: 'bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-600/25',
  Low: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20',
};

export const INCIDENT_STATUS_META = {
  Investigating: {
    badge: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
    dot: 'bg-rose-500',
  },
  Identified: {
    badge: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/25',
    dot: 'bg-amber-500',
  },
  Monitoring: {
    badge: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20',
    dot: 'bg-sky-500',
  },
  Resolved: {
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
    dot: 'bg-emerald-500',
  },
};

export function formatTimestamp(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRelativeTime(value) {
  if (!value) return '';
  const date = new Date(value);
  const diffMs = Date.now() - date.getTime();
  if (Number.isNaN(diffMs)) return '';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
