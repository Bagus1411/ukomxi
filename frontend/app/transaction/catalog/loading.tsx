export default function LoadingCatalog() {
  const cards = new Array(9).fill(0);
  return (
    <div className="min-h-screen pt-24">
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        <div className="h-8 w-56 mb-6 bg-gray-200 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {cards.map((_, i) => (
            <div key={i} className="border border-gray-200">
              <div className="h-[280px] bg-gray-100 animate-pulse" />
              <div className="p-5">
                <div className="h-4 bg-gray-200 mb-2 animate-pulse" />
                <div className="h-3 w-24 bg-gray-100 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
