import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Polyline, Rect, Line, Defs, LinearGradient, Stop, Path, Circle } from 'react-native-svg';
import { GlucoseReading } from '@/types';
import { useColors } from '@/hooks/useColors';

interface GlucoseChartProps {
  readings: GlucoseReading[];
  days?: number;
  targetMin?: number;
  targetMax?: number;
  height?: number;
  showDots?: boolean;
}

export function GlucoseChart({
  readings,
  days = 7,
  targetMin = 70,
  targetMax = 180,
  height = 160,
  showDots = false,
}: GlucoseChartProps) {
  const colors = useColors();

  const data = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return readings
      .filter(r => new Date(r.timestamp) >= cutoff)
      .slice(-40)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }, [readings, days]);

  if (data.length < 2) {
    return (
      <View style={[styles.empty, { height, backgroundColor: colors.muted + '60', borderRadius: 12 }]}>
        <Text style={{ color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center' }}>
          {'Not enough data\nLog more readings to see trends'}
        </Text>
      </View>
    );
  }

  const svgWidth = 340;
  const padding = { top: 20, bottom: 28, left: 4, right: 4 };
  const chartW = svgWidth - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const values = data.map(r => r.value);
  const minVal = Math.min(...values, targetMin - 20);
  const maxVal = Math.max(...values, targetMax + 20);
  const range = maxVal - minVal || 1;

  const toX = (i: number) => padding.left + (i / (data.length - 1)) * chartW;
  const toY = (v: number) => padding.top + chartH - ((v - minVal) / range) * chartH;

  const points = data.map((r, i) => `${toX(i)},${toY(r.value)}`).join(' ');

  // Build fill path for gradient area
  const areaPoints = [
    `${padding.left},${padding.top + chartH}`,
    ...data.map((r, i) => `${toX(i)},${toY(r.value)}`),
    `${padding.left + chartW},${padding.top + chartH}`,
  ].join(' ');

  const bandTop = toY(targetMax);
  const bandH = Math.max(0, toY(targetMin) - bandTop);

  // Get last point for highlight dot
  const lastIdx = data.length - 1;
  const lastX = toX(lastIdx);
  const lastY = toY(data[lastIdx].value);
  const lastValue = data[lastIdx].value;
  const lastInRange = lastValue >= targetMin && lastValue <= targetMax;
  const dotColor = lastInRange ? colors.success : lastValue < targetMin ? colors.warning : colors.danger;

  // X-axis labels — show first and last
  const firstDate = new Date(data[0].timestamp);
  const lastDate = new Date(data[lastIdx].timestamp);
  const fmt = (d: Date) => d.toLocaleDateString('en', { month: 'short', day: 'numeric' });

  return (
    <View>
      <Svg width="100%" height={height} viewBox={`0 0 ${svgWidth} ${height}`}>
        <Defs>
          <LinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.primary} stopOpacity={0.18} />
            <Stop offset="100%" stopColor={colors.primary} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor={colors.primary} stopOpacity={0.6} />
            <Stop offset="100%" stopColor={colors.primary} stopOpacity={1} />
          </LinearGradient>
        </Defs>

        {/* Target zone */}
        <Rect
          x={padding.left} y={bandTop}
          width={chartW} height={bandH}
          fill={colors.success} opacity={0.08}
          rx={2}
        />

        {/* Target lines */}
        <Line
          x1={padding.left} y1={toY(targetMin)}
          x2={padding.left + chartW} y2={toY(targetMin)}
          stroke={colors.success} strokeWidth={1}
          strokeDasharray="5,4" opacity={0.4}
        />
        <Line
          x1={padding.left} y1={toY(targetMax)}
          x2={padding.left + chartW} y2={toY(targetMax)}
          stroke={colors.success} strokeWidth={1}
          strokeDasharray="5,4" opacity={0.4}
        />

        {/* Area fill */}
        <Polyline
          points={areaPoints}
          fill="url(#areaGrad)"
          stroke="none"
        />

        {/* Line */}
        <Polyline
          points={points}
          fill="none"
          stroke={colors.primary}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data dots (optional) */}
        {showDots && data.map((r, i) => {
          const inRange = r.value >= targetMin && r.value <= targetMax;
          const dc = inRange ? colors.success : r.value < targetMin ? colors.warning : colors.danger;
          return (
            <Circle key={i} cx={toX(i)} cy={toY(r.value)} r={3}
              fill={dc} stroke={colors.card} strokeWidth={1.5} />
          );
        })}

        {/* Last value highlight dot */}
        <Circle cx={lastX} cy={lastY} r={5} fill={dotColor} stroke={colors.card} strokeWidth={2} />
        <Circle cx={lastX} cy={lastY} r={10} fill={dotColor} opacity={0.15} />
      </Svg>

      {/* X-axis labels */}
      <View style={styles.labelsRow}>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>{fmt(firstDate)}</Text>
        <View style={styles.centerLegend}>
          <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
          <Text style={[styles.label, { color: colors.success }]}>
            {targetMin}–{targetMax} mg/dL
          </Text>
        </View>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>{fmt(lastDate)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginTop: 4,
  },
  centerLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
    letterSpacing: 0.2,
  },
});
