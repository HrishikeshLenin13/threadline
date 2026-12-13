"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="min-h-dvh flex flex-col items-center justify-center gap-4">
      <h1>Couldn’t load Threadline</h1>
      <p>Check your connection and try again.</p>
      <button className="primary" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
