export function SkeletonBlock({ className = '' }) {
  return <span aria-hidden="true" className={`skeleton-block block ${className}`} />;
}

function Lines({ count = 3 }) {
  return <div className="space-y-3 flex-1">{Array.from({ length: count }, (_, i) =>
    <SkeletonBlock key={i} className={`h-3 ${i === count - 1 ? 'w-1/2' : i % 2 ? 'w-3/4' : 'w-full'}`} />
  )}</div>;
}

function Card({ rows = 3, image = false }) {
  return <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-5">
    <SkeletonBlock className="h-5 w-2/5" />
    {Array.from({ length: rows }, (_, i) => <div key={i} className="flex items-center gap-4">
      {image && <SkeletonBlock className="h-12 w-12 shrink-0 rounded-lg" />}
      <Lines count={2} />
    </div>)}
  </div>;
}

export function MapSkeleton() {
  return <div className="skeleton-map absolute inset-0 z-[450] overflow-hidden rounded-lg pointer-events-none" aria-hidden="true">
    <SkeletonBlock className="absolute top-4 left-4 h-12 w-48 rounded-xl" />
    <SkeletonBlock className="absolute bottom-6 right-4 h-24 w-9 rounded-lg" />
  </div>;
}

export function PageSkeleton({ page }) {
  let content;
  if (page === 'industrial-map') {
    content = <><Card rows={1} /><div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      <div className="relative min-h-[500px] xl:col-span-8 rounded-xl border border-gray-200"><MapSkeleton /></div>
      <div className="xl:col-span-4 space-y-4"><Card rows={2} /><Card rows={4} /></div>
    </div></>;
  } else if (page === 'dashboard') {
    content = <><div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 4 }, (_, i) => <Card key={i} rows={1} />)}</div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">{Array.from({ length: 4 }, (_, i) => <Card key={i} rows={4} image={i === 1} />)}</div></>;
  } else if (page === 'messages') {
    content = <div className="grid grid-cols-1 lg:grid-cols-3 gap-4"><Card rows={5} image /><div className="lg:col-span-2"><Card rows={5} /></div></div>;
  } else if (page === 'analytics') {
    content = <><div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 4 }, (_, i) => <Card key={i} rows={1} />)}</div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">{[0, 1].map(i => <Card key={i} rows={4} />)}</div></>;
  } else {
    content = <><div className="flex gap-3 rounded-xl border border-gray-200 bg-white p-5"><SkeletonBlock className="h-10 w-full" /><SkeletonBlock className="h-10 w-24 shrink-0" /></div>
      {Array.from({ length: page === 'settings' ? 2 : 3 }, (_, i) => <Card key={i} rows={3} image={['find-parts', 'inventory', 'requests', 'orders', 'borrow-exchange'].includes(page)} />)}</>;
  }
  return <div role="status" aria-label="Loading page" className="space-y-5"><span className="sr-only">Loading…</span>{content}</div>;
}
