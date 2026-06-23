import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { generateCoachMessage, calculateHealthScore } from '@/utils/insights';

export default function CoachScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { glucoseReadings, medications, medicationLogs, journalEntries } = useData();
  const { user } = useAuth();
  const { t, lang } = useLanguage();

  const coach = useMemo(() => generateCoachMessage(
    glucoseReadings, medications, medicationLogs, user?.name ?? 'there', lang,
  ), [glucoseReadings, medications, medicationLogs, user, lang]);

  const score = useMemo(() => calculateHealthScore(
    glucoseReadings, medications, medicationLogs, journalEntries,
    user?.targetMin, user?.targetMax,
  ), [glucoseReadings, medications, medicationLogs, journalEntries, user]);

  const tips = [
    { icon: '🥗', title: 'Eat balanced meals', body: 'Choose high-fiber, low-glycemic foods. Pair carbs with protein to slow glucose rise.' },
    { icon: '🚶', title: 'Walk after meals', body: 'A 10–15 minute walk after eating can reduce post-meal glucose spikes by 20–30%.' },
    { icon: '💧', title: 'Stay hydrated', body: 'Dehydration concentrates blood sugar. Aim for 2L of water daily.' },
    { icon: '😴', title: 'Prioritize sleep', body: 'Poor sleep increases insulin resistance. Aim for 7–8 hours and keep a consistent schedule.' },
    { icon: '📊', title: 'Log consistently', body: 'More data means better insights. Log at least 3–4 glucose readings per day.' },
  ];

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Coach Message */}
      <View style={[styles.heroCard, { backgroundColor: '#0F2037', borderColor: '#1E3A5F' }]}>
        <View style={styles.coachAvatarRow}>
          <View style={[styles.coachAvatar, { backgroundColor: '#2563EB' }]}>
            <Ionicons name="sparkles" size={28} color="#FFFFFF" />
          </View>
          <View>
            <Text style={styles.coachName}>Glucora Coach</Text>
            <Text style={styles.coachSub}>Your personal AI health coach</Text>
          </View>
        </View>

        <Text style={styles.greeting}>{lang === 'ar' ? coach.greetingAr : coach.greeting} 👋</Text>

        {coach.stats.length > 0 && (
          <View style={styles.statsGrid}>
            {coach.stats.map(s => (
              <View key={s.label} style={[styles.statBox, { backgroundColor: 'rgba(255,255,255,0.08)' }]}>
                <Text style={styles.statVal}>{s.value}</Text>
                <Text style={styles.statLbl}>{lang === 'ar' ? s.labelAr : s.label}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={[styles.recBox, { backgroundColor: 'rgba(37,99,235,0.25)' }]}>
          <Ionicons name="arrow-forward-circle-outline" size={20} color="#60A5FA" />
          <Text style={styles.recText}>{lang === 'ar' ? coach.recommendationAr : coach.recommendation}</Text>
        </View>
      </View>

      {/* Today's Score */}
      <View style={[styles.scoreRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.scoreLbl, { color: colors.mutedForeground }]}>{t('today_score')}</Text>
          <Text style={[styles.scoreNum, { color: score.color }]}>{score.total}<Text style={[styles.scoreOf, { color: colors.mutedForeground }]}>/100</Text></Text>
        </View>
        <View style={[styles.scoreBadge, { backgroundColor: score.color }]}>
          <Text style={styles.scoreBadgeText}>{lang === 'ar' ? score.labelAr : score.label}</Text>
        </View>
        <TouchableOpacity
          style={[styles.detailsBtn, { borderColor: colors.border }]}
          onPress={() => router.push('/intelligence')}
        >
          <Text style={[styles.detailsBtnText, { color: colors.primary }]}>Details →</Text>
        </TouchableOpacity>
      </View>

      {/* Daily Tips */}
      <Text style={[styles.tipsTitle, { color: colors.foreground }]}>Daily Health Tips</Text>
      {tips.map(tip => (
        <View key={tip.title} style={[styles.tipCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={styles.tipEmoji}>{tip.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.tipTitle, { color: colors.foreground }]}>{tip.title}</Text>
            <Text style={[styles.tipBody, { color: colors.mutedForeground }]}>{tip.body}</Text>
          </View>
        </View>
      ))}

      <View style={[styles.disclaimer, { backgroundColor: colors.muted, borderColor: colors.border }]}>
        <Ionicons name="information-circle-outline" size={14} color={colors.mutedForeground} />
        <Text style={[styles.disclaimerText, { color: colors.mutedForeground }]}>{t('disclaimer_health')}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 14 },
  heroCard: { borderRadius: 20, padding: 20, borderWidth: 1, gap: 16 },
  coachAvatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  coachAvatar: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  coachName: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: '#FFFFFF' },
  coachSub: { fontSize: 12, fontFamily: 'Inter_400Regular', color: '#94A3B8' },
  greeting: { fontSize: 22, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  statsGrid: { flexDirection: 'row', gap: 10 },
  statBox: { flex: 1, borderRadius: 12, padding: 12, gap: 4 },
  statVal: { fontSize: 18, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  statLbl: { fontSize: 11, fontFamily: 'Inter_400Regular', color: '#94A3B8' },
  recBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderRadius: 12, padding: 14 },
  recText: { flex: 1, fontSize: 14, fontFamily: 'Inter_400Regular', color: '#BFDBFE', lineHeight: 22 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 16, borderWidth: 1, gap: 12 },
  scoreLbl: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  scoreNum: { fontSize: 36, fontFamily: 'Inter_700Bold' },
  scoreOf: { fontSize: 16, fontFamily: 'Inter_400Regular' },
  scoreBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  scoreBadgeText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: '#FFFFFF' },
  detailsBtn: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  detailsBtnText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  tipsTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold' },
  tipCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, borderRadius: 14, padding: 16, borderWidth: 1 },
  tipEmoji: { fontSize: 28 },
  tipTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold', marginBottom: 4 },
  tipBody: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 20 },
  disclaimer: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: 10, borderWidth: 1, alignItems: 'flex-start' },
  disclaimerText: { flex: 1, fontSize: 11, fontFamily: 'Inter_400Regular', lineHeight: 17 },
});
