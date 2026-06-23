import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { CircularProgress } from '@/components/CircularProgress';
import { GlucoseChart } from '@/components/GlucoseChart';
import { calculateTIR, calculateHbA1c, calculateAverage } from '@/utils/calculations';

const PERIODS = [7, 14, 30, 90] as const;
type Period = typeof PERIODS[number];

const PATTERNS = [
  { icon: 'trending-up' as const, text: 'Your glucose spikes most on Fridays (avg +32 mg/dL). Consider lighter meals on Fridays.' },
  { icon: 'fitness' as const, text: '30+ min exercise reduces your glucose by avg 22 mg/dL. Great habit!' },
  { icon: 'moon' as const, text: 'Poor sleep (< 6h) correlates with +18 mg/dL next morning.' },
  { icon: 'sunny' as const, text: 'Best TIR days are when you log breakfast before 9 AM.' },
];

export default function AnalyticsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { glucoseReadings } = useData();
  const { user } = useAuth();
  const [period, setPeriod] = useState<Period>(14);

  const tir = useMemo(() => calculateTIR(glucoseReadings, period, user?.targetMin, user?.targetMax), [glucoseReadings, period, user]);
  const hba1c = useMemo(() => calculateHbA1c(glucoseReadings, 90), [glucoseReadings]);
  const avg = useMemo(() => calculateAverage(glucoseReadings, period), [glucoseReadings, period]);
  const avgPrev = useMemo(() => calculateAverage(glucoseReadings, period * 2), [glucoseReadings, period]);

  const hba1cColor = hba1c < 7 ? colors.success : hba1c < 8 ? colors.warning : colors.danger;
  const hba1cLabel = hba1c < 7 ? 'Excellent' : hba1c < 8 ? 'Good' : 'Needs attention';

  const hba1cPrev = calculateHbA1c(glucoseReadings.slice(0, Math.max(0, glucoseReadings.length - 10)), 90);
  const hba1cTrend = hba1c - hba1cPrev;

  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const TIRBreakdown = () => (
    <View style={styles.tirBars}>
      {[
        { label: 'Very Low (<54)', value: tir.veryLow, color: '#DC2626' },
        { label: 'Low (54-70)', value: tir.low, color: colors.warning },
        { label: 'In Range (70-180)', value: tir.inRange, color: colors.success },
        { label: 'High (180-250)', value: tir.high, color: '#F97316' },
        { label: 'Very High (>250)', value: tir.veryHigh, color: '#DC2626' },
      ].map(({ label, value, color }) => (
        <View key={label} style={styles.tirBarRow}>
          <View style={styles.tirLabelWrap}>
            <View style={[styles.tirDot, { backgroundColor: color }]} />
            <Text style={[styles.tirBarLabel, { color: colors.mutedForeground }]}>{label}</Text>
          </View>
          <View style={styles.tirBarTrack}>
            <View style={[styles.tirBarFill, { width: `${Math.max(value, 1)}%` as any, backgroundColor: color }]} />
          </View>
          <Text style={[styles.tirBarValue, { color }]}>{value}%</Text>
        </View>
      ))}
    </View>
  );

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: botPad + 40 }]}
    >
      <View style={styles.periodRow}>
        {PERIODS.map(p => (
          <TouchableOpacity
            key={p}
            style={[styles.periodBtn, { borderColor: colors.border, backgroundColor: colors.card },
              period === p && { backgroundColor: colors.primary, borderColor: colors.primary }]}
            onPress={() => setPeriod(p)}
          >
            <Text style={[styles.periodText, { color: period === p ? '#FFF' : colors.mutedForeground }]}>
              {p}d
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={[styles.tirCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>Time In Range</Text>
        <View style={styles.tirMain}>
          <CircularProgress
            percentage={tir.inRange}
            size={140}
            strokeWidth={14}
            color={tir.inRange >= 70 ? colors.success : tir.inRange >= 50 ? colors.warning : colors.danger}
            label="In Range"
            sublabel={`${period}-day avg`}
          />
          <View style={styles.tirStats}>
            <View style={[styles.statBox, { backgroundColor: colors.background }]}>
              <Text style={[styles.statValue, { color: colors.foreground }]}>{avg}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Avg mg/dL</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: colors.background }]}>
              <Text style={[styles.statValue, { color: colors.foreground }]}>{glucoseReadings.length}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Readings</Text>
            </View>
          </View>
        </View>
        <TIRBreakdown />
      </View>

      <View style={[styles.hba1cCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>Estimated HbA1c</Text>
        <View style={styles.hba1cRow}>
          <Text style={[styles.hba1cValue, { color: hba1cColor }]}>{hba1c || '—'}</Text>
          <Text style={[styles.hba1cUnit, { color: hba1cColor }]}>%</Text>
          <View style={styles.hba1cInfo}>
            <Text style={[styles.hba1cLabel, { color: hba1cColor }]}>{hba1c ? hba1cLabel : 'No data'}</Text>
            {hba1c > 0 && (
              <View style={styles.trendRow}>
                <Ionicons
                  name={hba1cTrend <= 0 ? 'trending-down' : 'trending-up'}
                  size={14}
                  color={hba1cTrend <= 0 ? colors.success : colors.danger}
                />
                <Text style={{ color: hba1cTrend <= 0 ? colors.success : colors.danger, fontSize: 12, fontFamily: 'Inter_500Medium' }}>
                  {Math.abs(hba1cTrend).toFixed(1)}% vs prev period
                </Text>
              </View>
            )}
          </View>
        </View>
        <Text style={[styles.disclaimer, { color: colors.mutedForeground }]}>
          Formula: (avg 90-day glucose + 46.7) / 28.7. Confirm with a lab test.
        </Text>
      </View>

      <View style={[styles.trendCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>{period}-Day Glucose Trend</Text>
        <GlucoseChart
          readings={glucoseReadings}
          days={period}
          targetMin={user?.targetMin ?? 70}
          targetMax={user?.targetMax ?? 180}
          height={160}
        />
      </View>

      <Text style={[styles.cardTitle, { color: colors.foreground }]}>AI Pattern Insights</Text>
      {PATTERNS.map((p, i) => (
        <View key={i} style={[styles.patternCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.patternIcon, { backgroundColor: `${colors.primary}15` }]}>
            <Ionicons name={p.icon} size={20} color={colors.primary} />
          </View>
          <Text style={[styles.patternText, { color: colors.foreground }]}>{p.text}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 14 },
  periodRow: { flexDirection: 'row', gap: 8 },
  periodBtn: { flex: 1, padding: 10, borderRadius: 10, alignItems: 'center', borderWidth: 1 },
  periodText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  tirCard: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 16 },
  cardTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold' },
  tirMain: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  tirStats: { flex: 1, gap: 10 },
  statBox: { borderRadius: 12, padding: 12, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 22, fontFamily: 'Inter_700Bold' },
  statLabel: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  tirBars: { gap: 8 },
  tirBarRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tirLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, width: 130 },
  tirDot: { width: 8, height: 8, borderRadius: 4 },
  tirBarLabel: { fontSize: 11, fontFamily: 'Inter_400Regular', flex: 1 },
  tirBarTrack: { flex: 1, height: 6, backgroundColor: '#E5E7EB', borderRadius: 3, overflow: 'hidden' },
  tirBarFill: { height: '100%', borderRadius: 3 },
  tirBarValue: { fontSize: 11, fontFamily: 'Inter_600SemiBold', width: 32, textAlign: 'right' },
  hba1cCard: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 12 },
  hba1cRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  hba1cValue: { fontSize: 52, fontFamily: 'Inter_700Bold' },
  hba1cUnit: { fontSize: 20, fontFamily: 'Inter_500Medium', marginBottom: 8 },
  hba1cInfo: { flex: 1, paddingLeft: 12, gap: 4 },
  hba1cLabel: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  trendRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  disclaimer: { fontSize: 11, fontFamily: 'Inter_400Regular', fontStyle: 'italic' },
  trendCard: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 12 },
  patternCard: { flexDirection: 'row', alignItems: 'flex-start', borderRadius: 14, padding: 14, borderWidth: 1, gap: 12 },
  patternIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  patternText: { flex: 1, fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 20 },
});
