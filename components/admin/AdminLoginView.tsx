"use client";

import { motion } from "framer-motion";
import { AlertCircle, Eye, EyeOff, Lock, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { BrandLogo } from "@/components/BrandLogo";

interface AdminLoginViewProps {
  authConfigured: boolean;
  missingVars: string[];
}

export function AdminLoginView({
  authConfigured,
  missingVars,
}: AdminLoginViewProps) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
        credentials: "same-origin",
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error || "Sign in failed. Please check your credentials.");
        setLoading(false);
        return;
      }

      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-cream)] px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-md rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-white)] p-6 shadow-[0_24px_56px_-28px_rgba(62,42,32,0.3)] sm:p-8"
      >
        <div className="flex flex-col items-center text-center">
          <BrandLogo href="/" />
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.26em] text-[var(--accent-brown)]">
            Owner Portal
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[var(--ink-primary)]">
            Mivaan Control
          </h1>
          <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">
            Sign in to manage products, categories, and boutique photography.
          </p>
        </div>

        {!authConfigured && (
          <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
            <p className="font-semibold">Environment Setup Required</p>
            <p className="mt-1">
              Missing server environment variables:{" "}
              <code className="font-mono">{missingVars.join(", ")}</code>. Add
              them in <code>.env.local</code> or Vercel Project Settings.
            </p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-username"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]"
            >
              Username
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                id="admin-username"
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter admin username"
                className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] py-3 pr-4 pl-10 text-sm text-[var(--ink-primary)] focus:border-[var(--accent-brown)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                id="admin-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] py-3 pr-11 pl-10 text-sm text-[var(--ink-primary)] focus:border-[var(--accent-brown)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute top-1/2 right-3 -translate-y-1/2 p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[var(--accent-espresso)] py-3.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-brown)] disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In to Dashboard"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
