import {
  useGetInsights, useGetTimeInRange, useGetDashboardSummary, useGetGlucoseReadings
} from "@workspace/api-client-react";
import { Brain, AlertTriangle, CheckCircle2, TrendingUp, Droplets } from "lucide-react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, ReferenceLine
} from "recharts";

const TIR_COLORS = {
  inRange: "#10b981",
  low: "#eab308",
  veryLow: "#dc2626",
  high: "#f97316",
  veryHigh: "#ef4444",
};

export default function InsightsPage() {
  const { data: insights, isLoading: insLoading } = useGetInsights();
  const { data: tir7 } = useGetTimeInRange({ days: 7 });
  const { data: tir30 } = useGetTimeInRange({ days: 30 });
  const { data: summary } = useGetDashboardSummary();
  const { data: readings } = useGetGlucoseReadings({ days: 30 });

  const scoreColor = !summary ? "#6b7280"
    : summary.healthScore >= 80 ? "#10b981"
    : summary.healthScore >= 60 ? "#f59e0b" : "#ef4444";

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

  const glReadingsChart = readings?.slice(0, 30).reverse().map((r, i) => ({
    i,
    value: r.value,
    time: new Date(r.timestamp).toLocaleDateString("en", { month: "short", day: "numeric" }),
  })) ?? [];

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Insights</h1>
        <p className="text-sm text-muted-foreground">AI-powered analysis of your diabetes management</p>
      </div>

      {/* Health Score */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card border border-card-border rounded-xl p-6 flex flex-col items-center gap-3">
          <p className="text-sm font-medium text-muted-foreground">Overall Health Score</p>
          <div className="relative w-32 h-32">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle cx="50" cy="50" r="42" fill="none" stroke="hsl(var(--muted))" strokeWidth="10" />
              <circle cx="50" cy="50" r="42" fill="none" stroke={scoreColor} strokeWidth="10" strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 42}`}
                strokeDashoffset={`${2 * Math.PI * 42 * (1 - (summary?.healthScore ?? 0) / 100)}`} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold" style={{ color: scoreColor }}>{summary?.healthScore ?? "--"}</span>
              <span className="text-xs text-muted-foreground">/100</span>
            </div>
          </div>
          <p className="text-sm font-semibold" style={{ color: scoreColor }}>
            {!summary ? "No data" : summary.healthScore >= 80 ? "Excellent" : summary.healthScore >= 60 ? "Good" : "Needs Attention"}
          </p>
        </div>

        <div className="md:col-span-2 grid grid-cols-2 gap-4">
          {[
            { label: "Weekly TIR", value: `${tir7?.inRange ?? "--"}%`, sub: "In target range", icon: Droplets, color: tir7 && tir7.inRange >= 70 ? "#10b981" : "#f59e0b" },
            { label: "Monthly TIR", value: `${tir30?.inRange ?? "--"}%`, sub: "Past 30 days", icon: TrendingUp, color: tir30 && tir30.inRange >= 70 ? "#10b981" : "#f59e0b" },
            { label: "HbA1c Est.", value: summary?.hba1cEstimate ? `${summary.hba1cEstimate}%` : "--", sub: "Estimated", icon: Brain, color: summary?.hba1cEstimate && summary.hba1cEstimate < 7 ? "#10b981" : "#f97316" },
            { label: "Weekly Avg", value: summary?.weekAvgGlucose ? `${summary.weekAvgGlucose} mg/dL` : "--", sub: "Glucose average", icon: Droplets, color: "hsl(var(--primary))" },
          ].map(stat => (
            <div key={stat.label} className="bg-card border border-card-border rounded-xl p-4">
              <p className="text-xs text-muted-foreground mb-2">{stat.label}</p>
              <p className="text-2xl font-bold" style={{ color: stat.color }}>{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{stat.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* TIR Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h3 className="font-semibold text-foreground mb-4">Time In Range — 7 Days</h3>
          {tirPieData.length > 0 ? (
            <div className="flex items-center gap-6">
              <ResponsiveContainer width={130} height={130}>
                <PieChart>
                  <Pie data={tirPieData} cx="50%" cy="50%" innerRadius={35} outerRadius={60} dataKey="value" paddingAngle={2}>
                    {tirPieData.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 flex-1">
                {tirPieData.map(d => (
                  <div key={d.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                      <span className="text-muted-foreground">{d.name}</span>
                    </div>
                    <span className="font-bold text-foreground">{d.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <div className="flex items-center justify-center h-36 text-muted-foreground text-sm">Not enough data</div>}
        </div>

        <div className="bg-card border border-card-border rounded-xl p-5">
          <h3 className="font-semibold text-foreground mb-4">30-Day Breakdown</h3>
          {tirBarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={130}>
              <BarChart data={tirBarData} layout="vertical">
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis type="category" dataKey="label" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} width={60} />
                <Tooltip formatter={(v: number) => [`${v}%`]} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="value" radius={4}>
                  {tirBarData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="flex items-center justify-center h-36 text-muted-foreground text-sm">Not enough data</div>}
        </div>
      </div>

      {/* Glucose Trend */}
      {glReadingsChart.length > 0 && (
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h3 className="font-semibold text-foreground mb-4">Glucose Readings — 30 Days</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={glReadingsChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} interval="preserveStartEnd" />
              <YAxis domain={[40, 320]} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} formatter={(v: number) => [`${v} mg/dL`]} />
              <ReferenceLine y={70} stroke={TIR_COLORS.low} strokeDasharray="4 4" label={{ value: "70", fill: TIR_COLORS.low, fontSize: 10 }} />
              <ReferenceLine y={180} stroke={TIR_COLORS.high} strokeDasharray="4 4" label={{ value: "180", fill: TIR_COLORS.high, fontSize: 10 }} />
              <Line type="monotone" dataKey="value" stroke="hsl(217 91% 60%)" strokeWidth={2} dot={{ r: 2 }} activeDot={{ r: 4 }} name="mg/dL" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* AI Insights */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Brain className="w-5 h-5 text-accent" />
          <h3 className="font-semibold text-foreground">AI Insights</h3>
        </div>
        {insLoading ? (
          <div className="flex justify-center py-8"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
        ) : !insights || insights.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p className="text-sm">Log more readings to unlock personalized insights</p>
          </div>
        ) : (
          <div className="space-y-3">
            {insights.map(ins => (
              <div key={ins.id} className={`p-4 rounded-xl border ${
                ins.type === "warning" ? "border-destructive/30 bg-destructive/5"
                : ins.type === "positive" ? "border-emerald-500/30 bg-emerald-500/5"
                : "border-border bg-muted/30"
              }`}>
                <div className="flex items-start gap-3">
                  {ins.type === "warning" ? <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                    : ins.type === "positive" ? <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    : <Brain className="w-4 h-4 text-accent shrink-0 mt-0.5" />}
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground">{ins.title}</p>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium shrink-0">{ins.confidence}% confident</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{ins.explanation}</p>
                    <p className="text-xs font-medium text-primary mt-2">→ {ins.action}</p>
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
