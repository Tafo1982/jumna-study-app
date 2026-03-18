"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthContext";

type Tab = "hyr" | "regjistrohu";

export function AuthForm() {
  const { login, register, loginWithGoogle } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("hyr");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const clearMessage = () => setMessage(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    try {
      const result = await login(email.trim(), password);
      if (result.ok) {
        setMessage({ type: "success", text: "Je kyçur me sukses" });
        setPassword("");
        router.push("/dashboard");
      } else {
        setMessage({ type: "error", text: result.error ?? "Diçka shkoi keq." });
      }
    } catch {
      setMessage({ type: "error", text: "Ka ndodhur një gabim." });
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    try {
      const result = await register(displayName.trim(), email.trim(), password);
      if (result.ok) {
        setMessage({ type: "success", text: "Llogaria u krijua me sukses" });
        setPassword("");
        router.push("/dashboard");
      } else {
        setMessage({ type: "error", text: result.error ?? "Diçka shkoi keq." });
      }
    } catch {
      setMessage({ type: "error", text: "Ka ndodhur një gabim." });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = tab === "hyr" ? handleLogin : handleRegister;

  return (
    <div className="space-y-4">
      <div className="flex rounded-full border border-white/12 bg-slate-950/50 p-0.5">
        <button
          type="button"
          onClick={() => { setTab("hyr"); clearMessage(); }}
          className={`flex-1 rounded-full py-1.5 text-xs font-medium transition ${
            tab === "hyr"
              ? "bg-violet-500/90 text-white"
              : "text-violet-100/80 hover:bg-white/5"
          }`}
        >
          Hyr
        </button>
        <button
          type="button"
          onClick={() => { setTab("regjistrohu"); clearMessage(); }}
          className={`flex-1 rounded-full py-1.5 text-xs font-medium transition ${
            tab === "regjistrohu"
              ? "bg-violet-500/90 text-white"
              : "text-violet-100/80 hover:bg-white/5"
          }`}
        >
          Regjistrohu
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {tab === "regjistrohu" && (
          <label className="block text-xs text-slate-300">
            Emri
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Emri juaj"
              className="ios-input mt-1 w-full rounded-xl border border-violet-500/40 bg-slate-950/70 px-3 py-2 text-sm text-slate-50 outline-none focus:border-violet-300 focus:ring-1 focus:ring-violet-400/70"
              autoComplete="name"
            />
          </label>
        )}
        <label className="block text-xs text-slate-300">
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@shembull.com"
            className="ios-input mt-1 w-full rounded-xl border border-violet-500/40 bg-slate-950/70 px-3 py-2 text-sm text-slate-50 outline-none focus:border-violet-300 focus:ring-1 focus:ring-violet-400/70"
            autoComplete="email"
          />
        </label>
        <label className="block text-xs text-slate-300">
          Fjalëkalimi
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="ios-input mt-1 w-full rounded-xl border border-violet-500/40 bg-slate-950/70 px-3 py-2 text-sm text-slate-50 outline-none focus:border-violet-300 focus:ring-1 focus:ring-violet-400/70"
            autoComplete={tab === "hyr" ? "current-password" : "new-password"}
          />
        </label>
        {message && (
          <p
            className={`text-xs ${
              message.type === "success" ? "text-emerald-300" : "text-red-300"
            }`}
          >
            {message.text}
          </p>
        )}
        <button
          type="submit"
          disabled={loading}
          className="btn-glass w-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500 py-2 text-xs font-semibold text-white shadow-[0_10px_30px_rgba(129,140,248,0.6)] hover:brightness-110 disabled:opacity-70"
        >
          {loading ? "Duke u kyçur…" : tab === "hyr" ? "Hyr" : "Regjistrohu"}
        </button>
      </form>

      <div className="space-y-2">
        <button
          type="button"
          onClick={loginWithGoogle}
          className="btn-glass w-full rounded-full border border-violet-500/50 bg-white/5 py-2 text-xs font-medium text-violet-100 hover:bg-white/10"
        >
          Hyr me Google
        </button>
      </div>
    </div>
  );
}
