"use client";
import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { validateAccount } from "@/lib/validate";
import { Brand, Theme, Spinner, mutate, message } from "./ui";
export default function Auth({ signup = false }: { signup?: boolean }) {
  const [visible, show] = useState(false),
    [error, report] = useState(""),
    [busy, wait] = useState(false);
  const mode = signup ? "signup" : "login";
  return (
    <main className="auth min-h-dvh flex items-center justify-center">
      <Theme />
      <svg
        className="filaments"
        viewBox="0 0 1440 640"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {Array.from({ length: 19 }, (_, i) => (
          <path
            key={i}
            d={`M-20 ${170 + i * 9} C300 ${160 - i * 10},280 ${620 + i * 5},720 ${346 + i * 4} S1160 ${80 + i * 23},1460 ${230 + i * 12}`}
          />
        ))}
      </svg>
      <div className="authbox">
        <Brand />
        <section className="panel">
          <h1>{signup ? "Create your account" : "Welcome back"}</h1>
          <p>
            {signup
              ? "Join the conversation on Threadline."
              : "Sign in to your Threadline account."}
          </p>
          <form
            noValidate
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const form = new FormData(e.currentTarget);
              const name = String(form.get("name") ?? ""),
                email = String(form.get("email")),
                password = String(form.get("password"));
              const issue = validateAccount(mode, name, email, password);
              if (issue) return report(issue);
              wait(true);
              report("");
              try {
                await mutate(mode, { name, email, password });
                location.replace("/");
              } catch (err) {
                report(message(err));
                wait(false);
              }
            }}
          >
            {signup && (
              <label>
                Full name
                <input
                  name="name"
                  autoComplete="name"
                  required
                  placeholder="Your name"
                  maxLength={60}
                />
              </label>
            )}
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
                maxLength={254}
              />
            </label>
            <label htmlFor="password">Password</label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={visible ? "text" : "password"}
                autoComplete={signup ? "new-password" : "current-password"}
                required
                placeholder={
                  signup ? "At least 8 characters" : "Enter your password"
                }
                maxLength={128}
              />
              <button
                className="icon"
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => show(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {error && <div role="alert">{error}</div>}
            <button className="primary w-full" disabled={busy}>
              {signup ? "Create account" : "Sign in"}
              {busy ? <Spinner /> : <ArrowRight size={17} />}
            </button>
          </form>
          <div className="switch">
            {signup ? "Already have an account?" : "New to Threadline?"}{" "}
            <Link href={signup ? "/login" : "/signup"}>
              {signup ? "Sign in" : "Create an account"}
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
