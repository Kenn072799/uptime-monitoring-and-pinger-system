import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  FiServer,
  FiCheckCircle,
  FiXCircle,
  FiClock,
  FiPlusCircle,
  FiActivity,
  FiZap,
  FiBell,
} from "react-icons/fi";
import { getDashboard } from "../services/api";
import StatCard from "../components/ui/StatCard";
import ServiceCard from "../components/ServiceCard";
import {
  StatCardSkeleton,
  ServiceCardSkeleton,
} from "../components/ui/Skeleton";

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 30_000);
    return () => clearInterval(interval);
  }, []);

  async function fetchDashboard() {
    try {
      const res = await getDashboard();
      setData(res.data);
    } catch {
      setError("Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 text-sm mt-1">
          Live overview — refreshes every 30 seconds
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
        <StatCard
          label="Total Services"
          value={data.totalServices}
          icon={FiServer}
          colorClass="text-indigo-400"
        />
        <StatCard
          label="Online"
          value={data.onlineServices}
          icon={FiCheckCircle}
          colorClass="text-emerald-400"
        />
        <StatCard
          label="Offline"
          value={data.offlineServices}
          icon={FiXCircle}
          colorClass="text-red-400"
        />
        <StatCard
          label="Avg Response"
          value={`${Math.round(data.averageResponseTimeMs)}ms`}
          icon={FiClock}
          colorClass="text-yellow-400"
        />
      </div>

      {/* Service list */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-slate-300">
          Monitored Services
        </h2>
        <span className="text-xs text-slate-500">
          {data.services.length} total
        </span>
      </div>
      {data.services.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-700 bg-slate-800/50 px-6 py-14 text-center">
          <div className="flex justify-center mb-5">
            <div className="p-4 bg-indigo-600/10 border border-indigo-500/20 rounded-2xl">
              <FiServer size={32} className="text-indigo-400" />
            </div>
          </div>
          <h3 className="text-white font-semibold text-lg mb-1">
            No services monitored yet
          </h3>
          <p className="text-slate-400 text-sm max-w-sm mx-auto mb-6">
            Add your first service to start monitoring uptime, tracking response
            times, and keeping free-tier apps awake automatically.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-lg mx-auto mb-8 text-left">
            <div className="flex items-start gap-3 bg-slate-800 border border-slate-700 rounded-xl p-3">
              <FiActivity
                size={16}
                className="text-emerald-400 mt-0.5 shrink-0"
              />
              <div>
                <p className="text-white text-xs font-medium">Live Status</p>
                <p className="text-slate-500 text-xs mt-0.5">
                  UP / DOWN in real time
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-slate-800 border border-slate-700 rounded-xl p-3">
              <FiZap size={16} className="text-yellow-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-white text-xs font-medium">Auto-Wake</p>
                <p className="text-slate-500 text-xs mt-0.5">
                  Prevent free-tier sleep
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-slate-800 border border-slate-700 rounded-xl p-3">
              <FiBell size={16} className="text-indigo-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-white text-xs font-medium">Alerts</p>
                <p className="text-slate-500 text-xs mt-0.5">
                  Get notified on failure
                </p>
              </div>
            </div>
          </div>

          <Link
            to="/services/new"
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors shadow-sm"
          >
            <FiPlusCircle size={15} />
            Add your first service
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.services.map((service, i) => (
            <motion.div
              key={service.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="h-full"
            >
              <ServiceCard service={service} />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      <div className="mb-6 space-y-2">
        <div className="animate-pulse bg-slate-700/60 rounded-lg h-7 w-36" />
        <div className="animate-pulse bg-slate-700/60 rounded-lg h-4 w-56" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
        {[0, 1, 2, 3].map((i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
      <div className="animate-pulse bg-slate-700/60 rounded-lg h-4 w-40 mb-4" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <ServiceCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

function LoadingState() {
  return <DashboardSkeleton />;
}

function ErrorState({ message }) {
  return (
    <div className="flex items-center justify-center h-64 text-red-400">
      {message}
    </div>
  );
}
