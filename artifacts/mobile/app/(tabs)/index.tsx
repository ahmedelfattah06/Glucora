import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, RefreshControl, StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useLanguage } from '@/context/LanguageContext';
import { MetricCard } from '@/components/MetricCard';
import { CircularProgress } from '@/components/CircularProgress';
import { GlucoseChart } from '@/components/GlucoseChart';
import { GlucoseLogModal } from '@/components/GlucoseLogModal';
import { EmergencyAlert } from '@/components/EmergencyAlert';
import { NotificationPanel } from '@/components/NotificationPanel';
import {
  calculateTodayAverage, calculateHbA1c, calculateTIR, calculateAdherence,
  getStatusColor, getGlucoseStatus,
} from '@/utils/calculations';
import { calculateHealthScore, generateEarlyWarnings } from '@/utils/insights';

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { glucoseReadings, medications, medicationLogs, journalEntries, addGlucoseReading, unreadCount } = useData();
  const { t, isRTL, lang } = useLanguage();
  const [logModal, setLogModal] = useState(false);
  const [emergencyVisible, setEmergencyVisible] = useState(false);
  const [notifPanel, setNotifPanel] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [emergencyGlucose, setEmergencyGlucose] = useState(0);

  const today = useMemo(() => {
    const d = new Date(); d.setHours(0, 0, 0, 0);
    return glucoseReadings.filter(r => new Date(r.timestamp) >= d);
  }, [glucoseReadings]);

  const avgGlucose = useMemo(() => calculateTodayAverage(glucoseReadings), [glucoseReadings]);
  const hba1c = useMemo(() => calculateHbA1c(glucoseReadings), [glucoseReadings]);
  const tir = useMemo(() => calculateTIR(glucoseReadings, 14, user?.targetMin, user?.targetMax), [glucoseReadings, user]);
  const adherence = useMemo(() => calculateAdherence(medications, medicationLogs), [medications, medicationLogs]);
  const lastFive = useMemo(() => [...glucoseReadings].reverse().slice(0, 5), [glucoseReadings]);

  const healthScore = useMemo(() => calculateHealthScore(
    glucoseReadings, medications, medicationLogs, journalEntries,
    user?.targetMin, user?.targetMax,
  ), [glucoseReadings, medications, medicationLogs, journalEntries, user]);

  const warnings = useMemo(() => generateEarlyWarnings(glucoseReadings, user?.targetMin), [glucoseReadings, user]);

  const avgStatus = getGlucoseStatus(avgGlucose, user?.targetMin, user?.targetMax);
  const avgColor = getStatusColor(avgStatus);
  const hba1cColor = hba1c < 7 ? colors.success : hba1c < 8 ? colors.warning : colors.danger;

  const handleSaveGlucose = async (reading: Parameters<typeof addGlucoseReading>[0]) => {
    await addGlucoseReading(reading);
    if (reading.value < 55) { setEmergencyGlucose(reading.value); setEmergencyVisible(true); }
  };

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return t('greeting_morning');
    if (h < 17) return t('greeting_afternoon');
    return t('greeting_evening');
  };

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={[colors.navy, colors.background]} style={[styles.headerGradient, { paddingTop: topPad }]}>
        <View style={[styles.headerContent, isRTL && styles.rowReverse]}>
          <View>
            <Text style={styles.greeting}>{getGreeting()},</Text>
            <Text style={styles.userName}>{user?.name?.split(' ')[0] ?? 'there'}</Text>
          </View>
          <View style={[styles.headerActions, isRTL && styles.rowReverse]}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => setNotifPanel(true)}>
              <Ionicons name="notifications-outline" size={22} color="#FFFFFF" />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/settings')}>
              <Feather name="user" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 100 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => setRefreshing(false)} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Health Score Card */}
        <TouchableOpacity
          style={[styles.scoreCard, { backgroundColor: healthScore.color + '18', borderColor: healthScore.color + '40' }]}
          onPress={() => router.push('/intelligence')}
        >
          <View style={styles.scoreLeft}>
            <Text style={[styles.scoreLabel, { color: colors.mutedForeground }]}>{t('today_score')}</Text>
            <Text style={[styles.scoreNumber, { color: healthScore.color }]}>{healthScore.total}</Text>
            <Text style={[styles.scoreMax, { color: colors.mutedForeground }]}>/100</Text>
          </View>
          <View style={styles.scoreRight}>
            <View style={[styles.scoreBadge, { backgroundColor: healthScore.color }]}>
              <Text style={styles.scoreBadgeText}>{lang === 'ar' ? healthScore.labelAr : healthScore.label}</Text>
            </View>
            <Text style={[styles.scoreTap, { color: colors.mutedForeground }]}>Tap for AI insights →</Text>
          </View>
        </TouchableOpacity>

        {/* Early Warnings */}
        {warnings.length > 0 && warnings.map(w => (
          <TouchableOpacity
            key={w.id}
            style={[styles.warningCard, { backgroundColor: w.riskLevel === 'high' ? '#EF444420' : '#F59E0B18', borderColor: w.riskLevel === 'high' ? '#EF4444' : '#F59E0B' }]}
            onPress={() => router.push('/intelligence')}
          >
            <Ionicons name="warning-outline" size={20} color={w.riskLevel === 'high' ? '#EF4444' : '#F59E0B'} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.warningTitle, { color: w.riskLevel === 'high' ? '#EF4444' : '#F59E0B' }]}>{w.title}</Text>
              <Text style={[styles.warningDesc, { color: colors.mutedForeground }]} numberOfLines={2}>{w.explanation}</Text>
            </View>
            <Ionicons name="chevron-forward" size={14} color={colors.mutedForeground} />
          </TouchableOpacity>
        ))}

        <View style={styles.metricsGrid}>
          <MetricCard
            title={t('today_avg')}
            value={avgGlucose || '—'}
            unit={t('mg_dl')}
            color={avgGlucose ? avgColor : colors.mutedForeground}
            subtitle={avgGlucose ? `${today.length} ${t('readings')}` : t('no_data')}
          />
          <MetricCard
            title={t('est_hba1c')}
            value={hba1c || '—'}
            unit="%"
            color={hba1c ? hba1cColor : colors.mutedForeground}
            subtitle={hba1c ? (hba1c < 7 ? t('health_score_excellent') : hba1c < 8 ? t('health_score_good') : 'Check in') : '90-day est.'}
          />
        </View>

        <View style={[styles.tirCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.tirHeader}>
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>{t('time_in_range')}</Text>
            <Text style={[styles.tirPeriod, { color: colors.mutedForeground }]}>{t('last_14_days')}</Text>
          </View>
          <View style={styles.tirContent}>
            <CircularProgress
              percentage={tir.inRange}
              size={110}
              strokeWidth={12}
              color={tir.inRange >= 70 ? colors.success : tir.inRange >= 50 ? colors.warning : colors.danger}
              label={t('in_range')}
            />
            <View style={styles.tirBars}>
              {[
                { label: t('in_range'), value: tir.inRange, color: colors.success },
                { label: t('low'), value: tir.low, color: colors.warning },
                { label: t('very_low'), value: tir.veryLow, color: colors.danger },
                { label: t('high'), value: tir.high, color: '#F97316' },
                { label: t('very_high'), value: tir.veryHigh, color: '#DC2626' },
              ].map(({ label, value, color }) => (
                <View key={label} style={styles.tirBarRow}>
                  <Text style={[styles.tirLabel, { color: colors.mutedForeground }]}>{label}</Text>
                  <View style={styles.tirBarTrack}>
                    <View style={[styles.tirBarFill, { width: `${value}%` as any, backgroundColor: color }]} />
                  </View>
                  <Text style={[styles.tirValue, { color }]}>{value}%</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.metricsGrid}>
          <MetricCard
            title={t('med_adherence')}
            value={`${adherence}%`}
            color={adherence >= 80 ? colors.success : adherence >= 60 ? colors.warning : colors.danger}
            subtitle={adherence >= 80 ? t('health_score_excellent') : 'Keep it up'}
            icon={<Ionicons name="medical" size={16} color={colors.primary} />}
          />
        </View>

        <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>7-Day Glucose Trend</Text>
          <GlucoseChart
            readings={glucoseReadings}
            days={7}
            targetMin={user?.targetMin ?? 70}
            targetMax={user?.targetMax ?? 180}
            height={150}
          />
        </View>

        <View style={styles.quickActions}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('quick_actions')}</Text>
          <View style={styles.actionsRow}>
            {[
              { label: t('log_glucose'), icon: 'water-outline' as const, color: '#2563EB', onPress: () => setLogModal(true) },
              { label: t('ai_insights'), icon: 'bulb-outline' as const, color: '#14B8A6', onPress: () => router.push('/intelligence') },
              { label: t('analytics'), icon: 'stats-chart-outline' as const, color: '#8B5CF6', onPress: () => router.push('/analytics') },
            ].map(action => (
              <TouchableOpacity
                key={action.label}
                style={[styles.actionBtn, { backgroundColor: `${action.color}15`, borderColor: `${action.color}30` }]}
                onPress={action.onPress}
              >
                <View style={[styles.actionIcon, { backgroundColor: action.color }]}>
                  <Ionicons name={action.icon} size={20} color="#FFFFFF" />
                </View>
                <Text style={[styles.actionLabel, { color: colors.foreground }]}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.recentSection}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('recent_readings')}</Text>
          {lastFive.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="water-outline" size={32} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>{t('no_readings_yet')}</Text>
            </View>
          ) : (
            lastFive.map(r => {
              const status = getGlucoseStatus(r.value, user?.targetMin, user?.targetMax);
              const statusColor = getStatusColor(status);
              return (
                <View key={r.id} style={[styles.readingRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={[styles.readingDot, { backgroundColor: statusColor }]} />
                  <View style={styles.readingInfo}>
                    <Text style={[styles.readingValue, { color: statusColor }]}>{r.value} mg/dL</Text>
                    <Text style={[styles.readingMeta, { color: colors.mutedForeground }]}>
                      {r.timing.replace('_', ' ')} · {new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: `${statusColor}15` }]}>
                    <Text style={[styles.statusText, { color: statusColor }]}>{status.replace('_', ' ')}</Text>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      <GlucoseLogModal visible={logModal} onClose={() => setLogModal(false)} onSave={handleSaveGlucose} />
      <EmergencyAlert
        visible={emergencyVisible}
        glucoseValue={emergencyGlucose}
        emergencyPhone={user?.emergencyContactPhone}
        onDismiss={() => setEmergencyVisible(false)}
      />
      <NotificationPanel visible={notifPanel} onClose={() => setNotifPanel(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerGradient: { paddingBottom: 20, paddingHorizontal: 20 },
  headerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingTop: 10 },
  rowReverse: { flexDirection: 'row-reverse' },
  greeting: { fontSize: 14, color: 'rgba(255,255,255,0.7)', fontFamily: 'Inter_400Regular' },
  userName: { fontSize: 26, color: '#FFFFFF', fontFamily: 'Inter_700Bold', marginTop: 2 },
  headerActions: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 4 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 0, right: 0, backgroundColor: '#EF4444', borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#FFF', fontSize: 9, fontFamily: 'Inter_700Bold' },
  content: { padding: 16, gap: 16 },
  scoreCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 16, borderWidth: 1.5, gap: 12 },
  scoreLeft: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  scoreLabel: { fontSize: 12, fontFamily: 'Inter_500Medium', marginBottom: 2 },
  scoreNumber: { fontSize: 42, fontFamily: 'Inter_700Bold' },
  scoreMax: { fontSize: 16, fontFamily: 'Inter_400Regular' },
  scoreRight: { flex: 1, alignItems: 'flex-end', gap: 8 },
  scoreBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  scoreBadgeText: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: '#FFFFFF' },
  scoreTap: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  warningCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 12, borderWidth: 1.5, gap: 10 },
  warningTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  warningDesc: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  metricsGrid: { flexDirection: 'row', gap: 12 },
  tirCard: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 14 },
  tirHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  tirPeriod: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  tirContent: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  tirBars: { flex: 1, gap: 6 },
  tirBarRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tirLabel: { fontSize: 11, fontFamily: 'Inter_400Regular', width: 60 },
  tirBarTrack: { flex: 1, height: 6, backgroundColor: '#E5E7EB', borderRadius: 3, overflow: 'hidden' },
  tirBarFill: { height: '100%', borderRadius: 3 },
  tirValue: { fontSize: 11, fontFamily: 'Inter_600SemiBold', width: 32, textAlign: 'right' },
  chartCard: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 12 },
  sectionTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold' },
  quickActions: { gap: 12 },
  actionsRow: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1, borderRadius: 14, padding: 14, alignItems: 'center', gap: 8, borderWidth: 1 },
  actionIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: 12, fontFamily: 'Inter_500Medium', textAlign: 'center' },
  recentSection: { gap: 10 },
  emptyCard: { borderRadius: 14, padding: 24, borderWidth: 1, alignItems: 'center', gap: 10 },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  readingRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 14, borderWidth: 1, gap: 12 },
  readingDot: { width: 10, height: 10, borderRadius: 5 },
  readingInfo: { flex: 1, gap: 2 },
  readingValue: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  readingMeta: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', textTransform: 'capitalize' },
});
