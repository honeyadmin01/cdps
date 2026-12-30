export default function StatBox({
  value,
  label,
  className = "text-gray-900",
  variant = "card",
}: {
  value: string | number;
  label: string;
  className?: string;
  variant?: "card" | "compact";
}) {
  if (variant === "compact") {
    return (
      <div className="bg-gray-50 rounded-lg p-3 text-center">
        <div className="text-lg font-bold text-gray-900">{value}</div>
        <div className="text-xs text-gray-500">{label}</div>
      </div>
    );
  }
  return (
    <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
      <div className={`text-2xl font-bold ${className}`}>{value}</div>
      <div className="text-xs text-gray-400 mt-1">{label}</div>
    </div>
  );
}
