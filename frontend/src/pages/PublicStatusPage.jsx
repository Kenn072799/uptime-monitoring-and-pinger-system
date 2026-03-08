import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import axios from "axios";

const STATUS_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/status`
  : "/status";

export default function PublicStatusPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios
      .get(STATUS_URL)
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return (
      <div className="min-h-screen bg-slate-900 py-16 px-4">
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="animate-pulse bg-slate-700/60 rounded-2xl h-24 w-full" />
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="animate-pulse bg-slate-800 border border-slate-700 rounded-2xl h-16 w-full"
            />
          ))}
        </div>
      </div>
    );

  const allOk = data?.services?.every(
    (s) => s.status === "UP" || s.status === "UNKNOWN",
  );

  return (
    <div className="min-h-screen bg-slate-900 py-16 px-4">
      <div className="max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <div
            className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold mb-4 ${allOk ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}
          >
            <span
              className={`w-2 h-2 rounded-full ${allOk ? "bg-emerald-400" : "bg-red-400"}`}
            />
            {data?.message}
          </div>
          <h1 className="text-3xl font-bold text-white">System Status</h1>
        </motion.div>

        <div className="space-y-3">
          {data?.services?.map((svc, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-slate-800 border border-slate-700 rounded-xl px-5 py-4 flex items-center justify-between"
            >
              <div>
                <p className="text-white font-medium">{svc.name}</p>
                <p className="text-slate-400 text-xs mt-0.5">{svc.url}</p>
              </div>
              <span
                className={`text-sm font-semibold ${svc.status === "UP" ? "text-emerald-400" : svc.status === "DOWN" ? "text-red-400" : "text-slate-400"}`}
              >
                {svc.status ?? "UNKNOWN"}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
