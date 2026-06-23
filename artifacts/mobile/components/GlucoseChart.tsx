import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Polyline, Rect, Line } from 'react-native-svg';
import { GlucoseReading } from '@/types';
import { useColors } from '@/hooks/useColors';

interface GlucoseChartProps {
  readings: GlucoseReading[];
  days?: number;
  targetMin?: number;
  targetMax?: number;
  height?: number;
}

export function GlucoseChart({
  readings,
  days = 7,
  targetMin = 70,
  targetMax = 180,
  height = 140,
}: GlucoseChartProps) {
  const colors = useColors();

  const data = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return readings
      .filter(r => new Date(r.timestamp) >= cutoff)
      .slice(-30);
  }, [readings, days]);

  if (data.length < 2) {
    return (
      <View style={[styles.empty, { height }]}>
        <Text style={{ color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 13 }}>
          Not enough data to display chart
        </Text>
      </View>
    );
  }

  const width = 320;
  const padding = { top: 16, bottom: 24, left: 8, right: 8 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const values = data.map(r => r.value);
  const minVal = Math.min(...values, targetMin - 10);
  const maxVal = Math.max(...values, targetMax + 10);
  const range = maxVal - minVal || 1;

  const toX = (i: number) => padding.left + (i / (data.length - 1)) * chartW;
  const toY = (v: number) => padding.top + chartH - ((v - minVal) / range) * chartH;

  const points = data.map((r, i) => `${toX(i)},${toY(r.value)}`).join(' ');

  const bandTop = toY(targetMax);
  const bandH = Math.max(0, toY(targetMin) - bandTop);

  return (
    <View style={{ height }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Rect
          x={padding.left}
          y={bandTop}
          width={chartW}
          height={bandH}
          fill={colors.success}
          opacity={0.1}
        />
        <Line
          x1={padding.left}
          y1={toY(targetMin)}
          x2={padding.left + chartW}
          y2={toY(targetMin)}
          stroke={colors.success}
          strokeWidth={1}
          strokeDasharray="4,4"
          opacity={0.5}
        />
        <Line
          x1={padding.left}
          y1={toY(targetMax)}
          x2={padding.left + chartW}
          y2={toY(targetMax)}
          stroke={colors.success}
          strokeWidth={1}
          strokeDasharray="4,4"
          opacity={0.5}
        />
        <Polyline
          points={points}
          fill="none"
          stroke={colors.primary}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      <View style={styles.labels}>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>
          {days}d
        </Text>
        <Text style={[styles.label, { color: colors.success }]}>
          Target: {targetMin}–{targetMax}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    marginTop: 4,
  },
  label: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
  },
});
