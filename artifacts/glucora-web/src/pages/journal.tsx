import { useState } from "react";
import {
  useGetJournalEntries, useCreateJournalEntry, useDeleteJournalEntry,
  getGetJournalEntriesQueryKey, getGetDashboardSummaryQueryKey, getGetInsightsQueryKey
} from "@workspace/api-client-react";
import { Plus, BookOpen, Trash2 } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

const SYMPTOMS = ["headache", "fatigue", "dizziness", "nausea", "thirst", "frequent urination", "blurred vision", "sweating", "shakiness", "irritability"];

function ScalePicker({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-xs font-medium text-muted-foreground">{label}</label>
        <span className="text-xs font-bold text-primary">{value}/10</span>
      </div>
      <div className="flex gap-1">
        {[1,2,3,4,5,6,7,8,9,10].map(n => (
          <button key={n} type="button" onClick={() => onChange(n)}
            className={`flex-1 h-7 rounded text-xs font-medium transition ${n <= value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}>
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
  const invalidate = () => [getGetJournalEntriesQueryKey(), getGetDashboardSummaryQueryKey(), getGetInsightsQueryKey()].forEach(k => queryClient.invalidateQueries({ queryKey: k }));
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
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Journal</h1>
          <p className="text-sm text-muted-foreground">{entries?.length ?? 0} entries</p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition">
          <Plus className="w-4 h-4" /> Add Entry
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-card border border-card-border rounded-xl p-5 space-y-5">
          <h3 className="font-semibold text-foreground">New Journal Entry</h3>

          <ScalePicker label="Mood" value={form.mood} onChange={v => setForm(p => ({ ...p, mood: v }))} />
          <ScalePicker label="Energy" value={form.energy} onChange={v => setForm(p => ({ ...p, energy: v }))} />
          <ScalePicker label="Stress" value={form.stress} onChange={v => setForm(p => ({ ...p, stress: v }))} />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Sleep (hours)</label>
              <input type="number" min="0" max="24" step="0.5" value={form.sleepHours}
                onChange={e => setForm(p => ({ ...p, sleepHours: parseFloat(e.target.value) || 0 }))}
                className="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Exercise (minutes)</label>
              <input type="number" min="0" max="300" value={form.exerciseMinutes}
                onChange={e => setForm(p => ({ ...p, exerciseMinutes: parseInt(e.target.value) || 0 }))}
                className="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-2">Symptoms</label>
            <div className="flex flex-wrap gap-2">
              {SYMPTOMS.map(s => (
                <button key={s} type="button" onClick={() => toggleSymptom(s)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition capitalize ${
                    form.symptoms.includes(s) ? "bg-destructive/10 border-destructive text-destructive" : "border-border text-muted-foreground hover:border-primary"
                  }`}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Notes</label>
            <textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
              rows={3} placeholder="How are you feeling today?"
              className="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
          </div>

          <div className="flex gap-3">
            <button type="submit" disabled={createMut.isPending}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition disabled:opacity-50">
              {createMut.isPending ? "Saving..." : "Save Entry"}
            </button>
            <button type="button" onClick={() => setShowForm(false)}
              className="px-4 py-2 bg-muted text-foreground rounded-lg text-sm font-medium hover:opacity-90 transition">
              Cancel
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
      ) : entries?.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="font-medium">No journal entries yet</p>
          <p className="text-sm">Track how you feel each day</p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries?.map(e => (
            <div key={e.id} className="bg-card border border-card-border rounded-xl p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">{new Date(e.timestamp).toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}</p>
                  <p className="text-xs text-muted-foreground">{new Date(e.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
                </div>
                <button onClick={() => deleteMut.mutate({ id: e.id })} className="p-1.5 text-muted-foreground hover:text-destructive transition rounded">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-3 text-xs">
                {e.mood != null && <span className="px-2 py-1 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 rounded-full">Mood {e.mood}/10</span>}
                {e.energy != null && <span className="px-2 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full">Energy {e.energy}/10</span>}
                {e.stress != null && <span className="px-2 py-1 bg-destructive/10 text-destructive rounded-full">Stress {e.stress}/10</span>}
                {e.sleepHours != null && <span className="px-2 py-1 bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-full">{e.sleepHours}h sleep</span>}
                {e.exerciseMinutes != null && e.exerciseMinutes > 0 && <span className="px-2 py-1 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-full">{e.exerciseMinutes}min exercise</span>}
              </div>
              {e.symptoms && e.symptoms.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {e.symptoms.map(s => <span key={s} className="px-2 py-0.5 bg-destructive/10 text-destructive rounded-full text-xs capitalize">{s}</span>)}
                </div>
              )}
              {e.notes && <p className="text-sm text-muted-foreground mt-2 border-t border-border pt-2">{e.notes}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
