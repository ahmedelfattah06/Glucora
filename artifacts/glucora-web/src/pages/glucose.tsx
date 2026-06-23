import { useState } from "react";
import { useGetGlucoseReadings, useCreateGlucoseReading, useDeleteGlucoseReading, getGetGlucoseReadingsQueryKey, getGetDashboardSummaryQueryKey, getGetTimeInRangeQueryKey, getGetInsightsQueryKey } from "@workspace/api-client-react";
import { Plus, Trash2, Droplets, Filter } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

const CONTEXTS = ["fasting", "before_meal", "after_meal", "bedtime", "random"] as const;
const CONTEXT_LABELS: Record<string, string> = {
  fasting: "Fasting", before_meal: "Before Meal", after_meal: "After Meal", bedtime: "Bedtime", random: "Random"
};

function getValueColor(value: number) {
  if (value < 70) return "text-yellow-500";
  if (value > 180) return "text-destructive";
  return "text-emerald-500";
}

export default function GlucosePage() {
  const [days, setDays] = useState(30);
  const [filterCtx, setFilterCtx] = useState<string>("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ value: "", context: "fasting", notes: "", timestamp: "" });

  const { data: readings, isLoading } = useGetGlucoseReadings({ days });
  const createMut = useCreateGlucoseReading({
    mutation: {
      onSuccess() {
        [getGetGlucoseReadingsQueryKey(), getGetDashboardSummaryQueryKey(), getGetTimeInRangeQueryKey(), getGetInsightsQueryKey()].forEach(k => queryClient.invalidateQueries({ queryKey: k }));
        setShowForm(false);
        setForm({ value: "", context: "fasting", notes: "", timestamp: "" });
      },
    },
  });
  const deleteMut = useDeleteGlucoseReading({
    mutation: {
      onSuccess() {
        [getGetGlucoseReadingsQueryKey(), getGetDashboardSummaryQueryKey(), getGetTimeInRangeQueryKey(), getGetInsightsQueryKey()].forEach(k => queryClient.invalidateQueries({ queryKey: k }));
      },
    },
  });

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

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Glucose Log</h1>
          <p className="text-sm text-muted-foreground">{readings?.length ?? 0} readings</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition"
        >
          <Plus className="w-4 h-4" /> Log Reading
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-card border border-card-border rounded-xl p-5 space-y-4">
          <h3 className="font-semibold text-foreground">New Reading</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Glucose (mg/dL)</label>
              <input
                type="number" required min="20" max="600" step="0.1"
                value={form.value} onChange={e => setForm(p => ({ ...p, value: e.target.value }))}
                placeholder="120"
                className="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Context</label>
              <select value={form.context} onChange={e => setForm(p => ({ ...p, context: e.target.value }))}
                className="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                {CONTEXTS.map(c => <option key={c} value={c}>{CONTEXT_LABELS[c]}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Time (optional)</label>
              <input type="datetime-local" value={form.timestamp} onChange={e => setForm(p => ({ ...p, timestamp: e.target.value ? new Date(e.target.value).toISOString() : "" }))}
                className="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Notes</label>
              <input type="text" value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                placeholder="Optional note"
                className="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={createMut.isPending}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition disabled:opacity-50">
              {createMut.isPending ? "Saving..." : "Save Reading"}
            </button>
            <button type="button" onClick={() => setShowForm(false)}
              className="px-4 py-2 bg-muted text-foreground rounded-lg text-sm font-medium hover:opacity-90 transition">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setFilterCtx("all")} className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${filterCtx === "all" ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary"}`}>All</button>
        {CONTEXTS.map(c => (
          <button key={c} onClick={() => setFilterCtx(c)} className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${filterCtx === c ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary"}`}>
            {CONTEXT_LABELS[c]}
          </button>
        ))}
        <select value={days} onChange={e => setDays(Number(e.target.value))}
          className="ml-auto px-2 py-1.5 bg-background border border-input rounded-lg text-xs focus:outline-none">
          <option value={7}>7 days</option>
          <option value={30}>30 days</option>
          <option value={90}>90 days</option>
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Droplets className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="font-medium">No readings yet</p>
          <p className="text-sm">Log your first glucose reading above</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(r => (
            <div key={r.id} className="flex items-center bg-card border border-card-border rounded-xl px-4 py-3 gap-4">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Droplets className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`text-xl font-bold ${getValueColor(r.value)}`}>{r.value}</span>
                  <span className="text-xs text-muted-foreground">mg/dL</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{CONTEXT_LABELS[r.context] ?? r.context}</span>
                </div>
                {r.notes && <p className="text-xs text-muted-foreground truncate mt-0.5">{r.notes}</p>}
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-muted-foreground">{new Date(r.timestamp).toLocaleDateString()}</p>
                <p className="text-xs text-muted-foreground">{new Date(r.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
              </div>
              <button onClick={() => deleteMut.mutate({ id: r.id })} className="p-1.5 text-muted-foreground hover:text-destructive transition rounded">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
