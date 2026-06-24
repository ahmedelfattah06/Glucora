import {
  useGetInsights, useGetTimeInRange, useGetDashboardSummary, useGetGlucoseReadings
} from "@workspace/api-client-react";
import { Brain, AlertTriangle, CheckCircle2, TrendingUp, Droplets, Zap, ArrowUpRight } from "lucide-react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, ReferenceLine
} from "recharts";

const TIR_COLORS = {
  inRange: "#10b981",
  low: "#f59e0b",
  veryLow: "#dc2626",
  high: "#f97316",
  veryHigh: "#ef4444",
};

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-card-border rounded-xl px-3 py-2 shadow-xl text-xs">
      <p className="font-bold text-foreground">{payload[0].value} <span className="font-normal text-muted-foreground">mg/dL</span></p>
    </div>
  );
};

export default function InsightsPage() {
  const { data: insights, isLoading: insLoading } = useGetInsights();
  const { data: tir7 } = useGetTimeInRange({ days: 7 });
  const { data: tir30 } = useGetTimeInRange({ days: 30 });
  const { data: summary } = useGetDashboardSummary();
  const { data: readings } = useGetGlucoseReadings({ days: 30 });

  const scoreColor = !summary ? "#94a3b8"
    : summary.healthScore >= 80 ? "#10b981"
    : summary.healthScore >= 60 ? "#f59e0b" : "#ef4444";

  const scoreLabel = !summary ? "No data"
    : summary.healthScore >= 80 ? "Excellent"
    : summary.healthScore >= 60 ? "Good"
    : "Needs Attention";

  const tirPieData = tir7 ? [
    { name: "In Range", value: tir7.inRange, color: TIR_COLORS.inRange },
    { name: "Low", value: tir7.low, color: TIR_COLORS.low },
    { name: "Very Low", value: tir7.veryLow, color: TIR_COLORS.veryLow },
    { name: "High", value: tir7.high, color: TIR_COLORS.high },
    { name: "Very High", value: tir7.veryHigh, color: TIR_COLORS.veryHigh },
  ].filter(d => d.value > 0) : [];

  const tirBarData = tir30 ? [
    { label: "In Range", value: tir30.inRange, color: TIR_COLORS.inRange },
    { label: "High", value: tir30.high, color: TIR_COLORS.high },
    { label: "Very High", value: tir30.veryHigh, color: TIR_COLORS.veryHigh },
    { label: "Low", value: tir30.low, color: TIR_COLORS.low },
    { label: "Very Low", value: tir30.veryLow, color: TIR_COLORS.veryLow },
  ] : [];

  const glReadingsChart = readings?.slice(0, 30).reverse().map(r => ({
    value: r.value,
    time: new Date(r.timestamp).toLocaleDateString("en", { month: "short", day: "numeric" }),
  })) ?? [];

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="page-header">Insights</h1>
        <p className="text-sm text-muted-foreground mt-1">AI-powered analysis of your diabetes management</p>
      </div>

      {/* Health Score + Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card-elevated p-6 flex flex-col items-center gap-3 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(ellipse at center, ${scoreColor}12 0%, transparent 70%)` }} />
          <p className="text-xs font-semibold text-muted-foreground/70 tracking-widest uppercase">Overall Score</p>
          <div className="relative">
            <svg viewBox="0 0 110 110" className="w-28 h-28 -rotate-90">
              <circle cx="55" cy="55" r="46" fill="none" stroke="hsl(var(--muted))" strokeWidth="10" />
              <circle cx="55" cy="55" r="46" fill="none" stroke={scoreColor} strokeWidth="10" strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 46}`}
                strokeDashoffset={`${2 * Math.PI * 46 * (1 - (summary?.healthScore ?? 0) / 100)}`} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center rotate-90">
              <span className="text-3xl font-bold tracking-tight" style={{ color: scoreColor, letterSpacing: "-0.04em" }}>{summary?.healthScore ?? "--"}</span>
              <span className="text-xs text-muted-foreground">/100</span>
            </div>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full" style={{ backgroundColor: `${scoreColor}15`, color: scoreColor }}>
            {scoreLabel}
          </span>
        </div>

        <div className="md:col-span-3 grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            { label: "7-Day TIR", value: `${tir7?.inRange ?? "--"}%`, sub: "In target range", color: tir7 && tir7.inRange >= 70 ? "#10b981" : "#f59e0b", icon: Droplets },
            { label: "30-Day TIR", value: `${tir30?.inRange ?? "--"}%`, sub: "Past 30 days", color: tir30 && tir30.inRange >= 70 ? "#10b981" : "#f59e0b", icon: TrendingUp },
            { label: "HbA1c Est.", value: summary?.hba1cEstimate ? `${summary.hba1cEstimate}%` : "--", sub: "3-month est.", color: summary?.hba1cEstimate && summary.hba1cEstimate < 7 ? "#10b981" : "#f97316", icon: Brain },
            { label: "Weekly Avg", value: summary?.weekAvgGlucose ? `${summary.weekAvgGlucose}` : "--", sub: "mg/dL average", color: "hsl(var(--primary))", icon: Droplets },
            { label: "Readings Today", value: summary?.todayReadings ?? 0, sub: "Logged today", color: "hsl(var(--foreground))", icon: Droplets },
            { label: "Med Adherence", value: `${summary?.adherenceRate ?? 0}%`, sub: "Medications", color: summary?.adherenceRate && summary.adherenceRate >= 80 ? "#10b981" : "#f97316", icon: Zap },
          ].map(stat => (
            <div key={stat.label} className="stat-card">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${stat.color}15` }}>
                  <stat.icon className="w-3 h-3" style={{ color: stat.color }} />
                </div>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
              <p className="text-2xl font-bold tracking-tight" style={{ color: stat.color, letterSpacing: "-0.03em" }}>{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{stat.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* TIR Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card-elevated p-5">
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-foreground">Time In Range — 7 Days</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Glucose distribution</p>
          </div>
          {tirPieData.length > 0 ? (
            <div className="flex items-center gap-6">
              <div className="relative">
                <ResponsiveContainer width={130} height={130}>
                  <PieChart>
                    <Pie data={tirPieData} cx="50%" cy="50%" innerRadius={38} outerRadius={60} dataKey="value" paddingAngle={2}>
                      {tirPieData.map((d, i) => <Cell key={i} fill={d.color} strokeWidth={0} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xl font-bold" style={{ color: TIR_COLORS.inRange }}>{tir7?.inRange ?? 0}%</span>
                </div>
              </div>
              <div className="space-y-2 flex-1">
                {tirPieData.map(d => (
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
            <div className="flex items-center justify-center h-36 text-muted-foreground text-sm">Not enough data</div>
          )}
        </div>

        <div className="card-elevated p-5">
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-foreground">30-Day Breakdown</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Range distribution</p>
          </div>
          {tirBarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={tirBarData} layout="vertical" margin={{ left: 0, right: 8, top: 0, bottom: 0 }}>
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="label" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} width={58} tickLine={false} axisLine={false} />
                <Tooltip formatter={(v: number) => [`${v}%`]} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 11 }} />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                  {tirBarData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-36 text-muted-foreground text-sm">Not enough data</div>
          )}
        </div>
      </div>

      {/* Glucose Trend */}
      {glReadingsChart.length > 0 && (
        <div className="card-elevated p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Glucose Readings — 30 Days</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{glReadingsChart.length} data points</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5"><div className="w-5 h-0.5 bg-amber-500/70 rounded" style={{ borderTop: "2px dashed" }} /><span className="text-xs text-muted-foreground">Low (70)</span></div>
              <div className="flex items-center gap-1.5"><div className="w-5 h-0.5 bg-destructive/70 rounded" /><span className="text-xs text-muted-foreground">High (180)</span></div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={glReadingsChart} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} interval="preserveStartEnd" tickLine={false} axisLine={false} />
              <YAxis domain={[40, 320]} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={70} stroke={TIR_COLORS.low} strokeDasharray="4 4" opacity={0.6} />
              <ReferenceLine y={180} stroke={TIR_COLORS.high} strokeDasharray="4 4" opacity={0.6} />
              <Line type="monotone" dataKey="value" stroke="hsl(226 100% 62%)" strokeWidth={2} dot={{ r: 2, fill: "hsl(226 100% 62%)", strokeWidth: 0 }}
                activeDot={{ r: 4, stroke: "hsl(var(--background))", strokeWidth: 2 }} name="mg/dL" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* AI Insights */}
      <div className="card-elevated p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-accent/15 flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 text-accent" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">AI Insights</h3>
              <p className="text-xs text-muted-foreground">Personalized analysis</p>
            </div>
          </div>
          {insights && insights.length > 0 && (
            <span className="chip bg-accent/8 text-accent border-accent/15">{insights.length} insights</span>
          )}
        </div>

        {insLoading ? (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        ) : !insights || insights.length === 0 ? (
          <div className="text-center py-12">
            <Brain className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
            <p className="font-medium text-muted-foreground">Log more readings to unlock insights</p>
            <p className="text-sm text-muted-foreground/60 mt-1">At least 5 glucose readings are needed for AI analysis</p>
          </div>
        ) : (
          <div className="space-y-3">
            {insights.map(ins => (
              <div key={ins.id} className={`p-4 rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 group ${
                ins.type === "warning"
                  ? "border-destructive/20 bg-destructive/5 hover:border-destructive/30"
                  : ins.type === "positive"
                  ? "border-emerald-500/20 bg-emerald-500/5 hover:border-emerald-500/30"
                  : "border-accent/15 bg-accent/5 hover:border-accent/25"
              }`}>
                <div className="flex items-start gap-3">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                    ins.type === "warning" ? "bg-destructive/15" : ins.type === "positive" ? "bg-emerald-500/15" : "bg-accent/15"
                  }`}>
                    {ins.type === "warning"
                      ? <AlertTriangle className="w-3.5 h-3.5 text-destructive" />
                      : ins.type === "positive"
                      ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      : <Brain className="w-3.5 h-3.5 text-accent" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="text-sm font-semibold text-foreground">{ins.title}</p>
                      <span className="chip shrink-0 bg-primary/8 text-primary border-primary/15">{ins.confidence}% confident</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed mb-2">{ins.explanation}</p>
                    <p className="text-xs font-semibold text-primary flex items-center gap-1">
                      <ArrowUpRight className="w-3 h-3" /> {ins.action}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
