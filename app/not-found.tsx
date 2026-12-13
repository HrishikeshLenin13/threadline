import Link from "next/link";
export default function Missing() {
  return (
    <main className="min-h-dvh flex flex-col items-center justify-center gap-4">
      <h1>Page not found</h1>
      <Link className="primary" href="/">
        Go to feed
      </Link>
    </main>
  );
}
