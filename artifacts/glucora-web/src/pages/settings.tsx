import { useState, useEffect } from "react";
import { useGetMe, useUpdateMe, getGetMeQueryKey, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Settings, User, Target } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

const DIABETES_TYPES = ["type1", "type2", "gestational", "prediabetes", "other"];

function Field({ label, value, onChange, type = "text", placeholder }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground mb-1">{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full px-3 py-2.5 bg-background border border-input rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
    </div>
  );
}

export default function SettingsPage() {
  const { data: user, isLoading } = useGetMe();
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    name: "", diabetesType: "type2", targetMin: "70", targetMax: "180", age: "", weight: "", height: ""
  });

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name ?? "",
        diabetesType: user.diabetesType ?? "type2",
        targetMin: String(user.targetMin ?? 70),
        targetMax: String(user.targetMax ?? 180),
        age: user.age != null ? String(user.age) : "",
        weight: user.weight != null ? String(user.weight) : "",
        height: user.height != null ? String(user.height) : "",
      });
    }
  }, [user]);

  const updateMut = useUpdateMe({
    mutation: {
      onSuccess() {
        [getGetMeQueryKey(), getGetDashboardSummaryQueryKey()].forEach(k => queryClient.invalidateQueries({ queryKey: k }));
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      },
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateMut.mutate({
      data: {
        name: form.name,
        diabetesType: form.diabetesType,
        targetMin: parseInt(form.targetMin) || 70,
        targetMax: parseInt(form.targetMax) || 180,
        age: form.age ? parseInt(form.age) : undefined,
        weight: form.weight ? parseFloat(form.weight) : undefined,
        height: form.height ? parseFloat(form.height) : undefined,
      },
    });
  }

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your profile and preferences</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Profile */}
        <div className="bg-card border border-card-border rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <User className="w-4 h-4 text-primary" />
            <h2 className="font-semibold text-foreground">Personal Information</h2>
          </div>
          <Field label="Full Name" value={form.name} onChange={v => setForm(p => ({ ...p, name: v }))} placeholder="Your name" />
          <div className="grid grid-cols-2 gap-4">
            <Field label="Age" value={form.age} onChange={v => setForm(p => ({ ...p, age: v }))} type="number" placeholder="Years" />
            <Field label="Weight (kg)" value={form.weight} onChange={v => setForm(p => ({ ...p, weight: v }))} type="number" placeholder="kg" />
          </div>
          <Field label="Height (cm)" value={form.height} onChange={v => setForm(p => ({ ...p, height: v }))} type="number" placeholder="cm" />

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Diabetes Type</label>
            <div className="flex flex-wrap gap-2">
              {DIABETES_TYPES.map(t => (
                <button key={t} type="button" onClick={() => setForm(p => ({ ...p, diabetesType: t }))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition capitalize ${
                    form.diabetesType === t ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary"
                  }`}>
                  {t === "type1" ? "Type 1" : t === "type2" ? "Type 2" : t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Target Range */}
        <div className="bg-card border border-card-border rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Target className="w-4 h-4 text-accent" />
            <h2 className="font-semibold text-foreground">Glucose Target Range</h2>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Minimum (mg/dL)" value={form.targetMin} onChange={v => setForm(p => ({ ...p, targetMin: v }))} type="number" placeholder="70" />
            <Field label="Maximum (mg/dL)" value={form.targetMax} onChange={v => setForm(p => ({ ...p, targetMax: v }))} type="number" placeholder="180" />
          </div>
          <div className="flex items-center gap-3 p-3 bg-primary/5 border border-primary/20 rounded-lg">
            <Target className="w-4 h-4 text-primary shrink-0" />
            <p className="text-xs text-muted-foreground">
              Target range: <span className="font-medium text-foreground">{form.targetMin}–{form.targetMax} mg/dL</span>.
              The recommended range for most people is 70–180 mg/dL.
            </p>
          </div>
        </div>

        {/* Account info */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Settings className="w-4 h-4 text-muted-foreground" />
            <h2 className="font-semibold text-foreground">Account</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-sm font-bold text-primary">{user?.name?.charAt(0).toUpperCase() ?? "?"}</span>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">{user?.name}</p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </div>
          </div>
        </div>

        <button type="submit" disabled={updateMut.isPending}
          className={`w-full py-3 rounded-xl font-semibold text-sm transition ${
            saved ? "bg-emerald-500 text-white" : "bg-primary text-primary-foreground hover:opacity-90"
          } disabled:opacity-50`}>
          {updateMut.isPending ? "Saving..." : saved ? "Saved!" : "Save Changes"}
        </button>
      </form>
    </div>
  );
}
