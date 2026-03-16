"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { login } from "@/lib/api";
import { setToken } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("password123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const token = await login(email, password);
      setToken(token);
      router.replace("/dashboard");
    } catch (err: any) {
      setError(err?.message ?? "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl items-center justify-center px-6">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-8 shadow-glow">
          <div className="mb-6">
            <div className="text-sm text-ink-200">DevGuard AI</div>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Sign in</h1>
            <p className="mt-2 text-sm text-ink-200">
              Use the demo account or create a user via the API: <span className="text-ink-100">POST /api/v1/auth/register</span>
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm text-ink-200">Email</label>
              <input
                className="w-full rounded-xl border border-white/10 bg-ink-900/40 px-3 py-2 text-ink-50 outline-none ring-0 placeholder:text-ink-300 focus:border-acid-500/60"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-ink-200">Password</label>
              <input
                className="w-full rounded-xl border border-white/10 bg-ink-900/40 px-3 py-2 text-ink-50 outline-none ring-0 placeholder:text-ink-300 focus:border-acid-500/60"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error ? (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-100">
                {error}
              </div>
            ) : null}

            <button
              className="w-full rounded-xl bg-acid-500 px-3 py-2 font-medium text-ink-900 transition hover:bg-acid-300 disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>

            <p className="text-xs text-ink-200">
              Backend API base: <span className="text-ink-100">NEXT_PUBLIC_API_BASE_URL</span>
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}

