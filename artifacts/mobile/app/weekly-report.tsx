import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { calculateTIR, calculateAdherence, calculateHbA1c } from '@/utils/calculations';
import { generateInsights } from '@/utils/insights';

function StatRow({ label, value, color, icon }: { label: string; value: string; color: string; icon: string }) {
  const colors = useColors();
  return (
    <View style={[styles.statRow, { borderBottomColor: colors.border }]}>
      <View style={styles.statLeft}>
        <Ionicons name={icon as any} size={16} color={color} />
        <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
      </View>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
    </View>
  );
}

export default function WeeklyReportScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { glucoseReadings, medications, medicationLogs, journalEntries } = useData();
  const { user } = useAuth();
  const { t, lang } = useLanguage();

  const weekAgo = useMemo(() => { const d = new Date(); d.setDate(d.getDate() - 7); return d; }, []);

  const weekReadings = useMemo(() =>
    glucoseReadings.filter(r => new Date(r.timestamp) >= weekAgo),
    [glucoseReadings, weekAgo]
  );

  const tir = useMemo(() => calculateTIR(weekReadings, 7, user?.targetMin, user?.targetMax), [weekReadings, user]);
  const hba1c = useMemo(() => calculateHbA1c(weekReadings), [weekReadings]);
  const adherence = useMemo(() => calculateAdherence(medications, medicationLogs), [medications, medicationLogs]);

  const avgGlucose = useMemo(() => {
    if (weekReadings.length === 0) return 0;
    return Math.round(weekReadings.reduce((s, r) => s + r.value, 0) / weekReadings.length);
  }, [weekReadings]);

  const weekEntries = useMemo(() =>
    journalEntries.filter(e => new Date(e.timestamp) >= weekAgo),
    [journalEntries, weekAgo]
  );

  const symptomCounts: Record<string, number> = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const e of weekEntries) {
      for (const s of e.symptoms) counts[s] = (counts[s] ?? 0) + 1;
    }
    return counts;
  }, [weekEntries]);

  const topSymptoms = Object.entries(symptomCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);

  const insights = useMemo(() => generateInsights(glucoseReadings, journalEntries, user?.targetMin, user?.targetMax).slice(0, 3),
    [glucoseReadings, journalEntries, user]
  );

  const weekLabel = `${weekAgo.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;

  const tirColor = tir.inRange >= 70 ? colors.success : tir.inRange >= 50 ? colors.warning : colors.danger;
  const hba1cColor = hba1c < 7 ? colors.success : hba1c < 8 ? colors.warning : colors.danger;
  const adherenceColor = adherence >= 80 ? colors.success : adherence >= 60 ? colors.warning : colors.danger;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.headerCard, { backgroundColor: '#0F2037', borderColor: '#1E3A5F' }]}>
        <View style={[styles.reportIcon, { backgroundColor: '#2563EB20' }]}>
          <Ionicons name="document-text" size={28} color="#60A5FA" />
        </View>
        <Text style={styles.reportTitle}>{t('weekly_report_title')}</Text>
        <Text style={styles.reportDate}>{weekLabel}</Text>
        <Text style={styles.reportReadings}>{weekReadings.length} {t('readings_count')}</Text>
      </View>

      {/* Key Metrics */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('week_summary')}</Text>
        <StatRow label={t('avg_glucose')} value={avgGlucose ? `${avgGlucose} mg/dL` : '—'} color={colors.primary} icon="water-outline" />
        <StatRow label={t('time_in_range')} value={`${tir.inRange}%`} color={tirColor} icon="checkmark-circle-outline" />
        <StatRow label={t('hba1c_estimate')} value={hba1c ? `${hba1c}%` : '—'} color={hba1cColor} icon="trending-up-outline" />
        <StatRow label={t('med_adherence')} value={`${adherence}%`} color={adherenceColor} icon="medical-outline" />
      </View>

      {/* TIR Breakdown */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('time_in_range')} {t('week_summary')}</Text>
        {[
          { label: `${t('in_range')} (${user?.targetMin ?? 70}–${user?.targetMax ?? 180})`, value: tir.inRange, color: colors.success },
          { label: t('low'), value: tir.low, color: colors.warning },
          { label: t('very_low'), value: tir.veryLow, color: colors.danger },
          { label: t('high'), value: tir.high, color: '#F97316' },
          { label: t('very_high'), value: tir.veryHigh, color: '#DC2626' },
        ].map(item => (
          <View key={item.label} style={styles.tirRow}>
            <Text style={[styles.tirLabel, { color: colors.mutedForeground }]}>{item.label}</Text>
            <View style={styles.tirBarWrap}>
              <View style={[styles.tirBarTrack, { backgroundColor: colors.border }]}>
                <View style={[styles.tirBarFill, { width: `${item.value}%` as any, backgroundColor: item.color }]} />
              </View>
              <Text style={[styles.tirPct, { color: item.color }]}>{item.value}%</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Symptoms */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('most_common_symptoms')}</Text>
        {topSymptoms.length === 0 ? (
          <View style={[styles.noneRow, { backgroundColor: '#10B98115' }]}>
            <Ionicons name="checkmark-circle" size={18} color="#10B981" />
            <Text style={[styles.noneText, { color: '#10B981' }]}>{t('none')} — symptom-free week!</Text>
          </View>
        ) : (
          topSymptoms.map(([s, count]) => (
            <View key={s} style={[styles.symptomRow, { backgroundColor: colors.muted }]}>
              <Text style={[styles.symptomName, { color: colors.foreground }]}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </Text>
              <View style={[styles.countBadge, { backgroundColor: `${colors.primary}20` }]}>
                <Text style={[styles.countText, { color: colors.primary }]}>{count}×</Text>
              </View>
            </View>
          ))
        )}
      </View>

      {/* AI Insights */}
      {insights.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="bulb-outline" size={18} color="#14B8A6" />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('key_insights')}</Text>
          </View>
          {insights.map(ins => (
            <View key={ins.id} style={[styles.insightItem, { borderColor: colors.border }]}>
              <Text style={[styles.insightTitle, { color: colors.foreground }]}>{ins.title}</Text>
              <Text style={[styles.insightBody, { color: colors.mutedForeground }]}>{ins.explanation}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Disclaimer */}
      <View style={[styles.disclaimerCard, { backgroundColor: colors.muted, borderColor: colors.border }]}>
        <Ionicons name="information-circle-outline" size={14} color={colors.mutedForeground} />
        <Text style={[styles.disclaimerText, { color: colors.mutedForeground }]}>{t('disclaimer_health')}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 16 },
  headerCard: { borderRadius: 20, padding: 24, borderWidth: 1, alignItems: 'center', gap: 8 },
  reportIcon: { width: 60, height: 60, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  reportTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  reportDate: { fontSize: 14, color: '#94A3B8', fontFamily: 'Inter_400Regular' },
  reportReadings: { fontSize: 12, color: '#60A5FA', fontFamily: 'Inter_500Medium' },
  card: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 12 },
  sectionTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1 },
  statLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statLabel: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  statValue: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  tirRow: { gap: 6 },
  tirLabel: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  tirBarWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tirBarTrack: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  tirBarFill: { height: '100%', borderRadius: 4 },
  tirPct: { fontSize: 12, fontFamily: 'Inter_600SemiBold', width: 36, textAlign: 'right' },
  noneRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 10, padding: 12 },
  noneText: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  symptomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 10, padding: 12 },
  symptomName: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  countBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  countText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  insightItem: { borderRadius: 10, borderWidth: 1, padding: 12, gap: 6 },
  insightTitle: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  insightBody: { fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  disclaimerCard: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: 10, borderWidth: 1, alignItems: 'flex-start' },
  disclaimerText: { flex: 1, fontSize: 11, fontFamily: 'Inter_400Regular', lineHeight: 17 },
});
