import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Polyline, Line, Rect } from 'react-native-svg';
import { useColors } from '@/hooks/useColors';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { RiskCard } from '@/components/RiskCard';
import { predictGlucose, simulateGlucose, assessRisk } from '@/utils/calculations';

export default function PredictionsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { glucoseReadings } = useData();
  const { user } = useAuth();
  const [simCarbs, setSimCarbs] = useState('45');

  const sortedReadings = useMemo(() =>
    [...glucoseReadings].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [glucoseReadings]
  );
  const lastReading = sortedReadings[0];

  const forecast = useMemo(() =>
    lastReading ? predictGlucose(lastReading) : null,
    [lastReading]
  );

  const riskAssessment = useMemo(() =>
    assessRisk(lastReading, sortedReadings.slice(0, 10)),
    [lastReading, sortedReadings]
  );

  const simPoints = useMemo(() =>
    lastReading ? simulateGlucose(lastReading.value, parseInt(simCarbs, 10) || 0) : [],
    [lastReading, simCarbs]
  );

  const getGlucoseColor = (v: number) => {
    if (v < 70) return colors.warning;
    if (v > 180) return colors.danger;
    return colors.success;
  };

  const SimChart = () => {
    if (simPoints.length < 2) return null;
    const w = 300, h = 120;
    const pad = { t: 16, b: 16, l: 8, r: 8 };
    const chartW = w - pad.l - pad.r;
    const chartH = h - pad.t - pad.b;
    const minV = Math.min(...simPoints, 60);
    const maxV = Math.max(...simPoints, 200);
    const range = maxV - minV || 1;
    const toX = (i: number) => pad.l + (i / (simPoints.length - 1)) * chartW;
    const toY = (v: number) => pad.t + chartH - ((v - minV) / range) * chartH;
    const points = simPoints.map((v, i) => `${toX(i)},${toY(v)}`).join(' ');
    const yMin = toY(70);
    const yMax = toY(180);
    const bandH = Math.max(0, yMin - yMax);
    return (
      <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
        <Rect x={pad.l} y={yMax} width={chartW} height={bandH} fill={colors.success} opacity={0.1} />
        <Line x1={pad.l} y1={yMin} x2={pad.l + chartW} y2={yMin} stroke={colors.success} strokeWidth={1} strokeDasharray="4,3" opacity={0.5} />
        <Line x1={pad.l} y1={yMax} x2={pad.l + chartW} y2={yMax} stroke={colors.success} strokeWidth={1} strokeDasharray="4,3" opacity={0.5} />
        <Polyline points={points} fill="none" stroke={colors.primary} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    );
  };

  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: botPad + 40 }]}
    >
      {!lastReading ? (
        <View style={styles.empty}>
          <Ionicons name="water-outline" size={48} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Log at least one glucose reading to see predictions
          </Text>
        </View>
      ) : (
        <>
          <View style={[styles.currentCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Current Status</Text>
            <View style={styles.currentRow}>
              <View>
                <Text style={[styles.currentValue, { color: getGlucoseColor(lastReading.value) }]}>
                  {lastReading.value}
                </Text>
                <Text style={[styles.currentUnit, { color: colors.mutedForeground }]}>mg/dL now</Text>
              </View>
              <View style={styles.currentDetails}>
                {lastReading.carbs ? (
                  <Text style={[styles.detailItem, { color: colors.mutedForeground }]}>
                    Carbs: {lastReading.carbs}g
                  </Text>
                ) : null}
                {lastReading.insulinDose ? (
                  <Text style={[styles.detailItem, { color: colors.mutedForeground }]}>
                    Insulin: {lastReading.insulinDose}u
                  </Text>
                ) : null}
                {lastReading.exerciseMinutes ? (
                  <Text style={[styles.detailItem, { color: colors.mutedForeground }]}>
                    Exercise: {lastReading.exerciseMinutes}min
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          {forecast && (
            <View style={[styles.forecastCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Glucose Forecast</Text>
              <Text style={[styles.confidence, { color: colors.mutedForeground }]}>
                Confidence: {forecast.confidence}%
              </Text>
              <View style={styles.forecastRow}>
                {[
                  { label: '+1 hour', value: forecast.h1 },
                  { label: '+2 hours', value: forecast.h2 },
                  { label: '+4 hours', value: forecast.h4 },
                ].map(({ label, value }) => {
                  const c = getGlucoseColor(value);
                  return (
                    <View key={label} style={[styles.forecastItem, { backgroundColor: `${c}10` }]}>
                      <Text style={[styles.forecastTime, { color: colors.mutedForeground }]}>{label}</Text>
                      <Text style={[styles.forecastValue, { color: c }]}>{value}</Text>
                      <Text style={[styles.forecastUnit, { color: colors.mutedForeground }]}>mg/dL</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Risk Assessment</Text>
          <RiskCard assessment={riskAssessment.hypo} />
          <RiskCard assessment={riskAssessment.hyper} />

          <View style={[styles.simCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Digital Twin Simulation</Text>
            <Text style={[styles.simDescription, { color: colors.mutedForeground }]}>
              What if you eat X grams of carbs now?
            </Text>
            <View style={styles.simInput}>
              <Text style={[styles.simLabel, { color: colors.foreground }]}>Carbs:</Text>
              <TextInput
                style={[styles.simTextInput, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]}
                value={simCarbs}
                onChangeText={setSimCarbs}
                keyboardType="number-pad"
                maxLength={3}
              />
              <Text style={[styles.simLabel, { color: colors.mutedForeground }]}>grams</Text>
            </View>
            <SimChart />
            <Text style={[styles.simResult, { color: colors.mutedForeground }]}>
              Eating {simCarbs}g carbs now may raise your glucose to{' '}
              <Text style={{ color: getGlucoseColor(simPoints[simPoints.length - 1] ?? lastReading.value), fontFamily: 'Inter_600SemiBold' }}>
                ~{simPoints[simPoints.length - 1] ?? lastReading.value} mg/dL
              </Text>{' '}
              in ~2 hours based on your data.
            </Text>
            <Text style={[styles.disclaimer, { color: colors.mutedForeground }]}>
              This is an estimate based on your historical patterns. Individual response may vary.
            </Text>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 14 },
  empty: { alignItems: 'center', paddingVertical: 80, gap: 16 },
  emptyText: { fontSize: 15, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  currentCard: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 10 },
  sectionTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold' },
  currentRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  currentValue: { fontSize: 48, fontFamily: 'Inter_700Bold' },
  currentUnit: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  currentDetails: { flex: 1, gap: 4 },
  detailItem: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  forecastCard: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 14 },
  confidence: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: -8 },
  forecastRow: { flexDirection: 'row', gap: 10 },
  forecastItem: { flex: 1, borderRadius: 12, padding: 14, alignItems: 'center', gap: 2 },
  forecastTime: { fontSize: 11, fontFamily: 'Inter_500Medium', textAlign: 'center' },
  forecastValue: { fontSize: 28, fontFamily: 'Inter_700Bold' },
  forecastUnit: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  simCard: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 12 },
  simDescription: { fontSize: 13, fontFamily: 'Inter_400Regular', marginTop: -6 },
  simInput: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  simLabel: { fontSize: 15, fontFamily: 'Inter_500Medium' },
  simTextInput: { width: 70, borderRadius: 10, borderWidth: 1, padding: 10, fontFamily: 'Inter_600SemiBold', fontSize: 18, textAlign: 'center' },
  simResult: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 20 },
  disclaimer: { fontSize: 11, fontFamily: 'Inter_400Regular', fontStyle: 'italic' },
});
