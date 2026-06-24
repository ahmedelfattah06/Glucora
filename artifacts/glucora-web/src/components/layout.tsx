import { Link, useLocation } from "wouter";
import { useTheme } from "@/components/theme-provider";
import {
  LayoutDashboard, Droplets, Pill, BookOpen, Brain, Settings,
  Sun, Moon, Activity, LogOut, Menu, X, ChevronRight
} from "lucide-react";
import { useState } from "react";
import { clearToken, getToken } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";
import { useGetMe } from "@workspace/api-client-react";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, description: "Health overview" },
  { href: "/glucose", label: "Glucose", icon: Droplets, description: "Blood sugar log" },
  { href: "/medications", label: "Medications", icon: Pill, description: "Medication tracker" },
  { href: "/journal", label: "Journal", icon: BookOpen, description: "Daily wellbeing" },
  { href: "/insights", label: "Insights", icon: Brain, description: "AI analytics" },
];

function NavItem({ href, label, icon: Icon, active }: { href: string; label: string; icon: React.ElementType; active: boolean }) {
  return (
    <Link href={href}>
      <a className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 relative ${
        active
          ? "bg-sidebar-primary/15 text-sidebar-primary"
          : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent"
      }`}>
        {active && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-sidebar-primary rounded-r-full" />
        )}
        <Icon className={`w-4 h-4 shrink-0 transition-all ${active ? "text-sidebar-primary" : "text-sidebar-foreground/40 group-hover:text-sidebar-foreground/70"}`} />
        <span>{label}</span>
        {active && <ChevronRight className="w-3 h-3 ml-auto text-sidebar-primary/50" />}
      </a>
    </Link>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [loc] = useLocation();
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const { data: me } = useGetMe();

  function handleLogout() {
    clearToken();
    queryClient.clear();
    window.location.href = import.meta.env.BASE_URL;
  }

  const initials = me?.name
    ? me.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : "?";

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar — desktop */}
      <aside className="hidden lg:flex flex-col w-60 border-r border-sidebar-border bg-sidebar shrink-0 fixed top-0 left-0 bottom-0 z-30">
        {/* Brand */}
        <div className="p-5 border-b border-sidebar-border/50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-sidebar-primary flex items-center justify-center shadow-lg shadow-sidebar-primary/30">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-bold text-sidebar-foreground text-sm tracking-tight">Glucora</p>
              <p className="text-[10px] text-sidebar-foreground/40 font-medium tracking-wider uppercase">Health Platform</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          <p className="section-title px-3 pt-3 pb-2">Main</p>
          {NAV.slice(0, 4).map(({ href, label, icon }) => (
            <NavItem key={href} href={href} label={label} icon={icon} active={loc === href || loc.startsWith(href + "/")} />
          ))}
          <p className="section-title px-3 pt-4 pb-2">Analytics</p>
          {NAV.slice(4).map(({ href, label, icon }) => (
            <NavItem key={href} href={href} label={label} icon={icon} active={loc === href || loc.startsWith(href + "/")} />
          ))}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-sidebar-border/50 space-y-1">
          <NavItem href="/settings" label="Settings" icon={Settings} active={loc === "/settings"} />

          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-all"
          >
            {theme === "dark"
              ? <Sun className="w-4 h-4 text-sidebar-foreground/40" />
              : <Moon className="w-4 h-4 text-sidebar-foreground/40" />}
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>

          {/* User row */}
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-sidebar-border/40 bg-sidebar-accent/30 mt-2">
            <div className="w-7 h-7 rounded-full bg-sidebar-primary/20 flex items-center justify-center shrink-0">
              <span className="text-xs font-bold text-sidebar-primary">{initials}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-sidebar-foreground truncate">{me?.name ?? "User"}</p>
              <p className="text-[10px] text-sidebar-foreground/40 truncate">{me?.email ?? ""}</p>
            </div>
            <button onClick={handleLogout} title="Sign out" className="p-1 rounded-lg text-sidebar-foreground/30 hover:text-destructive transition-colors">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 h-14 bg-background/90 backdrop-blur-xl border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
            <Activity className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-bold text-foreground tracking-tight">Glucora</span>
        </div>
        <button onClick={() => setOpen(!open)} className="p-2 text-foreground rounded-lg hover:bg-muted transition-colors">
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-40 animate-fade-in">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-14 bottom-0 w-72 bg-sidebar border-r border-sidebar-border flex flex-col animate-slide-up">
            <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto pt-4">
              {[...NAV, { href: "/settings", label: "Settings", icon: Settings, description: "" }].map(({ href, label, icon }) => {
                const active = loc === href;
                return (
                  <Link key={href} href={href}>
                    <a onClick={() => setOpen(false)} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      active ? "bg-sidebar-primary/15 text-sidebar-primary" : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                    }`}>
                      {icon && <icon.render className="w-4 h-4 shrink-0" />}
                      {label}
                    </a>
                  </Link>
                );
              })}
            </nav>
            <div className="p-4 border-t border-sidebar-border/50">
              <button onClick={handleLogout} className="flex items-center gap-2 text-sm text-destructive px-3 py-2 rounded-xl hover:bg-destructive/10 transition-colors w-full">
                <LogOut className="w-4 h-4" /> Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 min-w-0 pt-14 lg:pt-0 lg:pl-60">
        <div className="h-full min-h-screen overflow-auto animate-fade-in">{children}</div>
      </main>
    </div>
  );
}
