import {
  CheckCircle2,
  AlertTriangle,
  OctagonAlert,
  RefreshCw,
} from 'lucide-react';
import { formatTimestamp } from '../utils/statusStyles';

export default function StatusBanner({
  services,
  incidents,
  lastUpdated,
  isRefreshing,
  onRefresh,
}) {
  const outageCount = services.filter((s) => s.status === 'Outage').length;
  const degradedCount = services.filter((s) => s.status === 'Degraded').length;
  const operationalCount = services.filter(
    (s) => s.status === 'Operational'
  ).length;
  const activeIncidents = incidents.filter((inc) => inc.status !== 'Resolved');
  const hasCritical = activeIncidents.some((inc) => inc.severity === 'Critical');

  let tone = 'operational';
  if (outageCount > 0 || hasCritical) {
    tone = 'critical';
  } else if (degradedCount > 0 || activeIncidents.length > 0) {
    tone = 'degraded';
  }

  const bannerConfig = {
    operational: {
      wrapper:
        'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm shadow-emerald-900/10',
      icon: CheckCircle2,
      headline: 'All Systems Operational',
      subtext:
        services.length > 0
          ? `All ${services.length} monitored services are operating normally.`
          : 'No services registered yet.',
      pill: 'bg-white/15 text-white ring-1 ring-white/25',
    },
    degraded: {
      wrapper:
        'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-900/10',
      icon: AlertTriangle,
      headline: 'Active Incidents Detected',
      subtext: `${activeIncidents.length} active incident${
        activeIncidents.length === 1 ? '' : 's'
      } affecting service performance.`,
      pill: 'bg-white/15 text-white ring-1 ring-white/25',
    },
    critical: {
      wrapper:
        'bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-sm shadow-rose-900/15',
      icon: OctagonAlert,
      headline: 'Active Incidents Detected',
      subtext: `${outageCount} service outage${
        outageCount === 1 ? '' : 's'
      } and ${activeIncidents.length} active incident${
        activeIncidents.length === 1 ? '' : 's'
      } requiring immediate attention.`,
      pill: 'bg-white/15 text-white ring-1 ring-white/25',
    },
  }[tone];

  const Icon = bannerConfig.icon;

  return (
    <section
      aria-label="Overall System Status"
      className={`rounded-2xl p-6 transition-colors ${bannerConfig.wrapper}`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
              {bannerConfig.headline}
            </h2>
            <p className="mt-1 text-sm text-white/90">{bannerConfig.subtext}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${bannerConfig.pill}`}
          >
            {operationalCount} Operational
          </span>
          {degradedCount > 0 && (
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${bannerConfig.pill}`}
            >
              {degradedCount} Degraded
            </span>
          )}
          {outageCount > 0 && (
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${bannerConfig.pill}`}
            >
              {outageCount} Outage
            </span>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            title={
              lastUpdated
                ? `Last updated ${formatTimestamp(lastUpdated)}`
                : 'Refresh status'
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium text-white ring-1 ring-white/25 transition hover:bg-white/25 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            {lastUpdated ? `Synced ${formatTimestamp(lastUpdated)}` : 'Refresh'}
          </button>
        </div>
      </div>
    </section>
  );
}
