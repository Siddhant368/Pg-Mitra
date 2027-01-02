"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { fetchApi, setAuthSession } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthInput } from "@/components/auth/AuthInput";
import { AuthButton } from "@/components/auth/AuthButton";
import { AuthDivider } from "@/components/auth/AuthDivider";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { Mail, Lock } from "lucide-react";
import Image from "next/image";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { setUser } = useAuth();

  useEffect(() => {
    // Background wake-up ping to backend (wakes up Render container while user is typing credentials).
    // Do NOT prefetch /owner/dashboard here while unauthenticated: middleware redirects it to /login
    // and Next.js Router Cache can serve that stale redirect after login.
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    fetch(backendUrl, { method: "GET", mode: "no-cors" }).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);

    try {
      const normalizedEmail = email.trim();
      const authData = await fetchApi("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: normalizedEmail, password }),
      });

      if (!authData || !authData.token) {
        throw new Error(authData?.message || "Invalid credentials received from server");
      }

      // 1. Synchronously set token cookie and localStorage
      setAuthSession(authData.token);

      // 2. Prepare user object directly from login response (no extra /auth/me network wait!)
      const userData = {
        id: authData.id || authData._id,
        name: authData.name || "Owner",
        email: authData.email || normalizedEmail,
        role: authData.role || "OWNER",
      };

      // 3. Immediately set user state and localStorage
      setUser(userData);

      // 4. Hard replace so the browser sends the fresh token cookie directly to middleware
      // and bypasses any stale client Router Cache entries.
      const destination =
        userData.role === "OWNER" || userData.role === "SUPER_ADMIN"
          ? "/owner/dashboard"
          : "/student/complaints";
      window.location.replace(destination);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to log in");
      setLoading(false);
    }
  };

  const headline = (
    <>
      Run your PG without the{" "}
      <span className="text-mint-400">register book</span>
    </>
  );

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Background Hero Image */}
      <Image
        src="/images/login_image.png"
        alt="Modern PG room"
        fill
        priority
        sizes="(max-width: 768px) 100vw, 55vw"
        className="object-cover object-[65%_center] z-0"
      />

      {/* Teal Overlay */}
      <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#064E4A] via-[#064E4A]/80 to-transparent pointer-events-none" />

      {/* Login Layout */}
      <div className="relative z-20 min-h-screen">
        <AuthLayout
          headline={headline}
          subtitle="Log in to your account to continue"
        >
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-ink mb-2">
              Welcome Back 
            </h2>

            <p className="text-muted">
              Log in to your account to continue
            </p>
          </div>

          {error && <AuthAlert>{error}</AuthAlert>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <AuthInput
              id="email"
              type="email"
              label="Email"
              icon={Mail}
              placeholder="owner@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div>
              <AuthInput
                id="password"
                type="password"
                label="Password"
                icon={Lock}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <div className="mt-2 text-right">
                <Link
                  href="/forgot-password"
                  className="text-sm text-forest-600 font-medium hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            <AuthButton type="submit" loading={loading}>
              Log in
            </AuthButton>
          </form>

          <AuthDivider>
            <Link
              href="/signup"
              className="text-forest-600 underline font-semibold hover:text-forest-700 transition"
            >
              New owner? Create account
            </Link>
          </AuthDivider>
        </AuthLayout>
      </div>
    </div>
  );
}
