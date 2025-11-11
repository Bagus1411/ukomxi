export default function LoadingProduct() {
  return (
    <div className="min-h-screen pt-24">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-6 gap-6">
          <div className="lg:col-span-3">
            <div className="h-[620px] bg-gray-100 animate-pulse" />
            <div className="mt-6 grid grid-cols-2 gap-6">
              <div className="h-48 bg-gray-100 animate-pulse" />
              <div className="h-48 bg-gray-100 animate-pulse" />
            </div>
          </div>
          <div className="lg:col-span-3">
            <div className="h-6 w-64 bg-gray-200 mb-3 animate-pulse" />
            <div className="h-8 w-96 bg-gray-200 mb-3 animate-pulse" />
            <div className="h-5 w-40 bg-gray-100 mb-6 animate-pulse" />
            <div className="h-10 w-full bg-gray-100 mb-3 animate-pulse" />
            <div className="h-10 w-full bg-gray-100 animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
