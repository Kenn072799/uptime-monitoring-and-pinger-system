import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { getService, getServiceLogs, deleteService } from "../services/api";
import StatusBadge from "../components/ui/StatusBadge";
import { FiTrash2, FiArrowLeft } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";

export default function ServiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [service, setService] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getService(id), getServiceLogs(id, 50)])
      .then(([svcRes, logsRes]) => {
        setService(svcRes.data);
        setLogs([...logsRes.data].reverse()); // oldest first for chart
      })
      .finally(() => setLoading(false));
  }, [id]);

  async function handleDelete() {
    if (!confirm("Delete this service? All logs will be removed.")) return;
    await deleteService(id);
    navigate("/services");
  }

  if (loading) return <ServiceDetailSkeleton />;
  if (!service) return <p className="p-6 text-red-400">Service not found.</p>;

  const chartData = logs.map((l) => ({
    time: new Date(l.checkedAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    responseTime: l.isSuccess ? l.responseTimeMs : null,
  }));

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <button
          onClick={() => navigate(-1)}
          className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
          aria-label="Go back"
        >
          <FiArrowLeft size={18} />
        </button>
        <h1 className="text-xl sm:text-2xl font-bold text-white flex-1 min-w-0 truncate">
          {service.name}
        </h1>
        <StatusBadge status={service.status} />
        {(user?.role === "Admin" || service.ownerEmail === user?.email) && (
          <button
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-400/10 text-sm transition-colors"
          >
            <FiTrash2 size={14} />
            Delete
          </button>
        )}
      </div>

      {/* Info grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <InfoBox
          label="URL"
          value={
            <a
              href={service.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-400 hover:underline truncate block text-xs sm:text-sm"
            >
              {service.url}
            </a>
          }
        />
        <InfoBox
          label="Uptime"
          value={`${service.uptimePercentage}%`}
          highlight={
            service.uptimePercentage >= 99
              ? "emerald"
              : service.uptimePercentage >= 95
                ? "yellow"
                : "red"
          }
        />
        <InfoBox
          label="Avg Response"
          value={
            service.averageResponseTimeMs
              ? `${Math.round(service.averageResponseTimeMs)}ms`
              : "—"
          }
        />
        <InfoBox
          label="Environment"
          value={<span className="capitalize">{service.environment}</span>}
        />
      </div>

      {/* Response time chart */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4 sm:p-5 mb-6">
        <h2 className="text-slate-300 font-semibold mb-4">
          Response Time — last 50 pings
        </h2>
        {chartData.length === 0 ? (
          <p className="text-slate-500 text-sm py-8 text-center">
            No data yet — waiting for first ping.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <LineChart
              data={chartData}
              margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="time"
                tick={{ fill: "#64748b", fontSize: 10 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fill: "#64748b", fontSize: 10 }}
                unit="ms"
                tickLine={false}
                axisLine={false}
                width={45}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  border: "1px solid #334155",
                  borderRadius: 10,
                }}
                labelStyle={{ color: "#94a3b8", fontSize: 11 }}
                itemStyle={{ color: "#818cf8", fontSize: 12 }}
              />
              <Line
                type="monotone"
                dataKey="responseTime"
                stroke="#818cf8"
                strokeWidth={2}
                dot={false}
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Log table */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-700 flex items-center justify-between">
          <h2 className="text-slate-300 font-semibold">Recent Ping Logs</h2>
          <span className="text-xs text-slate-500">{logs.length} entries</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-slate-500 text-xs uppercase border-b border-slate-700 bg-slate-800/60">
                <th className="text-left px-4 sm:px-5 py-3">Time</th>
                <th className="text-left px-4 sm:px-5 py-3">Status</th>
                <th className="text-left px-4 sm:px-5 py-3">Code</th>
                <th className="text-left px-4 sm:px-5 py-3">Response</th>
                <th className="text-left px-4 sm:px-5 py-3 hidden sm:table-cell">
                  Error
                </th>
              </tr>
            </thead>
            <tbody>
              {[...logs].reverse().map((log) => (
                <tr
                  key={log.id}
                  className="border-b border-slate-700/40 hover:bg-slate-700/20 transition-colors"
                >
                  <td className="px-4 sm:px-5 py-3 text-slate-400 text-xs whitespace-nowrap">
                    {new Date(log.checkedAt).toLocaleString()}
                  </td>
                  <td className="px-4 sm:px-5 py-3">
                    <span
                      className={`text-xs font-semibold ${log.isSuccess ? "text-emerald-400" : "text-red-400"}`}
                    >
                      {log.isSuccess ? "UP" : "DOWN"}
                    </span>
                  </td>
                  <td className="px-4 sm:px-5 py-3 text-slate-300 text-xs">
                    {log.statusCode ?? "—"}
                  </td>
                  <td className="px-4 sm:px-5 py-3 text-slate-300 text-xs tabular-nums">
                    {Math.round(log.responseTimeMs)}ms
                  </td>
                  <td className="px-4 sm:px-5 py-3 text-red-400 text-xs hidden sm:table-cell max-w-xs truncate">
                    {log.errorMessage ?? ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {logs.length === 0 && (
            <p className="text-center text-slate-500 py-12 text-sm">
              No logs yet — the first ping will appear here shortly.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoBox({ label, value, highlight }) {
  const colors = {
    emerald: "text-emerald-400",
    yellow: "text-yellow-400",
    red: "text-red-400",
  };
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4">
      <p className="text-slate-500 text-xs font-medium uppercase tracking-wide mb-1">
        {label}
      </p>
      <div
        className={`font-semibold text-sm ${highlight ? colors[highlight] : "text-white"}`}
      >
        {value}
      </div>
    </div>
  );
}

function ServiceDetailSkeleton() {
  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      {/* Back + header */}
      <div className="animate-pulse bg-slate-700/60 rounded h-4 w-12 mb-5" />
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div className="space-y-2">
          <div className="animate-pulse bg-slate-700/60 rounded-lg h-7 w-48" />
          <div className="animate-pulse bg-slate-700/60 rounded h-4 w-64" />
        </div>
        <div className="animate-pulse bg-slate-700/60 rounded-full h-7 w-16" />
      </div>

      {/* Info grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-slate-800 border border-slate-700 rounded-2xl p-4 space-y-2"
          >
            <div className="animate-pulse bg-slate-700/60 rounded h-2.5 w-16" />
            <div className="animate-pulse bg-slate-700/60 rounded h-4 w-20" />
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 mb-6">
        <div className="animate-pulse bg-slate-700/60 rounded h-4 w-40 mb-4" />
        <div className="animate-pulse bg-slate-700/40 rounded-xl h-48 w-full" />
      </div>

      {/* Table */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-700">
          <div className="animate-pulse bg-slate-700/60 rounded h-4 w-32" />
        </div>
        <div className="divide-y divide-slate-700/40">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="px-5 py-3 flex gap-6">
              <div className="animate-pulse bg-slate-700/60 rounded h-3 w-32" />
              <div className="animate-pulse bg-slate-700/60 rounded h-3 w-10" />
              <div className="animate-pulse bg-slate-700/60 rounded h-3 w-10" />
              <div className="animate-pulse bg-slate-700/60 rounded h-3 w-16" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
