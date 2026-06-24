import { useState } from "react";
import { Activity, Eye, EyeOff, Droplets, Brain, Shield } from "lucide-react";
import { useLogin, useRegister } from "@workspace/api-client-react";
import { setToken } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";
import { useLocation } from "wouter";

const FEATURES = [
  { icon: Droplets, label: "Smart glucose tracking with AI pattern recognition" },
  { icon: Brain, label: "Personalized insights and predictive analytics" },
  { icon: Shield, label: "Clinical-grade data security and privacy" },
];

export default function AuthPage() {
  const [tab, setTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [, nav] = useLocation();

  const loginMut = useLogin({
    mutation: {
      onSuccess(data) {
        setToken(data.token);
        queryClient.invalidateQueries();
        nav("/dashboard");
      },
      onError() { setError("Invalid email or password."); },
    },
  });

  const registerMut = useRegister({
    mutation: {
      onSuccess(data) {
        setToken(data.token);
        queryClient.invalidateQueries();
        nav("/dashboard");
      },
      onError() { setError("Registration failed. Email may already be in use."); },
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (tab === "login") {
      loginMut.mutate({ data: { email, password } });
    } else {
      registerMut.mutate({ data: { email, password, name } });
    }
  }

  const loading = loginMut.isPending || registerMut.isPending;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left panel — branding */}
      <div className="hidden lg:flex flex-col w-[460px] shrink-0 bg-sidebar relative overflow-hidden">
        {/* Radial glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-80 h-80 bg-sidebar-primary/20 rounded-full blur-3xl" />
          <div className="absolute bottom-1/3 left-1/4 w-48 h-48 bg-accent/15 rounded-full blur-2xl" />
        </div>

        <div className="relative z-10 flex flex-col h-full p-10">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-16">
            <div className="w-9 h-9 rounded-xl bg-sidebar-primary flex items-center justify-center shadow-lg shadow-sidebar-primary/40">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-sidebar-foreground text-lg tracking-tight">Glucora</span>
          </div>

          {/* Headline */}
          <div className="mb-12">
            <h1 className="text-4xl font-bold text-sidebar-foreground leading-tight mb-4" style={{ letterSpacing: "-0.04em" }}>
              Your health,<br />intelligently managed.
            </h1>
            <p className="text-sidebar-foreground/50 text-base leading-relaxed">
              The most advanced AI-powered platform for diabetes management, built with clinical precision.
            </p>
          </div>

          {/* Feature list */}
          <div className="space-y-5 mb-auto">
            {FEATURES.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-sidebar-primary/15 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-sidebar-primary" />
                </div>
                <p className="text-sm text-sidebar-foreground/60 leading-relaxed">{label}</p>
              </div>
            ))}
          </div>

          {/* Bottom quote */}
          <div className="mt-10 p-4 rounded-2xl border border-sidebar-border/40 bg-sidebar-accent/30">
            <p className="text-xs text-sidebar-foreground/40 leading-relaxed italic">
              "Glucora helped me reduce my HbA1c from 8.2% to 6.9% in just 3 months."
            </p>
            <p className="text-xs font-semibold text-sidebar-foreground/50 mt-2">— Healthcare professional & patient</p>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-sm animate-slide-up">
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center">
              <Activity className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-foreground">Glucora</span>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-1" style={{ letterSpacing: "-0.03em" }}>
              {tab === "login" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {tab === "login" ? "Sign in to continue your health journey" : "Start managing your health smarter"}
            </p>
          </div>

          {/* Tab switcher */}
          <div className="flex rounded-xl bg-muted p-1 mb-6 border border-border">
            {(["login", "register"] as const).map(t => (
              <button
                key={t}
                onClick={() => { setTab(t); setError(""); }}
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                  tab === t
                    ? "bg-card text-foreground shadow-sm border border-border"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t === "login" ? "Sign In" : "Create Account"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === "register" && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground/80 tracking-wide">Full name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Alex Johnson"
                  className="w-full px-3.5 py-3 bg-background border border-input rounded-xl text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring focus:border-primary transition-all"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground/80 tracking-wide">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-3 bg-background border border-input rounded-xl text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring focus:border-primary transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground/80 tracking-wide">Password</label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-3 pr-11 bg-background border border-input rounded-xl text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring focus:border-primary transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-destructive/8 border border-destructive/20 rounded-xl animate-slide-up">
                <div className="w-1.5 h-1.5 rounded-full bg-destructive shrink-0" />
                <p className="text-xs font-medium text-destructive">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 mt-2 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 active:scale-[0.99] transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-primary/20"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Please wait...
                </span>
              ) : tab === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>

          {tab === "login" && (
            <div className="mt-5 p-3.5 bg-muted/50 border border-border rounded-xl">
              <p className="text-xs text-center text-muted-foreground">
                Demo account:{" "}
                <span className="font-mono font-medium text-foreground">test@glucora.com</span>
                {" / "}
                <span className="font-mono font-medium text-foreground">123456</span>
              </p>
            </div>
          )}

          <p className="mt-6 text-center text-xs text-muted-foreground/60 leading-relaxed">
            Glucora assists diabetes management. Always consult your healthcare provider.
          </p>
        </div>
      </div>
    </div>
  );
}
