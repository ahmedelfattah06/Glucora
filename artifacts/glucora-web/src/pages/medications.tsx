import { useState } from "react";
import {
  useGetMedications, useCreateMedication, useUpdateMedication, useDeleteMedication,
  useLogMedication, getGetMedicationsQueryKey, getGetDashboardSummaryQueryKey
} from "@workspace/api-client-react";
import { Plus, Pill, Trash2, Check, X, Edit2, Circle } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

const MED_TYPES = ["oral", "insulin", "injectable", "supplement"] as const;
const FREQ = ["once daily", "twice daily", "three times daily", "as needed", "weekly"] as const;

const TYPE_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  oral: { bg: "bg-blue-500/10", text: "text-blue-600 dark:text-blue-400", border: "border-blue-500/20" },
  insulin: { bg: "bg-violet-500/10", text: "text-violet-600 dark:text-violet-400", border: "border-violet-500/20" },
  injectable: { bg: "bg-orange-500/10", text: "text-orange-600 dark:text-orange-400", border: "border-orange-500/20" },
  supplement: { bg: "bg-teal-500/10", text: "text-teal-600 dark:text-teal-400", border: "border-teal-500/20" },
};

const TYPE_ICONS: Record<string, string> = {
  oral: "💊", insulin: "💉", injectable: "🩺", supplement: "🌿"
};

export default function MedicationsPage() {
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", dosage: "", frequency: "once daily", type: "oral", notes: "" });
  const [loggedIds, setLoggedIds] = useState<Set<number>>(new Set());

  const { data: meds, isLoading } = useGetMedications();
  const invalidate = () => [getGetMedicationsQueryKey(), getGetDashboardSummaryQueryKey()]
    .forEach(k => queryClient.invalidateQueries({ queryKey: k }));

  const createMut = useCreateMedication({ mutation: { onSuccess: () => { invalidate(); setShowForm(false); resetForm(); } } });
  const updateMut = useUpdateMedication({ mutation: { onSuccess: () => { invalidate(); setEditId(null); resetForm(); } } });
  const deleteMut = useDeleteMedication({ mutation: { onSuccess: invalidate } });
  const logMut = useLogMedication({
    mutation: {
      onSuccess(_, { id }) {
        invalidate();
        setLoggedIds(s => new Set([...s, id]));
        setTimeout(() => setLoggedIds(s => { const n = new Set(s); n.delete(id); return n; }), 3000);
      },
    },
  });

  function resetForm() { setForm({ name: "", dosage: "", frequency: "once daily", type: "oral", notes: "" }); }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (editId !== null) updateMut.mutate({ id: editId, data: form });
    else createMut.mutate({ data: form });
  }

  function startEdit(m: NonNullable<typeof meds>[0]) {
    setEditId(m.id);
    setForm({ name: m.name, dosage: m.dosage, frequency: m.frequency, type: m.type, notes: m.notes ?? "" });
    setShowForm(true);
  }

  const active = meds?.filter(m => m.active) ?? [];
  const inactive = meds?.filter(m => !m.active) ?? [];

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header">Medications</h1>
          <p className="text-sm text-muted-foreground mt-1">{active.length} active · {inactive.length} inactive</p>
        </div>
        <button
          onClick={() => { setShowForm(!showForm); setEditId(null); resetForm(); }}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-all shadow-md shadow-primary/20 active:scale-95"
        >
          <Plus className="w-4 h-4" /> Add Medication
        </button>
      </div>

      {/* Summary stats */}
      {meds && meds.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="card-elevated p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Active</p>
            <p className="text-2xl font-bold text-emerald-500 tracking-tight">{active.length}</p>
          </div>
          <div className="card-elevated p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Inactive</p>
            <p className="text-2xl font-bold text-muted-foreground tracking-tight">{inactive.length}</p>
          </div>
          <div className="card-elevated p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Total</p>
            <p className="text-2xl font-bold text-foreground tracking-tight">{meds.length}</p>
          </div>
        </div>
      )}

      {/* Form */}
      {showForm && (
        <div className="card-elevated p-5 animate-slide-up">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold text-foreground">{editId ? "Edit Medication" : "New Medication"}</h3>
            <button onClick={() => { setShowForm(false); setEditId(null); resetForm(); }} className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Name *</label>
                <input required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Metformin"
                  className="w-full px-3.5 py-3 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Dosage *</label>
                <input required value={form.dosage} onChange={e => setForm(p => ({ ...p, dosage: e.target.value }))} placeholder="e.g. 500mg"
                  className="w-full px-3.5 py-3 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Frequency</label>
                <select value={form.frequency} onChange={e => setForm(p => ({ ...p, frequency: e.target.value }))}
                  className="w-full px-3.5 py-3 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all">
                  {FREQ.map(f => <option key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Type</label>
                <div className="flex flex-wrap gap-1.5">
                  {MED_TYPES.map(t => {
                    const s = TYPE_STYLES[t];
                    return (
                      <button key={t} type="button" onClick={() => setForm(p => ({ ...p, type: t }))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all border ${
                          form.type === t ? `${s.bg} ${s.text} ${s.border}` : "border-border text-muted-foreground hover:border-primary/30"
                        }`}>
                        {TYPE_ICONS[t]} {t}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Notes (optional)</label>
              <input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="Any additional notes"
                className="w-full px-3.5 py-3 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all" />
            </div>
            <div className="flex gap-3 pt-1">
              <button type="submit" disabled={createMut.isPending || updateMut.isPending}
                className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 shadow-md shadow-primary/20">
                {createMut.isPending || updateMut.isPending ? "Saving..." : editId ? "Save Changes" : "Add Medication"}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditId(null); resetForm(); }}
                className="px-5 py-2.5 bg-muted text-foreground rounded-xl text-sm font-medium hover:bg-muted/80 transition-all">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="h-20 bg-muted rounded-2xl animate-pulse" />)}
        </div>
      ) : meds?.length === 0 ? (
        <div className="card-elevated py-20 flex flex-col items-center text-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
            <Pill className="w-7 h-7 text-muted-foreground/50" />
          </div>
          <div>
            <p className="font-semibold text-foreground">No medications yet</p>
            <p className="text-sm text-muted-foreground mt-1">Add your first medication to get started</p>
          </div>
          <button onClick={() => setShowForm(true)}
            className="mt-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-all">
            Add Medication
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {active.length > 0 && (
            <div>
              <p className="section-title mb-3">Active</p>
              <div className="space-y-2">
                {active.map(m => {
                  const s = TYPE_STYLES[m.type] ?? TYPE_STYLES.oral;
                  const justLogged = loggedIds.has(m.id);
                  return (
                    <div key={m.id} className="card-elevated px-4 py-4 flex items-center gap-4 group">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-lg shrink-0 ${s.bg}`}>
                        {TYPE_ICONS[m.type] ?? "💊"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-foreground text-sm">{m.name}</p>
                          <span className={`chip border ${s.border} ${s.text} ${s.bg}`}>{m.type}</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{m.dosage} · {m.frequency}</p>
                        {m.notes && <p className="text-xs text-muted-foreground/70 mt-0.5 truncate">{m.notes}</p>}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button onClick={() => logMut.mutate({ id: m.id, data: { takenAt: new Date().toISOString(), skipped: false } })}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                            justLogged
                              ? "bg-emerald-500 text-white"
                              : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
                          }`}>
                          <Check className="w-3.5 h-3.5" />
                          {justLogged ? "Logged!" : "Take"}
                        </button>
                        <button onClick={() => startEdit(m)} className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted transition-all rounded-xl">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => updateMut.mutate({ id: m.id, data: { active: false } })} title="Deactivate"
                          className="p-2 text-muted-foreground hover:text-amber-500 hover:bg-amber-500/10 transition-all rounded-xl">
                          <Circle className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => deleteMut.mutate({ id: m.id })}
                          className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all rounded-xl opacity-0 group-hover:opacity-100">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {inactive.length > 0 && (
            <div>
              <p className="section-title mb-3">Inactive</p>
              <div className="space-y-2 opacity-55">
                {inactive.map(m => (
                  <div key={m.id} className="card-elevated px-4 py-4 flex items-center gap-4 group">
                    <div className="w-11 h-11 rounded-xl bg-muted flex items-center justify-center text-lg shrink-0 grayscale">
                      {TYPE_ICONS[m.type] ?? "💊"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-foreground text-sm">{m.name}</p>
                      <p className="text-xs text-muted-foreground mt-1">{m.dosage} · {m.frequency}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button onClick={() => updateMut.mutate({ id: m.id, data: { active: true } })}
                        className="px-3 py-1.5 bg-primary/10 text-primary rounded-xl text-xs font-semibold hover:bg-primary/20 transition-all">
                        Reactivate
                      </button>
                      <button onClick={() => deleteMut.mutate({ id: m.id })}
                        className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all rounded-xl opacity-0 group-hover:opacity-100">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
