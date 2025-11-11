export default function GlobalLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white text-gray-800">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-gray-300 border-t-red-600 animate-spin" />
        <div className="text-sm">Loading…</div>
      </div>
    </div>
  );
}
