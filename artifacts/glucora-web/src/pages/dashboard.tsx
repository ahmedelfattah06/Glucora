import { useGetDashboardSummary, useGetTimeInRange, useGetInsights, useGetGlucoseReadings } from "@workspace/api-client-react";
import { Activity, Droplets, Pill, TrendingUp, Brain, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, Tooltip, CartesianGrid
} from "recharts";

function StatCard({ icon: Icon, label, value, sub, color = "text-primary" }: {
  icon: React.ElementType; label: string; value: string | number; sub?: string; color?: string;
}) {
  return (
    <div className="bg-card border border-card-border rounded-xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <Icon className={`w-4 h-4 ${color}`} />
        <span className="text-sm text-muted-foreground">{label}</span>
      </div>
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  );
}

const RADIAN = Math.PI / 180;

function getGlucoseColor(value: number | null | undefined, min = 70, max = 180) {
  if (!value) return "text-muted-foreground";
  if (value < min) return "text-yellow-500";
  if (value > max) return "text-destructive";
  return "text-emerald-500";
}

export default function DashboardPage() {
  const { data: summary, isLoading } = useGetDashboardSummary();
  const { data: tir } = useGetTimeInRange({ days: 7 });
  const { data: insights } = useGetInsights();
  const { data: readings } = useGetGlucoseReadings({ days: 7 });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const tirData = tir ? [
    { name: "In Range", value: tir.inRange, color: "#10b981" },
    { name: "High", value: tir.high, color: "#f97316" },
    { name: "Very High", value: tir.veryHigh, color: "#ef4444" },
    { name: "Low", value: tir.low, color: "#eab308" },
    { name: "Very Low", value: tir.veryLow, color: "#dc2626" },
  ].filter(d => d.value > 0) : [];

  const scoreColor = !summary ? "#6b7280"
    : summary.healthScore >= 80 ? "#10b981"
    : summary.healthScore >= 60 ? "#f59e0b"
    : "#ef4444";

  const glucoseChartData = readings?.slice(0, 20).reverse().map((r, i) => ({
    time: new Date(r.timestamp).toLocaleDateString("en", { month: "short", day: "numeric" }),
    value: r.value,
    i,
  })) ?? [];

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Your health overview at a glance</p>
      </div>

      {/* Health Score + Last Reading */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-1 bg-card border border-card-border rounded-xl p-5 flex flex-col items-center justify-center gap-2">
          <p className="text-sm text-muted-foreground">Health Score</p>
          <div className="relative w-28 h-28">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle cx="50" cy="50" r="40" fill="none" stroke="hsl(var(--muted))" strokeWidth="10" />
              <circle
                cx="50" cy="50" r="40" fill="none"
                stroke={scoreColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 40}`}
                strokeDashoffset={`${2 * Math.PI * 40 * (1 - (summary?.healthScore ?? 0) / 100)}`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold" style={{ color: scoreColor }}>{summary?.healthScore ?? "--"}</span>
              <span className="text-xs text-muted-foreground">/100</span>
            </div>
          </div>
          <p className="text-xs font-medium" style={{ color: scoreColor }}>
            {!summary ? "No data" : summary.healthScore >= 80 ? "Excellent" : summary.healthScore >= 60 ? "Good" : "Needs Attention"}
          </p>
        </div>

        <div className="md:col-span-2 grid grid-cols-2 gap-4">
          <StatCard
            icon={Droplets}
            label="Last Glucose"
            value={summary?.lastGlucose ? `${summary.lastGlucose} mg/dL` : "--"}
            sub={summary?.lastGlucoseContext?.replace("_", " ") ?? "No readings"}
            color={getGlucoseColor(summary?.lastGlucose)}
          />
          <StatCard icon={TrendingUp} label="Weekly Average" value={summary?.weekAvgGlucose ? `${summary.weekAvgGlucose} mg/dL` : "--"} sub="Past 7 days" />
          <StatCard icon={Activity} label="Time In Range" value={`${summary?.timeInRange ?? 0}%`} sub="Target: >70%" color={summary && summary.timeInRange >= 70 ? "text-emerald-500" : "text-yellow-500"} />
          <StatCard icon={Pill} label="Adherence" value={`${summary?.adherenceRate ?? 0}%`} sub="Medications taken" color={summary && summary.adherenceRate >= 80 ? "text-emerald-500" : "text-orange-500"} />
        </div>
      </div>

      {/* HbA1c + Readings Today */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Brain} label="HbA1c Est." value={summary?.hba1cEstimate ? `${summary.hba1cEstimate}%` : "--"} sub="Estimated" color={summary?.hba1cEstimate && summary.hba1cEstimate < 7 ? "text-emerald-500" : "text-orange-500"} />
        <StatCard icon={Droplets} label="Readings Today" value={summary?.todayReadings ?? 0} sub="Logged today" />
        <StatCard icon={Pill} label="Active Meds" value={summary?.activeMedications ?? 0} sub="Current medications" />
        <StatCard icon={Clock} label="Last Logged" value={summary?.lastGlucoseTime ? new Date(summary.lastGlucoseTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--"} sub="Most recent" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* TIR Pie */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h3 className="font-semibold text-foreground mb-4">Time In Range (7 days)</h3>
          {tirData.length > 0 ? (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width={140} height={140}>
                <PieChart>
                  <Pie data={tirData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value" paddingAngle={2}>
                    {tirData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 flex-1">
                {tirData.map(d => (
                  <div key={d.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                      <span className="text-muted-foreground">{d.name}</span>
                    </div>
                    <span className="font-semibold text-foreground">{d.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-36 text-muted-foreground text-sm">No data yet</div>
          )}
        </div>

        {/* Glucose trend */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h3 className="font-semibold text-foreground mb-4">Glucose Trend (7 days)</h3>
          {glucoseChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={140}>
              <AreaChart data={glucoseChartData}>
                <defs>
                  <linearGradient id="gGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(217 91% 60%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(217 91% 60%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis domain={[50, 300]} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: "hsl(var(--foreground))" }}
                />
                <Area type="monotone" dataKey="value" stroke="hsl(217 91% 60%)" fill="url(#gGrad)" strokeWidth={2} dot={false} name="mg/dL" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-36 text-muted-foreground text-sm">No readings yet</div>
          )}
        </div>
      </div>

      {/* Insights */}
      {insights && insights.length > 0 && (
        <div className="bg-card border border-card-border rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Brain className="w-4 h-4 text-accent" />
            <h3 className="font-semibold text-foreground">AI Insights</h3>
          </div>
          <div className="space-y-3">
            {insights.map(ins => (
              <div key={ins.id} className={`flex gap-3 p-3 rounded-lg border ${
                ins.type === "warning" ? "border-destructive/30 bg-destructive/5"
                : ins.type === "positive" ? "border-emerald-500/30 bg-emerald-500/5"
                : "border-border bg-muted/30"
              }`}>
                {ins.type === "warning" ? <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                  : ins.type === "positive" ? <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  : <Brain className="w-4 h-4 text-accent shrink-0 mt-0.5" />}
                <div>
                  <p className="text-sm font-semibold text-foreground">{ins.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{ins.explanation}</p>
                  <p className="text-xs font-medium text-primary mt-1">→ {ins.action}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
