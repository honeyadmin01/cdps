export default function DemoLoading() {
  return (
    <div className="flex-1 flex items-center justify-center py-20" style={{ background: "var(--cream)" }}>
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-3 border-primary-pale border-t-primary rounded-full animate-spin" />
        <p className="text-sm text-gray-400 font-medium">Memuat demo...</p>
      </div>
    </div>
  );
}
