import { useGetDashboardSummary, useGetTimeInRange, useGetInsights, useGetGlucoseReadings } from "@workspace/api-client-react";
import { Activity, Droplets, Pill, TrendingUp, Brain, AlertTriangle, CheckCircle2, Clock, ArrowUpRight, Zap } from "lucide-react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, Tooltip, CartesianGrid
} from "recharts";

function LoadingSkeleton() {
  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6 animate-pulse">
      <div className="h-8 w-48 bg-muted rounded-xl" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => <div key={i} className="h-36 bg-muted rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-muted rounded-2xl" />)}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, color = "text-primary", trend }: {
  icon: React.ElementType; label: string; value: string | number; sub?: string; color?: string; trend?: "up" | "down" | "neutral";
}) {
  return (
    <div className="stat-card group">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center bg-current/10 ${color}`}>
            <Icon className="w-3.5 h-3.5" style={{ color: "currentColor" }} />
          </div>
          <span className="text-xs font-medium text-muted-foreground">{label}</span>
        </div>
        {trend && <ArrowUpRight className={`w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity ${trend === "up" ? "text-emerald-500" : "text-muted-foreground"}`} />}
      </div>
      <p className={`text-2xl font-bold tracking-tight ${color}`} style={{ letterSpacing: "-0.03em" }}>{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1.5">{sub}</p>}
    </div>
  );
}

function getGlucoseColor(value: number | null | undefined, min = 70, max = 180) {
  if (!value) return "text-muted-foreground";
  if (value < min) return "text-amber-500";
  if (value > max) return "text-destructive";
  return "text-emerald-500";
}

function ScoreRing({ score, color }: { score: number; color: string }) {
  const r = 46;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - score / 100);
  return (
    <svg viewBox="0 0 110 110" className="w-32 h-32 -rotate-90">
      <circle cx="55" cy="55" r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth="10" />
      <circle
        cx="55" cy="55" r={r} fill="none"
        stroke={color} strokeWidth="10" strokeLinecap="round"
        strokeDasharray={circ} strokeDashoffset={offset}
        style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.16, 1, 0.3, 1)" }}
      />
    </svg>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-card-border rounded-xl px-3 py-2 shadow-xl text-xs">
      <p className="text-muted-foreground mb-1">{label}</p>
      <p className="font-bold text-foreground">{payload[0].value} <span className="font-normal text-muted-foreground">mg/dL</span></p>
    </div>
  );
};

export default function DashboardPage() {
  const { data: summary, isLoading } = useGetDashboardSummary();
  const { data: tir } = useGetTimeInRange({ days: 7 });
  const { data: insights } = useGetInsights();
  const { data: readings } = useGetGlucoseReadings({ days: 7 });

  if (isLoading) return <LoadingSkeleton />;

  const tirData = tir ? [
    { name: "In Range", value: tir.inRange, color: "#10b981" },
    { name: "High", value: tir.high, color: "#f97316" },
    { name: "Very High", value: tir.veryHigh, color: "#ef4444" },
    { name: "Low", value: tir.low, color: "#f59e0b" },
    { name: "Very Low", value: tir.veryLow, color: "#dc2626" },
  ].filter(d => d.value > 0) : [];

  const scoreColor = !summary ? "#94a3b8"
    : summary.healthScore >= 80 ? "#10b981"
    : summary.healthScore >= 60 ? "#f59e0b"
    : "#ef4444";

  const scoreLabel = !summary ? "No data"
    : summary.healthScore >= 80 ? "Excellent"
    : summary.healthScore >= 60 ? "Good"
    : "Needs attention";

  const glucoseChartData = readings?.slice(0, 20).reverse().map(r => ({
    time: new Date(r.timestamp).toLocaleDateString("en", { month: "short", day: "numeric" }),
    value: r.value,
  })) ?? [];

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-7 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-muted-foreground/70 tracking-widest uppercase mb-1">{greeting}</p>
          <h1 className="page-header">Health Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {now.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-2 px-3 py-2 bg-card border border-card-border rounded-xl">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-medium text-muted-foreground">Live data</span>
        </div>
      </div>

      {/* Health Score + Stats row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Health score */}
        <div className="md:col-span-1 card-elevated p-5 flex flex-col items-center justify-center gap-2 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(ellipse at center, ${scoreColor}10 0%, transparent 70%)` }} />
          <p className="text-xs font-semibold text-muted-foreground/70 tracking-widest uppercase">Health Score</p>
          <div className="relative">
            <ScoreRing score={summary?.healthScore ?? 0} color={scoreColor} />
            <div className="absolute inset-0 flex flex-col items-center justify-center rotate-90">
              <span className="text-3xl font-bold tracking-tight" style={{ color: scoreColor, letterSpacing: "-0.04em" }}>
                {summary?.healthScore ?? "--"}
              </span>
              <span className="text-xs text-muted-foreground">/100</span>
            </div>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full" style={{ backgroundColor: `${scoreColor}15`, color: scoreColor }}>
            {scoreLabel}
          </span>
        </div>

        {/* Stats */}
        <div className="md:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-4">
          <StatCard
            icon={Droplets}
            label="Last Glucose"
            value={summary?.lastGlucose ? `${summary.lastGlucose}` : "--"}
            sub={`${summary?.lastGlucoseContext?.replace("_", " ") ?? "No readings"} · mg/dL`}
            color={getGlucoseColor(summary?.lastGlucose)}
          />
          <StatCard
            icon={TrendingUp}
            label="Weekly Average"
            value={summary?.weekAvgGlucose ? `${summary.weekAvgGlucose}` : "--"}
            sub="mg/dL · Past 7 days"
            color="text-primary"
          />
          <StatCard
            icon={Activity}
            label="Time In Range"
            value={`${summary?.timeInRange ?? 0}%`}
            sub="Target: >70%"
            color={summary && summary.timeInRange >= 70 ? "text-emerald-500" : "text-amber-500"}
          />
          <StatCard
            icon={Pill}
            label="Adherence"
            value={`${summary?.adherenceRate ?? 0}%`}
            sub="Medications taken"
            color={summary && summary.adherenceRate >= 80 ? "text-emerald-500" : "text-orange-500"}
          />
          <StatCard
            icon={Brain}
            label="HbA1c Est."
            value={summary?.hba1cEstimate ? `${summary.hba1cEstimate}%` : "--"}
            sub="3-month estimate"
            color={summary?.hba1cEstimate && summary.hba1cEstimate < 7 ? "text-emerald-500" : "text-orange-500"}
          />
          <StatCard
            icon={Clock}
            label="Last Reading"
            value={summary?.lastGlucoseTime ? new Date(summary.lastGlucoseTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--"}
            sub={summary?.todayReadings ? `${summary.todayReadings} today` : "No readings today"}
            color="text-muted-foreground"
          />
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {/* Glucose trend — wider */}
        <div className="md:col-span-3 card-elevated p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-semibold text-foreground text-sm">Glucose Trend</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Past 7 days</p>
            </div>
            <span className="chip bg-primary/8 text-primary border-primary/15">
              <Droplets className="w-3 h-3" /> Live
            </span>
          </div>
          {glucoseChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={glucoseChartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="gGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(226 100% 60%)" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="hsl(226 100% 60%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.6} />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))", fontFamily: "Inter" }} tickLine={false} axisLine={false} />
                <YAxis domain={[50, 300]} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))", fontFamily: "Inter" }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone" dataKey="value"
                  stroke="hsl(226 100% 62%)" fill="url(#gGrad)"
                  strokeWidth={2.5} dot={false}
                  activeDot={{ r: 4, fill: "hsl(226 100% 62%)", stroke: "hsl(var(--background))", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-40 text-muted-foreground gap-2">
              <Droplets className="w-8 h-8 opacity-20" />
              <p className="text-sm">No readings yet</p>
            </div>
          )}
          {/* Target range legend */}
          <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border">
            <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-emerald-500" /><span className="text-xs text-muted-foreground">In range (70–180)</span></div>
            <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-amber-500" /><span className="text-xs text-muted-foreground">Low (&lt;70)</span></div>
            <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-destructive" /><span className="text-xs text-muted-foreground">High (&gt;180)</span></div>
          </div>
        </div>

        {/* TIR Donut */}
        <div className="md:col-span-2 card-elevated p-5">
          <div className="mb-5">
            <h3 className="font-semibold text-foreground text-sm">Time In Range</h3>
            <p className="text-xs text-muted-foreground mt-0.5">7-day breakdown</p>
          </div>
          {tirData.length > 0 ? (
            <div className="flex flex-col gap-4">
              <div className="flex justify-center">
                <ResponsiveContainer width={130} height={130}>
                  <PieChart>
                    <Pie
                      data={tirData} cx="50%" cy="50%"
                      innerRadius={42} outerRadius={62}
                      dataKey="value" paddingAngle={2}
                    >
                      {tirData.map((entry, i) => <Cell key={i} fill={entry.color} strokeWidth={0} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {tirData.map(d => (
                  <div key={d.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                      <span className="text-xs text-muted-foreground">{d.name}</span>
                    </div>
                    <span className="text-xs font-bold" style={{ color: d.color }}>{d.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-36 text-muted-foreground text-sm">
              <p>No data yet</p>
            </div>
          )}
        </div>
      </div>

      {/* AI Insights */}
      {insights && insights.length > 0 && (
        <div className="card-elevated p-5">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-accent/15 flex items-center justify-center">
                <Zap className="w-3.5 h-3.5 text-accent" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground text-sm">AI Insights</h3>
                <p className="text-xs text-muted-foreground">Personalized recommendations</p>
              </div>
            </div>
            <span className="chip bg-accent/8 text-accent border-accent/15">{insights.length} insights</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {insights.slice(0, 3).map(ins => (
              <div key={ins.id} className={`p-4 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 ${
                ins.type === "warning"
                  ? "border-destructive/20 bg-destructive/5 hover:border-destructive/35"
                  : ins.type === "positive"
                  ? "border-emerald-500/20 bg-emerald-500/5 hover:border-emerald-500/35"
                  : "border-accent/15 bg-accent/5 hover:border-accent/25"
              }`}>
                <div className="flex items-start gap-2.5 mb-2">
                  {ins.type === "warning"
                    ? <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0 mt-0.5" />
                    : ins.type === "positive"
                    ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    : <Brain className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />}
                  <p className="text-xs font-semibold text-foreground leading-snug">{ins.title}</p>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed mb-2.5">{ins.explanation}</p>
                <p className="text-xs font-semibold text-primary flex items-center gap-1">
                  <ArrowUpRight className="w-3 h-3" /> {ins.action}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
