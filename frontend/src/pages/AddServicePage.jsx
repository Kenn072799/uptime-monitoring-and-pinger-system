import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FiArrowLeft, FiZap, FiClock, FiShield, FiBell } from "react-icons/fi";
import { createService } from "../services/api";

const ENVIRONMENTS = ["production", "staging", "development"];
const METHODS = ["GET", "HEAD", "POST"];
const INTERVALS = [1, 5, 10, 15, 30, 60];

export default function AddServicePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    url: "",
    pingIntervalMinutes: 5,
    environment: "production",
    method: "GET",
    autoWakeEnabled: true,
    groupId: null,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await createService({
        ...form,
        pingIntervalMinutes: Number(form.pingIntervalMinutes),
      });
      navigate("/services");
    } catch (err) {
      setError(err.response?.data?.error ?? "Failed to create service.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {/* Page header */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-slate-400 hover:text-white text-sm mb-5 transition-colors"
        >
          <FiArrowLeft size={15} /> Back
        </button>
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Add a Service</h1>
          <p className="text-slate-400 text-sm mt-1">
            Register a URL to monitor. The scheduler will ping it automatically
            and alert you if it goes down.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Form card */}
          <div className="flex-1 bg-slate-800 border border-slate-700 rounded-2xl p-6 sm:p-8">
            {error && (
              <div className="mb-5 p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <Field label="Service Name">
                <input
                  name="name"
                  required
                  value={form.name}
                  onChange={handleChange}
                  placeholder="My API"
                  className={inputClass}
                />
              </Field>

              <Field label="URL">
                <input
                  name="url"
                  type="url"
                  required
                  value={form.url}
                  onChange={handleChange}
                  placeholder="https://myapi.onrender.com"
                  className={inputClass}
                />
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Ping Interval (minutes)">
                  <select
                    name="pingIntervalMinutes"
                    value={form.pingIntervalMinutes}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    {INTERVALS.map((i) => (
                      <option key={i} value={i}>
                        {i} min
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="HTTP Method">
                  <select
                    name="method"
                    value={form.method}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    {METHODS.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </Field>
              </div>

              <Field label="Environment">
                <select
                  name="environment"
                  value={form.environment}
                  onChange={handleChange}
                  className={inputClass}
                >
                  {ENVIRONMENTS.map((e) => (
                    <option key={e}>{e}</option>
                  ))}
                </select>
              </Field>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  name="autoWakeEnabled"
                  type="checkbox"
                  checked={form.autoWakeEnabled}
                  onChange={handleChange}
                  className="w-4 h-4 mt-0.5 accent-indigo-500 shrink-0"
                />
                <div>
                  <span className="text-slate-300 text-sm font-medium">
                    Enable Auto-Wake
                  </span>
                  <p className="text-slate-500 text-xs mt-0.5">
                    Pings the service on your chosen interval to prevent
                    free-tier platforms (Render, Railway…) from spinning down.
                  </p>
                </div>
              </label>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl transition-colors"
                >
                  {loading ? "Creating…" : "Create Service"}
                </button>
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="px-5 bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold rounded-xl transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>

          {/* Tips sidebar */}
          <div className="lg:w-64 shrink-0 space-y-3">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide px-1 mb-1">
              How it works
            </p>
            {[
              {
                icon: FiClock,
                color: "text-indigo-400",
                bg: "bg-indigo-500/10",
                title: "Scheduled Pings",
                desc: "The background worker checks your service on the interval you choose.",
              },
              {
                icon: FiZap,
                color: "text-yellow-400",
                bg: "bg-yellow-500/10",
                title: "Auto-Wake",
                desc: "Keeps Render / Railway free-tier services from spinning down due to inactivity.",
              },
              {
                icon: FiShield,
                color: "text-emerald-400",
                bg: "bg-emerald-500/10",
                title: "Failure Detection",
                desc: "A service is marked DOWN only after 3 consecutive failures — no false alarms.",
              },
              {
                icon: FiBell,
                color: "text-sky-400",
                bg: "bg-sky-500/10",
                title: "Alerts",
                desc: "Get notified via Discord or Telegram the moment a service goes offline.",
              },
            ].map(({ icon: Icon, color, bg, title, desc }) => (
              <div
                key={title}
                className="bg-slate-800 border border-slate-700 rounded-2xl p-4 flex gap-3"
              >
                <div className={`p-2 rounded-lg ${bg} shrink-0 h-fit`}>
                  <Icon size={14} className={color} />
                </div>
                <div>
                  <p className="text-white text-xs font-semibold">{title}</p>
                  <p className="text-slate-500 text-xs mt-0.5 leading-relaxed">
                    {desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

const inputClass =
  "w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors";

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-400 uppercase tracking-wide mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}
