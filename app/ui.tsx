"use client";
import { Sun, Moon, LoaderCircle } from "lucide-react";
export function Brand() {
  return (
    <div className="brand flex items-center">
      <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
        <rect width="40" height="40" fill="#0071e3" rx="11" />
        <path
          d="M17 26l-1 1a6 6 0 0 1-8-9l6-6a6 6 0 0 1 9 1m0 1 1-1a6 6 0 0 1 8 9l-6 6a6 6 0 0 1-9-1m-2-2 10-10"
          stroke="white"
          strokeLinecap="round"
          strokeWidth="3.4"
          fill="none"
        />
      </svg>
      Threadline
    </div>
  );
}
export function Theme() {
  return (
    <button
      type="button"
      title="Toggle theme"
      aria-label="Toggle theme"
      className="theme navlink"
      onClick={() => {
        const html = document.documentElement;
        html.dataset.theme = html.dataset.theme === "dark" ? "light" : "dark";
        try {
          localStorage.setItem("theme", html.dataset.theme);
        } catch {}
      }}
    >
      <Moon className="night" />
      <span className="night">Dark mode</span>
      <Sun className="day" />
      <span className="day">Light mode</span>
    </button>
  );
}
export function Spinner() {
  return (
    <LoaderCircle size={18} className="animate-spin" aria-label="Working" />
  );
}
export async function mutate(
  action: string,
  data: Record<string, unknown> = {},
) {
  const response = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...data }),
  }).catch(() => null);
  if (!response)
    throw Error("Connection lost. Check your network and try again.");
  if (!response.ok) {
    if (response.status === 401 && action !== "login")
      location.replace("/login");
    throw Error(
      (await response.json().catch(() => null))?.error ??
        "Couldn’t save changes. Please try again.",
    );
  }
}
export const message = (e: unknown) =>
  e instanceof Error ? e.message : "Please try again.";
