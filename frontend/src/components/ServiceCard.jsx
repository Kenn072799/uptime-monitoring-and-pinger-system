import { Link } from "react-router-dom";
import StatusBadge from "./ui/StatusBadge";
import {
  FiExternalLink,
  FiClock,
  FiActivity,
  FiRefreshCw,
  FiTrash2,
} from "react-icons/fi";

function uptimeColor(pct) {
  if (pct >= 99) return "text-emerald-400";
  if (pct >= 95) return "text-yellow-400";
  return "text-red-400";
}

export default function ServiceCard({ service, onDelete }) {
  const lastChecked = service.lastCheckedAt
    ? new Date(service.lastCheckedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Never";

  return (
    <Link to={`/services/${service.id}`} className="block h-full">
      <div className="h-full bg-slate-800 border border-slate-700 hover:border-indigo-500/60 rounded-2xl p-5 transition-all duration-200 hover:shadow-lg hover:shadow-indigo-900/20 group flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-white font-semibold text-base truncate group-hover:text-indigo-300 transition-colors">
              {service.name}
            </h3>
            <a
              href={service.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-slate-400 text-xs hover:text-indigo-400 transition-colors mt-0.5 max-w-full"
            >
              <span className="truncate">{service.url}</span>
              <FiExternalLink size={10} className="shrink-0" />
            </a>
          </div>
          <StatusBadge status={service.status} />
        </div>

        {/* Metrics row */}
        <div className="grid grid-cols-3 gap-2">
          <Metric
            icon={<FiActivity size={12} />}
            label="Uptime"
            value={`${service.uptimePercentage}%`}
            valueClass={uptimeColor(service.uptimePercentage)}
          />
          <Metric
            icon={<FiClock size={12} />}
            label="Response"
            value={
              service.averageResponseTimeMs
                ? `${Math.round(service.averageResponseTimeMs)}ms`
                : "—"
            }
            valueClass="text-sky-400"
          />
          <Metric
            icon={<FiRefreshCw size={12} />}
            label="Interval"
            value={`${service.pingIntervalMinutes}m`}
            valueClass="text-slate-300"
          />
        </div>

        {/* Footer */}
        <div className="mt-auto flex items-center justify-between">
          <span className="text-xs text-slate-500 uppercase tracking-wider font-medium">
            {service.environment}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">
              Checked {lastChecked}
            </span>
            {onDelete && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onDelete(service);
                }}
                className="p-1 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                aria-label="Delete service"
              >
                <FiTrash2 size={13} />
              </button>
            )}
          </div>
        </div>

        {service.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {service.tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 rounded-full text-xs"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}

function Metric({ icon, label, value, valueClass = "text-white" }) {
  return (
    <div className="bg-slate-700/40 border border-slate-700/60 rounded-xl py-2.5 px-2 text-center">
      <p className={`text-sm font-bold tabular-nums ${valueClass}`}>{value}</p>
      <p className="text-slate-500 text-xs mt-0.5 flex items-center justify-center gap-1">
        {icon}
        {label}
      </p>
    </div>
  );
}
