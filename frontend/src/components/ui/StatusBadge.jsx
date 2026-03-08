export default function StatusBadge({ status }) {
  const styles = {
    UP: "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30",
    DOWN: "bg-red-500/20 text-red-400 border border-red-500/30",
    UNKNOWN: "bg-slate-500/20 text-slate-400 border border-slate-500/30",
  };

  const dots = {
    UP: "bg-emerald-400",
    DOWN: "bg-red-400",
    UNKNOWN: "bg-slate-400",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${styles[status] ?? styles.UNKNOWN}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${dots[status] ?? dots.UNKNOWN}`}
      />
      {status ?? "UNKNOWN"}
    </span>
  );
}
