export default function StatusBadge({
  status,
  activeLabel,
  inactiveLabel,
}: {
  status: string;
  activeLabel: string;
  inactiveLabel: string;
}) {
  const isActive = status === "Aktif";
  return (
    <span
      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
        isActive ? "bg-green-50 text-green-600" : "bg-gray-100 text-gray-500"
      }`}
    >
      {isActive ? activeLabel : inactiveLabel}
    </span>
  );
}
