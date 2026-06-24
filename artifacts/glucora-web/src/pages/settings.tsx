import { useState, useEffect } from "react";
import { useGetMe, useUpdateMe, getGetMeQueryKey, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { User, Target, Shield, CheckCircle2 } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { useTheme } from "@/components/theme-provider";

const DIABETES_TYPES = [
  { key: "type1", label: "Type 1" },
  { key: "type2", label: "Type 2" },
  { key: "gestational", label: "Gestational" },
  { key: "prediabetes", label: "Prediabetes" },
  { key: "other", label: "Other" },
] as const;

function FormField({ label, value, onChange, type = "text", placeholder, hint }: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-muted-foreground tracking-wide">{label}</label>
      <input
        type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full px-3.5 py-3 bg-background border border-input rounded-xl text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring transition-all"
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function SectionCard({ title, subtitle, icon: Icon, children }: {
  title: string; subtitle?: string; icon: React.ElementType; children: React.ReactNode;
}) {
  return (
    <div className="card-elevated p-6 space-y-5">
      <div className="flex items-center gap-3 pb-4 border-b border-border">
        <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
          <Icon className="w-4 h-4 text-primary" />
        </div>
        <div>
          <h2 className="font-semibold text-foreground text-sm">{title}</h2>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const { data: user, isLoading } = useGetMe();
  const { theme, setTheme } = useTheme();
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    name: "", diabetesType: "type2", targetMin: "70", targetMax: "180",
    age: "", weight: "", height: ""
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
        setTimeout(() => setSaved(false), 2500);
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
    return (
      <div className="p-6 lg:p-8 max-w-2xl mx-auto space-y-5">
        {[...Array(3)].map((_, i) => <div key={i} className="h-48 bg-muted rounded-2xl animate-pulse" />)}
      </div>
    );
  }

  const initials = user?.name?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) ?? "?";

  return (
    <div className="p-6 lg:p-8 max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="page-header">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your profile and health preferences</p>
      </div>

      {/* Profile summary */}
      <div className="card-elevated p-5 flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-primary/15 flex items-center justify-center shrink-0">
          <span className="text-xl font-bold text-primary">{initials}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-foreground">{user?.name ?? "User"}</p>
          <p className="text-sm text-muted-foreground">{user?.email}</p>
          <div className="flex items-center gap-1.5 mt-1">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span className="text-xs text-muted-foreground capitalize">{user?.diabetesType?.replace(/(\d)/, " $1") ?? "Type 2"} · Active</span>
          </div>
        </div>
        <div className="hidden sm:flex flex-col items-end gap-1">
          <span className="text-xs text-muted-foreground">Target range</span>
          <span className="text-sm font-bold text-foreground">{form.targetMin}–{form.targetMax} <span className="font-normal text-muted-foreground">mg/dL</span></span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <SectionCard title="Personal Information" subtitle="Your basic health profile" icon={User}>
          <FormField label="Full Name" value={form.name} onChange={v => setForm(p => ({ ...p, name: v }))} placeholder="Your full name" />
          <div className="grid grid-cols-3 gap-4">
            <FormField label="Age" value={form.age} onChange={v => setForm(p => ({ ...p, age: v }))} type="number" placeholder="Years" />
            <FormField label="Weight (kg)" value={form.weight} onChange={v => setForm(p => ({ ...p, weight: v }))} type="number" placeholder="kg" />
            <FormField label="Height (cm)" value={form.height} onChange={v => setForm(p => ({ ...p, height: v }))} type="number" placeholder="cm" />
          </div>
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-muted-foreground tracking-wide">Diabetes Type</label>
            <div className="flex flex-wrap gap-2">
              {DIABETES_TYPES.map(t => (
                <button key={t.key} type="button" onClick={() => setForm(p => ({ ...p, diabetesType: t.key }))}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border ${
                    form.diabetesType === t.key
                      ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20"
                      : "bg-muted border-transparent text-muted-foreground hover:text-foreground hover:border-border"
                  }`}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Glucose Target Range" subtitle="Personalize your therapeutic target zone" icon={Target}>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Minimum (mg/dL)" value={form.targetMin} onChange={v => setForm(p => ({ ...p, targetMin: v }))} type="number" placeholder="70" />
            <FormField label="Maximum (mg/dL)" value={form.targetMax} onChange={v => setForm(p => ({ ...p, targetMax: v }))} type="number" placeholder="180" />
          </div>
          {/* Visual range */}
          <div className="p-4 bg-primary/5 border border-primary/15 rounded-xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-muted-foreground">Target Range Visualization</span>
              <span className="text-xs font-bold text-primary">{form.targetMin}–{form.targetMax} mg/dL</span>
            </div>
            <div className="relative h-3 bg-muted rounded-full overflow-hidden">
              <div className="absolute inset-y-0 bg-destructive/40 rounded-full" style={{ left: 0, width: "10%" }} />
              <div className="absolute inset-y-0 bg-emerald-500/60 rounded-full" style={{ left: "10%", width: "45%" }} />
              <div className="absolute inset-y-0 bg-amber-500/40 rounded-full" style={{ left: "55%", right: 0 }} />
            </div>
            <div className="flex justify-between mt-1.5 text-xs text-muted-foreground">
              <span>0</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">Target zone</span>
              <span>400</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            The ADA recommends a target range of <strong className="text-foreground">70–180 mg/dL</strong> for most adults with diabetes.
            Consult your healthcare provider to personalize this range.
          </p>
        </SectionCard>

        <SectionCard title="Appearance" subtitle="Theme and display preferences" icon={Shield}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Color Theme</p>
              <p className="text-xs text-muted-foreground mt-0.5">Choose your preferred appearance</p>
            </div>
            <div className="flex gap-2">
              {(["light", "dark", "system"] as const).map(t => (
                <button key={t} type="button" onClick={() => setTheme(t)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize transition-all border ${
                    theme === t
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted border-transparent text-muted-foreground hover:text-foreground"
                  }`}>
                  {t}
                </button>
              ))}
            </div>
          </div>
        </SectionCard>

        <button
          type="submit"
          disabled={updateMut.isPending}
          className={`w-full py-3.5 rounded-2xl font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 ${
            saved
              ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/30"
              : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-primary/20"
          } disabled:opacity-50`}
        >
          {updateMut.isPending ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Saving...
            </>
          ) : saved ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Saved successfully
            </>
          ) : "Save Changes"}
        </button>
      </form>

      <p className="text-xs text-center text-muted-foreground/50 pb-2">
        Glucora v2.0 · Always consult your healthcare provider before making changes to your diabetes management.
      </p>
    </div>
  );
}
