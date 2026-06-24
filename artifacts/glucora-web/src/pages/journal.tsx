import { useState } from "react";
import {
  useGetJournalEntries, useCreateJournalEntry, useDeleteJournalEntry,
  getGetJournalEntriesQueryKey, getGetDashboardSummaryQueryKey, getGetInsightsQueryKey
} from "@workspace/api-client-react";
import { Plus, BookOpen, Trash2, X, Smile, Zap, AlertCircle, Moon, Dumbbell } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

const SYMPTOMS = ["headache", "fatigue", "dizziness", "nausea", "thirst", "frequent urination", "blurred vision", "sweating", "shakiness", "irritability"];

const MOOD_LABELS: Record<number, string> = { 1: "😞", 2: "😕", 3: "😐", 4: "🙂", 5: "😊", 6: "😄", 7: "😁", 8: "🥳", 9: "🤩", 10: "🌟" };

function ScalePicker({ value, onChange, label, icon: Icon, color }: {
  value: number; onChange: (v: number) => void; label: string; icon: React.ElementType; color: string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className={`w-3.5 h-3.5 ${color}`} />
          <label className="text-xs font-semibold text-muted-foreground">{label}</label>
        </div>
        <span className="text-sm font-bold" style={{ color: "hsl(var(--foreground))" }}>{value}/10</span>
      </div>
      <div className="flex gap-1">
        {[1,2,3,4,5,6,7,8,9,10].map(n => (
          <button
            key={n} type="button" onClick={() => onChange(n)}
            className={`flex-1 h-8 rounded-lg text-xs font-bold transition-all ${
              n <= value
                ? `text-white shadow-sm`
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
            style={n <= value ? { backgroundColor: `hsl(var(--primary))`, opacity: 0.4 + (n / value) * 0.6 } : {}}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function JournalPage() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    mood: 5, energy: 5, stress: 5, sleepHours: 7, exerciseMinutes: 0, symptoms: [] as string[], notes: ""
  });

  const { data: entries, isLoading } = useGetJournalEntries({ days: 30 });
  const invalidate = () => [getGetJournalEntriesQueryKey(), getGetDashboardSummaryQueryKey(), getGetInsightsQueryKey()]
    .forEach(k => queryClient.invalidateQueries({ queryKey: k }));
  const createMut = useCreateJournalEntry({ mutation: { onSuccess: () => { invalidate(); setShowForm(false); } } });
  const deleteMut = useDeleteJournalEntry({ mutation: { onSuccess: invalidate } });

  function toggleSymptom(s: string) {
    setForm(p => ({ ...p, symptoms: p.symptoms.includes(s) ? p.symptoms.filter(x => x !== s) : [...p.symptoms, s] }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    createMut.mutate({
      data: {
        mood: form.mood, energy: form.energy, stress: form.stress,
        sleepHours: form.sleepHours, exerciseMinutes: form.exerciseMinutes,
        symptoms: form.symptoms, notes: form.notes || undefined,
        timestamp: new Date().toISOString(),
      }
    });
  }

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header">Journal</h1>
          <p className="text-sm text-muted-foreground mt-1">{entries?.length ?? 0} entries · 30 days</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-all shadow-md shadow-primary/20 active:scale-95"
        >
          <Plus className="w-4 h-4" /> Add Entry
        </button>
      </div>

      {showForm && (
        <div className="card-elevated p-6 animate-slide-up">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-semibold text-foreground">New Entry</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {new Date().toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}
              </p>
            </div>
            <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-4">
              <ScalePicker label="Mood" value={form.mood} onChange={v => setForm(p => ({ ...p, mood: v }))} icon={Smile} color="text-yellow-500" />
              <ScalePicker label="Energy" value={form.energy} onChange={v => setForm(p => ({ ...p, energy: v }))} icon={Zap} color="text-emerald-500" />
              <ScalePicker label="Stress" value={form.stress} onChange={v => setForm(p => ({ ...p, stress: v }))} icon={AlertCircle} color="text-destructive" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Moon className="w-3.5 h-3.5 text-indigo-500" />
                  <label className="text-xs font-semibold text-muted-foreground">Sleep (hours)</label>
                </div>
                <input type="number" min="0" max="24" step="0.5" value={form.sleepHours}
                  onChange={e => setForm(p => ({ ...p, sleepHours: parseFloat(e.target.value) || 0 }))}
                  className="w-full px-3.5 py-3 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Dumbbell className="w-3.5 h-3.5 text-blue-500" />
                  <label className="text-xs font-semibold text-muted-foreground">Exercise (min)</label>
                </div>
                <input type="number" min="0" max="300" value={form.exerciseMinutes}
                  onChange={e => setForm(p => ({ ...p, exerciseMinutes: parseInt(e.target.value) || 0 }))}
                  className="w-full px-3.5 py-3 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all" />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground">Symptoms</label>
              <div className="flex flex-wrap gap-2">
                {SYMPTOMS.map(s => (
                  <button key={s} type="button" onClick={() => toggleSymptom(s)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all capitalize border ${
                      form.symptoms.includes(s)
                        ? "bg-destructive/10 border-destructive/30 text-destructive"
                        : "bg-muted border-transparent text-muted-foreground hover:text-foreground hover:border-border"
                    }`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Notes</label>
              <textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                rows={3} placeholder="How are you feeling today? Any observations about your glucose patterns?"
                className="w-full px-3.5 py-3 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none transition-all placeholder:text-muted-foreground/50" />
            </div>

            <div className="flex gap-3 pt-1">
              <button type="submit" disabled={createMut.isPending}
                className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 shadow-md shadow-primary/20">
                {createMut.isPending ? "Saving..." : "Save Entry"}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="px-5 py-2.5 bg-muted text-foreground rounded-xl text-sm font-medium hover:bg-muted/80 transition-all">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="h-28 bg-muted rounded-2xl animate-pulse" />)}
        </div>
      ) : entries?.length === 0 ? (
        <div className="card-elevated py-20 flex flex-col items-center text-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
            <BookOpen className="w-7 h-7 text-muted-foreground/50" />
          </div>
          <div>
            <p className="font-semibold text-foreground">No journal entries yet</p>
            <p className="text-sm text-muted-foreground mt-1">Track how you feel each day for better insights</p>
          </div>
          <button onClick={() => setShowForm(true)}
            className="mt-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-all">
            Add Entry
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {entries?.map(e => (
            <div key={e.id} className="card-elevated p-5 group">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {new Date(e.timestamp).toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {new Date(e.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {e.mood != null && (
                    <span className="text-2xl" title={`Mood: ${e.mood}/10`}>{MOOD_LABELS[e.mood] ?? "😐"}</span>
                  )}
                  <button onClick={() => deleteMut.mutate({ id: e.id })}
                    className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all rounded-xl opacity-0 group-hover:opacity-100">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-3">
                {e.mood != null && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 bg-yellow-500/8 rounded-lg border border-yellow-500/15">
                    <Smile className="w-3 h-3 text-yellow-500" />
                    <span className="text-xs font-semibold text-yellow-600 dark:text-yellow-400">Mood {e.mood}/10</span>
                  </div>
                )}
                {e.energy != null && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/8 rounded-lg border border-emerald-500/15">
                    <Zap className="w-3 h-3 text-emerald-500" />
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Energy {e.energy}/10</span>
                  </div>
                )}
                {e.stress != null && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 bg-destructive/8 rounded-lg border border-destructive/15">
                    <AlertCircle className="w-3 h-3 text-destructive" />
                    <span className="text-xs font-semibold text-destructive">Stress {e.stress}/10</span>
                  </div>
                )}
                {e.sleepHours != null && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 bg-indigo-500/8 rounded-lg border border-indigo-500/15">
                    <Moon className="w-3 h-3 text-indigo-500" />
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{e.sleepHours}h sleep</span>
                  </div>
                )}
                {e.exerciseMinutes != null && e.exerciseMinutes > 0 && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-500/8 rounded-lg border border-blue-500/15">
                    <Dumbbell className="w-3 h-3 text-blue-500" />
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">{e.exerciseMinutes}min exercise</span>
                  </div>
                )}
              </div>

              {e.symptoms && e.symptoms.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {e.symptoms.map(s => (
                    <span key={s} className="px-2.5 py-1 bg-destructive/8 text-destructive rounded-full text-xs font-medium capitalize border border-destructive/15">{s}</span>
                  ))}
                </div>
              )}

              {e.notes && (
                <p className="text-sm text-muted-foreground leading-relaxed border-t border-border pt-3">{e.notes}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
