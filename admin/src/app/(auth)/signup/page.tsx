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
import { User, Mail, Lock } from "lucide-react";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { setUser } = useAuth();

  useEffect(() => {
    // Background wake-up ping to backend while user is filling out the signup form.
    // Do NOT prefetch /owner/dashboard here while unauthenticated: middleware redirects it to /login.
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    fetch(backendUrl, { method: "GET", mode: "no-cors" }).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);

    try {
      const normalizedName = name.trim();
      const normalizedEmail = email.trim();
      const authData = await fetchApi("/auth/signup", {
        method: "POST",
        body: JSON.stringify({ name: normalizedName, email: normalizedEmail, password }),
      });

      if (!authData || !authData.token) {
        throw new Error(authData?.message || "Account created without a valid session token");
      }

      // 1. Synchronously set token cookie and localStorage
      setAuthSession(authData.token);

      // 2. Build user object directly from signup response (no extra /auth/me round-trip!)
      const userData = {
        id: authData.id || authData._id,
        name: authData.name || normalizedName || "Owner",
        email: authData.email || normalizedEmail,
        role: authData.role || "OWNER",
      };

      // 3. Immediately set user state and localStorage
      setUser(userData);

      // 4. Hard replace so middleware sees the fresh token cookie and avoids stale Router Cache
      const destination =
        userData.role === "OWNER" || userData.role === "SUPER_ADMIN"
          ? "/owner/dashboard"
          : "/";
      window.location.replace(destination);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create account");
      setLoading(false);
    }
  };

  const headline = (
    <>Set up your PG in <span className="text-mint-400">minutes</span></>
  );

  return (
    <AuthLayout headline={headline} subtitle="Start managing your PG in minutes">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-ink mb-2">Create your account</h2>
        <p className="text-muted">Start managing your PG in minutes</p>
      </div>

      {error && <AuthAlert>{error}</AuthAlert>}

      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthInput
          id="name"
          type="text"
          label="Full name"
          icon={User}
          placeholder="John Doe"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        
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
            placeholder="Create a password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <p className="text-xs text-muted mt-2 pl-2">Min 8 characters, one letter and one number</p>
        </div>
        
        <AuthButton type="submit" loading={loading}>
          Create account
        </AuthButton>
      </form>

      <AuthDivider>
        <Link href="/login" className="text-forest-600 underline font-semibold hover:text-forest-700 transition">
          Already have an account? Log in
        </Link>
      </AuthDivider>
    </AuthLayout>
  );
}
