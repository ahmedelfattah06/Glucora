import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { useColors } from '@/hooks/useColors';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import {
  calculateHealthScore, generateInsights, generateEarlyWarnings,
  analyzeSymptomPatterns, generateCoachMessage,
} from '@/utils/insights';

function ScoreRing({ score, color }: { score: number; color: string }) {
  const r = 48;
  const circ = 2 * Math.PI * r;
  const fill = circ * (1 - score / 100);
  return (
    <View style={{ width: 120, height: 120, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width="120" height="120" viewBox="0 0 120 120">
        <Circle cx="60" cy="60" r={r} fill="none" stroke="#1E293B" strokeWidth="10" />
        <Circle
          cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={fill}
          transform="rotate(-90 60 60)"
        />
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        <Text style={{ fontSize: 30, fontFamily: 'Inter_700Bold', color }}>{score}</Text>
        <Text style={{ fontSize: 11, color: '#94A3B8', fontFamily: 'Inter_500Medium' }}>/100</Text>
      </View>
    </View>
  );
}

export default function IntelligenceScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { glucoseReadings, medications, medicationLogs, journalEntries } = useData();
  const { user } = useAuth();
  const { t, lang } = useLanguage();

  const score = useMemo(() => calculateHealthScore(
    glucoseReadings, medications, medicationLogs, journalEntries,
    user?.targetMin, user?.targetMax,
  ), [glucoseReadings, medications, medicationLogs, journalEntries, user]);

  const insights = useMemo(() => generateInsights(
    glucoseReadings, journalEntries, user?.targetMin, user?.targetMax,
  ), [glucoseReadings, journalEntries, user]);

  const warnings = useMemo(() => generateEarlyWarnings(glucoseReadings, user?.targetMin), [glucoseReadings, user]);

  const patterns = useMemo(() => analyzeSymptomPatterns(
    journalEntries, glucoseReadings, user?.targetMin, user?.targetMax,
  ), [journalEntries, glucoseReadings, user]);

  const coach = useMemo(() => generateCoachMessage(
    glucoseReadings, medications, medicationLogs, user?.name ?? 'there', lang,
  ), [glucoseReadings, medications, medicationLogs, user, lang]);

  const breakdown = [
    { label: t('score_tir'), value: score.tir, icon: 'water-outline' as const, color: '#2563EB' },
    { label: t('score_meds'), value: score.adherence, icon: 'medical-outline' as const, color: '#14B8A6' },
    { label: t('score_sleep'), value: score.sleep, icon: 'moon-outline' as const, color: '#8B5CF6' },
    { label: t('score_exercise'), value: score.exercise, icon: 'fitness-outline' as const, color: '#F59E0B' },
    { label: t('score_symptoms'), value: score.symptomFree, icon: 'heart-outline' as const, color: '#10B981' },
  ];

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>{t('intelligence_subtitle')}</Text>

      {/* Health Score */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.scoreHeader}>
          <ScoreRing score={score.total} color={score.color} />
          <View style={styles.scoreInfo}>
            <View style={[styles.scoreBadge, { backgroundColor: score.color }]}>
              <Text style={styles.scoreBadgeText}>{lang === 'ar' ? score.labelAr : score.label}</Text>
            </View>
            <Text style={[styles.cardTitle, { color: colors.foreground, marginTop: 8 }]}>{t('health_score')}</Text>
            <Text style={[styles.body, { color: colors.mutedForeground }]}>{t('health_score_breakdown')}</Text>
          </View>
        </View>
        <View style={styles.breakdownGrid}>
          {breakdown.map(b => (
            <View key={b.label} style={[styles.breakdownItem, { backgroundColor: `${b.color}12` }]}>
              <Ionicons name={b.icon} size={16} color={b.color} />
              <Text style={[styles.breakdownVal, { color: b.color }]}>{b.value}%</Text>
              <Text style={[styles.breakdownLabel, { color: colors.mutedForeground }]}>{b.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* AI Coach */}
      <View style={[styles.card, { backgroundColor: '#0F2037', borderColor: '#1E3A5F' }]}>
        <View style={styles.coachHeader}>
          <View style={[styles.coachIcon, { backgroundColor: '#2563EB' }]}>
            <Ionicons name="sparkles" size={20} color="#FFFFFF" />
          </View>
          <Text style={[styles.cardTitle, { color: '#FFFFFF' }]}>{t('ai_coach')}</Text>
        </View>
        <Text style={[styles.coachGreeting, { color: '#FFFFFF' }]}>
          {lang === 'ar' ? coach.greetingAr : coach.greeting}
        </Text>
        {coach.stats.length > 0 && (
          <View style={styles.coachStats}>
            {coach.stats.map(s => (
              <View key={s.label} style={styles.coachStat}>
                <Text style={styles.coachStatLabel}>{lang === 'ar' ? s.labelAr : s.label}</Text>
                <Text style={styles.coachStatValue}>{s.value}</Text>
              </View>
            ))}
          </View>
        )}
        <View style={[styles.coachRec, { backgroundColor: 'rgba(37,99,235,0.3)' }]}>
          <Ionicons name="arrow-forward-circle" size={18} color="#60A5FA" />
          <Text style={[styles.coachRecText, { color: '#BFDBFE' }]}>
            {lang === 'ar' ? coach.recommendationAr : coach.recommendation}
          </Text>
        </View>
      </View>

      {/* Early Warnings */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="warning-outline" size={20} color="#F59E0B" />
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>{t('early_warnings')}</Text>
        </View>
        {warnings.length === 0 ? (
          <View style={[styles.clearRow, { backgroundColor: '#10B98115' }]}>
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            <Text style={[styles.clearText, { color: '#10B981' }]}>{t('all_clear')}</Text>
          </View>
        ) : (
          warnings.map(w => (
            <View key={w.id} style={[styles.warningItem, {
              backgroundColor: w.riskLevel === 'high' ? '#EF444415' : '#F59E0B15',
              borderColor: w.riskLevel === 'high' ? '#EF4444' : '#F59E0B',
            }]}>
              <View style={styles.warningTop}>
                <Ionicons name="alert-circle" size={16} color={w.riskLevel === 'high' ? '#EF4444' : '#F59E0B'} />
                <Text style={[styles.warningTitle, { color: w.riskLevel === 'high' ? '#EF4444' : '#F59E0B' }]}>{w.title}</Text>
                <View style={[styles.riskBadge, { backgroundColor: w.riskLevel === 'high' ? '#EF4444' : '#F59E0B' }]}>
                  <Text style={styles.riskBadgeText}>{w.riskLevel}</Text>
                </View>
              </View>
              <Text style={[styles.body, { color: colors.mutedForeground }]}>{w.explanation}</Text>
              <Text style={[styles.actionText, { color: colors.primary }]}>→ {w.action}</Text>
            </View>
          ))
        )}
      </View>

      {/* Personal Insights */}
      {insights.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="bulb-outline" size={20} color="#14B8A6" />
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>{t('personal_insights')}</Text>
          </View>
          {insights.map(insight => (
            <View key={insight.id} style={[styles.insightItem, { borderColor: colors.border }]}>
              <View style={styles.insightHeader}>
                <Text style={[styles.insightTitle, { color: colors.foreground }]}>{insight.title}</Text>
                <View style={[styles.confBadge, { backgroundColor: `${colors.primary}20` }]}>
                  <Text style={[styles.confText, { color: colors.primary }]}>{insight.confidence}%</Text>
                </View>
              </View>
              <Text style={[styles.body, { color: colors.mutedForeground }]}>{insight.explanation}</Text>
              <View style={[styles.actionRow, { backgroundColor: '#14B8A618' }]}>
                <Ionicons name="arrow-forward" size={14} color="#14B8A6" />
                <Text style={[styles.actionText, { color: '#14B8A6' }]}>{insight.action}</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Symptom Patterns */}
      {patterns.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="pulse-outline" size={20} color="#8B5CF6" />
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>{t('symptom_patterns')}</Text>
          </View>
          {patterns.map(p => (
            <View key={p.symptom} style={[styles.patternItem, { borderColor: colors.border }]}>
              <View style={styles.patternRow}>
                <Text style={[styles.patternSymptom, { color: colors.foreground }]}>
                  {p.symptom.charAt(0).toUpperCase() + p.symptom.slice(1)}
                </Text>
                <View style={[styles.patternCountBadge, { backgroundColor: '#8B5CF620' }]}>
                  <Text style={[styles.patternCount, { color: '#8B5CF6' }]}>{p.totalOccurrences}×</Text>
                </View>
              </View>
              <Text style={[styles.body, { color: colors.mutedForeground }]}>
                {p.withLowGlucose > 0 ? `${p.withLowGlucose} of ${p.totalOccurrences} occurrences with low glucose (<70 mg/dL). ` : ''}
                {p.withHighGlucose > 0 ? `${p.withHighGlucose} with high glucose. ` : ''}
                Average glucose when present: {p.avgGlucoseWhenSymptom} mg/dL
              </Text>
              <View style={[styles.correlBadge, {
                backgroundColor: p.correlation === 'low_glucose' ? '#EF444415' : p.correlation === 'high_glucose' ? '#F9731615' : '#6B728015',
              }]}>
                <Text style={[styles.correlText, {
                  color: p.correlation === 'low_glucose' ? '#EF4444' : p.correlation === 'high_glucose' ? '#F97316' : '#6B7280',
                }]}>
                  {p.correlation === 'low_glucose' ? '↓ Associated with Low Glucose'
                    : p.correlation === 'high_glucose' ? '↑ Associated with High Glucose'
                    : '≈ General Symptom'}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 16 },
  subtitle: { fontSize: 13, fontFamily: 'Inter_400Regular', marginBottom: 4 },
  card: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 14 },
  cardTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold' },
  body: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },

  scoreHeader: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  scoreInfo: { flex: 1 },
  scoreBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start' },
  scoreBadgeText: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: '#FFFFFF' },
  breakdownGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  breakdownItem: { flex: 1, minWidth: '28%', borderRadius: 10, padding: 10, alignItems: 'center', gap: 4 },
  breakdownVal: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  breakdownLabel: { fontSize: 10, fontFamily: 'Inter_500Medium', textAlign: 'center' },

  coachHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  coachIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  coachGreeting: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  coachStats: { flexDirection: 'row', gap: 12 },
  coachStat: { flex: 1, gap: 2 },
  coachStatLabel: { fontSize: 11, color: '#94A3B8', fontFamily: 'Inter_400Regular' },
  coachStatValue: { fontSize: 15, color: '#FFFFFF', fontFamily: 'Inter_600SemiBold' },
  coachRec: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 10, padding: 12 },
  coachRecText: { flex: 1, fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 20 },

  clearRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 10, padding: 12 },
  clearText: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  warningItem: { borderRadius: 10, padding: 12, borderWidth: 1, gap: 8 },
  warningTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  warningTitle: { flex: 1, fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  riskBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  riskBadgeText: { fontSize: 10, color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', textTransform: 'uppercase' },

  insightItem: { borderRadius: 10, borderWidth: 1, padding: 12, gap: 8 },
  insightHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  insightTitle: { flex: 1, fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  confBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  confText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  actionRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, borderRadius: 8, padding: 8 },
  actionText: { fontSize: 12, fontFamily: 'Inter_500Medium', flex: 1, lineHeight: 18 },

  patternItem: { borderRadius: 10, borderWidth: 1, padding: 12, gap: 8 },
  patternRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  patternSymptom: { flex: 1, fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  patternCountBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  patternCount: { fontSize: 13, fontFamily: 'Inter_700Bold' },
  correlBadge: { borderRadius: 6, padding: 6 },
  correlText: { fontSize: 12, fontFamily: 'Inter_500Medium' },
});
