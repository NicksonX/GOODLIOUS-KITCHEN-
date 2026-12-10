export default function Loading() {
  return (
    <div className="wrap min-h-[calc(100dvh-var(--header-h))] py-6" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-56 rounded-[2rem] lg:h-72" />
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="skeleton aspect-[4/5] rounded-3xl" />
        ))}
      </div>
    </div>
  );
}
