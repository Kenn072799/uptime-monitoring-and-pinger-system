export default function StatCard({
  label,
  value,
  colorClass = "text-white",
  icon: Icon,
}) {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
      {Icon && (
        <div className="p-3 bg-slate-700/80 rounded-xl shrink-0">
          <Icon size={22} className={colorClass} />
        </div>
      )}
      <div className="min-w-0">
        <p className="text-slate-400 text-xs font-medium uppercase tracking-wide truncate">
          {label}
        </p>
        <p className={`text-2xl font-bold mt-1 ${colorClass}`}>{value}</p>
      </div>
    </div>
  );
}
