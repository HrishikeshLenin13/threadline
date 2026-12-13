export default function Loading() {
  return (
    <main aria-label="Loading" className="skeleton panel animate-pulse">
      {[1, 2, 3, 4].map((i) => (
        <div key={i}>
          <i />
          <i />
          <i />
        </div>
      ))}
    </main>
  );
}
