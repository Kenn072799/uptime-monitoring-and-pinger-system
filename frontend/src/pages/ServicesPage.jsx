import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FiPlus,
  FiSearch,
  FiCheckCircle,
  FiXCircle,
  FiClock,
  FiServer,
} from "react-icons/fi";
import { getServices, deleteService } from "../services/api";
import { useAuth } from "../context/AuthContext";
import ServiceCard from "../components/ServiceCard";
import {
  SummaryBarSkeleton,
  ServiceCardSkeleton,
} from "../components/ui/Skeleton";

export default function ServicesPage() {
  const { user } = useAuth();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    getServices()
      .then((res) => setServices(res.data))
      .catch(() => setError("Failed to load services."))
      .finally(() => setLoading(false));
  }, []);

  async function handleDelete(service) {
    if (!confirm(`Delete "${service.name}"? All logs will be removed.`)) return;
    await deleteService(service.id);
    setServices((prev) => prev.filter((s) => s.id !== service.id));
  }

  function canDelete(service) {
    return user?.role === "Admin" || service.ownerEmail === user?.email;
  }

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return q
      ? services.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.url.toLowerCase().includes(q) ||
            s.environment.toLowerCase().includes(q),
        )
      : services;
  }, [services, query]);

  const up = services.filter((s) => s.status === "UP").length;
  const down = services.filter((s) => s.status === "DOWN").length;
  const avgMs =
    services.length > 0
      ? Math.round(
          services.reduce((acc, s) => acc + (s.averageResponseTimeMs ?? 0), 0) /
            services.length,
        )
      : 0;

  if (loading)
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="space-y-2">
            <div className="animate-pulse bg-slate-700/60 rounded-lg h-7 w-28" />
            <div className="animate-pulse bg-slate-700/60 rounded-lg h-4 w-36" />
          </div>
          <div className="animate-pulse bg-slate-700/60 rounded-xl h-10 w-28" />
        </div>
        <SummaryBarSkeleton />
        <div className="animate-pulse bg-slate-700/60 rounded-xl h-10 w-full mb-5" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <ServiceCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  if (error) return <p className="p-6 text-red-400">{error}</p>;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Services</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            {services.length} service{services.length !== 1 ? "s" : ""}{" "}
            monitored
          </p>
        </div>
        <Link
          to="/services/new"
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-sm"
        >
          <FiPlus size={15} />
          <span className="hidden sm:inline">Add Service</span>
          <span className="sm:hidden">Add</span>
        </Link>
      </div>

      {services.length === 0 ? (
        /* ── Empty state ─────────────────────────────────────────── */
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-800/50 px-6 py-16 text-center">
          <div className="flex justify-center mb-5">
            <div className="p-4 bg-indigo-600/10 border border-indigo-500/20 rounded-2xl">
              <FiServer size={32} className="text-indigo-400" />
            </div>
          </div>
          <h3 className="text-white font-semibold text-lg mb-1">
            No services yet
          </h3>
          <p className="text-slate-400 text-sm max-w-xs mx-auto mb-6">
            Add your first service and the scheduler will start pinging it
            automatically.
          </p>
          <Link
            to="/services/new"
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
          >
            <FiPlus size={14} /> Add your first service
          </Link>
        </div>
      ) : (
        <>
          {/* ── Summary bar ───────────────────────────────────────── */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
            {[
              {
                icon: FiServer,
                color: "text-indigo-400",
                bg: "bg-indigo-500/10",
                label: "Total",
                value: services.length,
              },
              {
                icon: FiCheckCircle,
                color: "text-emerald-400",
                bg: "bg-emerald-500/10",
                label: "Online",
                value: up,
              },
              {
                icon: FiXCircle,
                color: "text-red-400",
                bg: "bg-red-500/10",
                label: "Offline",
                value: down,
              },
              {
                icon: FiClock,
                color: "text-yellow-400",
                bg: "bg-yellow-500/10",
                label: "Avg Response",
                value: `${avgMs}ms`,
              },
            ].map(({ icon: Icon, color, bg, label, value }) => (
              <div
                key={label}
                className="bg-slate-800 border border-slate-700 rounded-2xl px-4 py-3 flex items-center gap-3"
              >
                <div className={`p-2 rounded-xl ${bg} shrink-0`}>
                  <Icon size={14} className={color} />
                </div>
                <div className="min-w-0">
                  <p className="text-slate-500 text-xs uppercase tracking-wide">
                    {label}
                  </p>
                  <p className={`text-base font-bold ${color}`}>{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* ── Search ────────────────────────────────────────────── */}
          <div className="relative mb-5">
            <FiSearch
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
            />
            <input
              type="text"
              placeholder="Search by name, URL or environment…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          {/* ── Grid ──────────────────────────────────────────────── */}
          {filtered.length === 0 ? (
            <p className="text-center text-slate-500 py-16 text-sm">
              No services match &ldquo;{query}&rdquo;
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((service, i) => (
                <motion.div
                  key={service.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="h-full"
                >
                  <ServiceCard
                    service={service}
                    onDelete={canDelete(service) ? handleDelete : undefined}
                  />
                </motion.div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
