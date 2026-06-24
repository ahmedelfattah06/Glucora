import { useState } from "react";
import {
  useGetGlucoseReadings, useCreateGlucoseReading, useDeleteGlucoseReading,
  getGetGlucoseReadingsQueryKey, getGetDashboardSummaryQueryKey, getGetTimeInRangeQueryKey, getGetInsightsQueryKey
} from "@workspace/api-client-react";
import { Plus, Trash2, Droplets, X } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine } from "recharts";

const CONTEXTS = ["fasting", "before_meal", "after_meal", "bedtime", "random"] as const;
const CONTEXT_LABELS: Record<string, string> = {
  fasting: "Fasting", before_meal: "Before Meal", after_meal: "After Meal", bedtime: "Bedtime", random: "Random"
};
const CONTEXT_COLORS: Record<string, string> = {
  fasting: "text-violet-500 bg-violet-500/10",
  before_meal: "text-blue-500 bg-blue-500/10",
  after_meal: "text-orange-500 bg-orange-500/10",
  bedtime: "text-indigo-500 bg-indigo-500/10",
  random: "text-muted-foreground bg-muted",
};

function getValueColor(v: number) {
  if (v < 70) return { text: "text-amber-500", bg: "bg-amber-500/10", dot: "#f59e0b", label: "Low" };
  if (v > 180) return { text: "text-destructive", bg: "bg-destructive/10", dot: "#ef4444", label: "High" };
  return { text: "text-emerald-500", bg: "bg-emerald-500/10", dot: "#10b981", label: "In Range" };
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const v = payload[0].value as number;
  const { text, label: statusLabel } = getValueColor(v);
  return (
    <div className="bg-card border border-card-border rounded-xl px-3 py-2.5 shadow-xl text-xs">
      <p className="text-muted-foreground mb-1">{label}</p>
      <p className={`font-bold text-lg ${text}`}>{v}</p>
      <p className="text-muted-foreground">mg/dL · {statusLabel}</p>
    </div>
  );
};

export default function GlucosePage() {
  const [days, setDays] = useState(30);
  const [filterCtx, setFilterCtx] = useState<string>("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ value: "", context: "fasting", notes: "", timestamp: "" });

  const { data: readings, isLoading } = useGetGlucoseReadings({ days });
  const invalidateAll = () =>
    [getGetGlucoseReadingsQueryKey(), getGetDashboardSummaryQueryKey(), getGetTimeInRangeQueryKey(), getGetInsightsQueryKey()]
      .forEach(k => queryClient.invalidateQueries({ queryKey: k }));

  const createMut = useCreateGlucoseReading({
    mutation: {
      onSuccess() {
        invalidateAll();
        setShowForm(false);
        setForm({ value: "", context: "fasting", notes: "", timestamp: "" });
      },
    },
  });
  const deleteMut = useDeleteGlucoseReading({ mutation: { onSuccess: invalidateAll } });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.value) return;
    createMut.mutate({
      data: {
        value: parseFloat(form.value),
        unit: "mg/dL",
        context: form.context,
        notes: form.notes || undefined,
        timestamp: form.timestamp || new Date().toISOString(),
      },
    });
  }

  const filtered = readings?.filter(r => filterCtx === "all" || r.context === filterCtx) ?? [];

  const chartData = filtered.slice(0, 40).reverse().map(r => ({
    time: new Date(r.timestamp).toLocaleDateString("en", { month: "short", day: "numeric" }),
    value: r.value,
  }));

  const avg = filtered.length ? Math.round(filtered.reduce((s, r) => s + r.value, 0) / filtered.length) : null;
  const inRange = filtered.length ? Math.round(filtered.filter(r => r.value >= 70 && r.value <= 180).length / filtered.length * 100) : null;

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header">Glucose Log</h1>
          <p className="text-sm text-muted-foreground mt-1">{readings?.length ?? 0} readings · {days} days</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-all shadow-md shadow-primary/20 active:scale-95"
        >
          <Plus className="w-4 h-4" /> Log Reading
        </button>
      </div>

      {/* Quick stats */}
      {filtered.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Average", value: avg ? `${avg} mg/dL` : "--", color: getValueColor(avg ?? 0).text },
            { label: "Time In Range", value: inRange != null ? `${inRange}%` : "--", color: inRange != null && inRange >= 70 ? "text-emerald-500" : "text-amber-500" },
            { label: "Total Readings", value: filtered.length, color: "text-foreground" },
          ].map(s => (
            <div key={s.label} className="card-elevated p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">{s.label}</p>
              <p className={`text-xl font-bold tracking-tight ${s.color}`} style={{ letterSpacing: "-0.03em" }}>{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Chart */}
      {chartData.length >= 2 && (
        <div className="card-elevated p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Trend</h3>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="glGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(226 100% 60%)" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="hsl(226 100% 60%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
              <YAxis domain={[40, 320]} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={70} stroke="#f59e0b" strokeDasharray="4 4" opacity={0.6} />
              <ReferenceLine y={180} stroke="#ef4444" strokeDasharray="4 4" opacity={0.6} />
              <Area type="monotone" dataKey="value" stroke="hsl(226 100% 62%)" fill="url(#glGrad)" strokeWidth={2.5}
                dot={false} activeDot={{ r: 4, stroke: "hsl(var(--background))", strokeWidth: 2 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Log form */}
      {showForm && (
        <div className="card-elevated p-5 animate-slide-up">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold text-foreground">New Reading</h3>
            <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Glucose (mg/dL) *</label>
                <input
                  type="number" required min="20" max="600" step="0.1"
                  value={form.value} onChange={e => setForm(p => ({ ...p, value: e.target.value }))}
                  placeholder="120"
                  className="w-full px-3.5 py-3 bg-background border border-input rounded-xl text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Context</label>
                <select
                  value={form.context} onChange={e => setForm(p => ({ ...p, context: e.target.value }))}
                  className="w-full px-3.5 py-3 bg-background border border-input rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                >
                  {CONTEXTS.map(c => <option key={c} value={c}>{CONTEXT_LABELS[c]}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Time (optional)</label>
                <input
                  type="datetime-local" value={form.timestamp}
                  onChange={e => setForm(p => ({ ...p, timestamp: e.target.value ? new Date(e.target.value).toISOString() : "" }))}
                  className="w-full px-3.5 py-3 bg-background border border-input rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Notes</label>
                <input
                  type="text" value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  placeholder="Optional note"
                  className="w-full px-3.5 py-3 bg-background border border-input rounded-xl text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-1">
              <button type="submit" disabled={createMut.isPending}
                className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 shadow-md shadow-primary/20">
                {createMut.isPending ? "Saving..." : "Save Reading"}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="px-4 py-2.5 bg-muted text-foreground rounded-xl text-sm font-medium hover:bg-muted/80 transition-all">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setFilterCtx("all")}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${filterCtx === "all" ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20" : "bg-muted text-muted-foreground hover:text-foreground"}`}>
          All
        </button>
        {CONTEXTS.map(c => (
          <button key={c} onClick={() => setFilterCtx(c)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${filterCtx === c ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20" : "bg-muted text-muted-foreground hover:text-foreground"}`}>
            {CONTEXT_LABELS[c]}
          </button>
        ))}
        <div className="ml-auto">
          <select value={days} onChange={e => setDays(Number(e.target.value))}
            className="px-3 py-1.5 bg-muted border-0 rounded-xl text-xs font-semibold text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring">
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={90}>90 days</option>
          </select>
        </div>
      </div>

      {/* Readings list */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-muted rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-elevated py-20 flex flex-col items-center text-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
            <Droplets className="w-7 h-7 text-muted-foreground/50" />
          </div>
          <div>
            <p className="font-semibold text-foreground">No readings yet</p>
            <p className="text-sm text-muted-foreground mt-1">Log your first glucose reading to get started</p>
          </div>
          <button onClick={() => setShowForm(true)}
            className="mt-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-all">
            Log Reading
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(r => {
            const { text, bg, dot, label: statusLabel } = getValueColor(r.value);
            const ctxClass = CONTEXT_COLORS[r.context] ?? "text-muted-foreground bg-muted";
            return (
              <div key={r.id} className="card-elevated px-4 py-3.5 flex items-center gap-4 hover:border-border/70 transition-all group">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${bg}`}>
                  <Droplets className={`w-5 h-5 ${text}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className={`text-xl font-bold tracking-tight ${text}`} style={{ letterSpacing: "-0.03em" }}>{r.value}</span>
                    <span className="text-xs text-muted-foreground font-medium">mg/dL</span>
                    <span className={`chip border-0 ${ctxClass}`}>{CONTEXT_LABELS[r.context] ?? r.context}</span>
                    <span className="chip border-0 text-xs" style={{ backgroundColor: `${dot}15`, color: dot }}>{statusLabel}</span>
                  </div>
                  {r.notes && <p className="text-xs text-muted-foreground truncate mt-1">{r.notes}</p>}
                </div>
                <div className="text-right shrink-0 hidden sm:block">
                  <p className="text-xs font-medium text-foreground">{new Date(r.timestamp).toLocaleDateString("en", { month: "short", day: "numeric" })}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{new Date(r.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
                </div>
                <button onClick={() => deleteMut.mutate({ id: r.id })}
                  className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all rounded-xl opacity-0 group-hover:opacity-100">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
