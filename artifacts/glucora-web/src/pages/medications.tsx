import { useState } from "react";
import {
  useGetMedications, useCreateMedication, useUpdateMedication, useDeleteMedication,
  useLogMedication, getGetMedicationsQueryKey, getGetDashboardSummaryQueryKey
} from "@workspace/api-client-react";
import { Plus, Pill, Trash2, Check, X, Edit2 } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

const MED_TYPES = ["oral", "insulin", "injectable", "supplement"];
const FREQ = ["once daily", "twice daily", "three times daily", "as needed", "weekly"];

export default function MedicationsPage() {
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", dosage: "", frequency: "once daily", type: "oral", notes: "" });

  const { data: meds, isLoading } = useGetMedications();
  const invalidate = () => [getGetMedicationsQueryKey(), getGetDashboardSummaryQueryKey()].forEach(k => queryClient.invalidateQueries({ queryKey: k }));

  const createMut = useCreateMedication({ mutation: { onSuccess: () => { invalidate(); setShowForm(false); resetForm(); } } });
  const updateMut = useUpdateMedication({ mutation: { onSuccess: () => { invalidate(); setEditId(null); resetForm(); } } });
  const deleteMut = useDeleteMedication({ mutation: { onSuccess: invalidate } });
  const logMut = useLogMedication({ mutation: { onSuccess: invalidate } });

  function resetForm() { setForm({ name: "", dosage: "", frequency: "once daily", type: "oral", notes: "" }); }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (editId !== null) {
      updateMut.mutate({ id: editId, data: form });
    } else {
      createMut.mutate({ data: form });
    }
  }

  function startEdit(m: NonNullable<typeof meds>[0]) {
    setEditId(m.id);
    setForm({ name: m.name, dosage: m.dosage, frequency: m.frequency, type: m.type, notes: m.notes ?? "" });
    setShowForm(true);
  }

  function logDose(id: number) {
    logMut.mutate({ id, data: { takenAt: new Date().toISOString(), skipped: false } });
  }

  const active = meds?.filter(m => m.active) ?? [];
  const inactive = meds?.filter(m => !m.active) ?? [];

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Medications</h1>
          <p className="text-sm text-muted-foreground">{active.length} active</p>
        </div>
        <button onClick={() => { setShowForm(!showForm); setEditId(null); resetForm(); }}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition">
          <Plus className="w-4 h-4" /> Add Medication
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-card border border-card-border rounded-xl p-5 space-y-4">
          <h3 className="font-semibold text-foreground">{editId ? "Edit Medication" : "New Medication"}</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Name</label>
              <input required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Metformin"
                className="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Dosage</label>
              <input required value={form.dosage} onChange={e => setForm(p => ({ ...p, dosage: e.target.value }))} placeholder="e.g. 500mg"
                className="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Frequency</label>
              <select value={form.frequency} onChange={e => setForm(p => ({ ...p, frequency: e.target.value }))}
                className="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                {FREQ.map(f => <option key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Type</label>
              <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}
                className="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                {MED_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Notes (optional)</label>
            <input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="Any notes"
              className="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={createMut.isPending || updateMut.isPending}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition disabled:opacity-50">
              {createMut.isPending || updateMut.isPending ? "Saving..." : editId ? "Save Changes" : "Add Medication"}
            </button>
            <button type="button" onClick={() => { setShowForm(false); setEditId(null); resetForm(); }}
              className="px-4 py-2 bg-muted text-foreground rounded-lg text-sm font-medium hover:opacity-90 transition">
              Cancel
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
      ) : meds?.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Pill className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="font-medium">No medications yet</p>
          <p className="text-sm">Add your first medication above</p>
        </div>
      ) : (
        <div className="space-y-4">
          {active.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Active</h2>
              <div className="space-y-2">
                {active.map(m => (
                  <div key={m.id} className="bg-card border border-card-border rounded-xl p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Pill className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-foreground">{m.name}</p>
                      <p className="text-xs text-muted-foreground">{m.dosage} · {m.frequency} · <span className="capitalize">{m.type}</span></p>
                      {m.notes && <p className="text-xs text-muted-foreground mt-0.5 truncate">{m.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => logDose(m.id)} title="Log dose"
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 text-emerald-500 rounded-lg text-xs font-medium hover:bg-emerald-500/20 transition">
                        <Check className="w-3.5 h-3.5" /> Taken
                      </button>
                      <button onClick={() => startEdit(m)} className="p-1.5 text-muted-foreground hover:text-foreground transition rounded">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => updateMut.mutate({ id: m.id, data: { active: false } })} title="Deactivate"
                        className="p-1.5 text-muted-foreground hover:text-orange-500 transition rounded">
                        <X className="w-4 h-4" />
                      </button>
                      <button onClick={() => deleteMut.mutate({ id: m.id })} className="p-1.5 text-muted-foreground hover:text-destructive transition rounded">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {inactive.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Inactive</h2>
              <div className="space-y-2 opacity-60">
                {inactive.map(m => (
                  <div key={m.id} className="bg-card border border-card-border rounded-xl p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <Pill className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-foreground">{m.name}</p>
                      <p className="text-xs text-muted-foreground">{m.dosage} · {m.frequency}</p>
                    </div>
                    <button onClick={() => updateMut.mutate({ id: m.id, data: { active: true } })}
                      className="px-3 py-1.5 bg-primary/10 text-primary rounded-lg text-xs font-medium hover:bg-primary/20 transition">
                      Reactivate
                    </button>
                    <button onClick={() => deleteMut.mutate({ id: m.id })} className="p-1.5 text-muted-foreground hover:text-destructive transition rounded">
                      <Trash2 className="w-4 h-4" />
                    </button>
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
