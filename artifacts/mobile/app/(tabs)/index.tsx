import React, { useState, useMemo, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, RefreshControl, StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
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

function SectionHeader({ title, onPress, actionLabel }: { title: string; onPress?: () => void; actionLabel?: string }) {
  const colors = useColors();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{title}</Text>
      {onPress && actionLabel && (
        <TouchableOpacity onPress={onPress}>
          <Text style={[styles.sectionAction, { color: colors.primary }]}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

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
    glucoseReadings, medications, medicationLogs, journalEntries, user?.targetMin, user?.targetMax,
  ), [glucoseReadings, medications, medicationLogs, journalEntries, user]);

  const warnings = useMemo(() => generateEarlyWarnings(glucoseReadings, user?.targetMin), [glucoseReadings, user]);

  const avgStatus = getGlucoseStatus(avgGlucose, user?.targetMin, user?.targetMax);
  const avgColor = getStatusColor(avgStatus);
  const hba1cColor = hba1c < 7 ? colors.success : hba1c < 8 ? colors.warning : colors.danger;

  const handleSaveGlucose = useCallback(async (reading: Parameters<typeof addGlucoseReading>[0]) => {
    await addGlucoseReading(reading);
    if (reading.value < 55) { setEmergencyGlucose(reading.value); setEmergencyVisible(true); }
  }, [addGlucoseReading]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  }, []);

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

      {/* Header */}
      <LinearGradient
        colors={['#060D1F', '#0D1B3E']}
        style={[styles.headerGradient, { paddingTop: topPad }]}
      >
        {/* Ambient glow */}
        <View style={[styles.headerGlow, { backgroundColor: colors.primary }]} />

        <View style={[styles.headerContent, isRTL && styles.rowReverse]}>
          <View>
            <Text style={styles.greeting}>{getGreeting()},</Text>
            <Text style={styles.userName}>{user?.name?.split(' ')[0] ?? 'there'}</Text>
          </View>
          <View style={[styles.headerActions, isRTL && styles.rowReverse]}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => setNotifPanel(true)} activeOpacity={0.8}>
              <Ionicons name="notifications-outline" size={20} color="#FFFFFF" />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/settings')} activeOpacity={0.8}>
              <Ionicons name="person-outline" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Health Score pill */}
        <TouchableOpacity
          style={[styles.scorePill, { borderColor: `${healthScore.color}50` }]}
          onPress={() => router.push('/intelligence')}
          activeOpacity={0.85}
        >
          <View style={[styles.scoreDot, { backgroundColor: healthScore.color }]} />
          <Text style={styles.scorePillText}>
            Health Score:{' '}
            <Text style={[styles.scorePillValue, { color: healthScore.color }]}>
              {healthScore.total}
            </Text>
            <Text style={styles.scorePillMax}>/100</Text>
          </Text>
          <View style={[styles.scorePillBadge, { backgroundColor: `${healthScore.color}25` }]}>
            <Text style={[styles.scorePillBadgeText, { color: healthScore.color }]}>
              {lang === 'ar' ? healthScore.labelAr : healthScore.label}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={13} color="rgba(255,255,255,0.4)" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 110 }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing} onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Warnings */}
        {warnings.length > 0 && warnings.slice(0, 1).map(w => (
          <TouchableOpacity
            key={w.id}
            style={[
              styles.warningCard,
              {
                backgroundColor: w.riskLevel === 'high' ? `${colors.danger}12` : `${colors.warning}10`,
                borderColor: w.riskLevel === 'high' ? `${colors.danger}50` : `${colors.warning}40`,
              },
            ]}
            onPress={() => router.push('/intelligence')}
            activeOpacity={0.85}
          >
            <View style={[styles.warningIcon, { backgroundColor: w.riskLevel === 'high' ? `${colors.danger}20` : `${colors.warning}20` }]}>
              <Ionicons
                name="warning"
                size={18}
                color={w.riskLevel === 'high' ? colors.danger : colors.warning}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.warningTitle, { color: w.riskLevel === 'high' ? colors.danger : colors.warning }]}>
                {w.title}
              </Text>
              <Text style={[styles.warningDesc, { color: colors.mutedForeground }]} numberOfLines={1}>
                {w.explanation}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={14} color={colors.mutedForeground} />
          </TouchableOpacity>
        ))}

        {/* Key Metrics */}
        <View style={styles.metricsGrid}>
          <MetricCard
            title={t('today_avg')}
            value={avgGlucose || '—'}
            unit={avgGlucose ? 'mg/dL' : undefined}
            color={avgGlucose ? avgColor : colors.mutedForeground}
            subtitle={avgGlucose ? `${today.length} ${t('readings')}` : t('no_data')}
            accentBg
          />
          <MetricCard
            title={t('est_hba1c')}
            value={hba1c || '—'}
            unit={hba1c ? '%' : undefined}
            color={hba1c ? hba1cColor : colors.mutedForeground}
            subtitle={hba1c ? (hba1c < 7 ? 'Excellent' : hba1c < 8 ? 'Good' : 'Review needed') : '90-day est.'}
            accentBg
          />
        </View>

        {/* Time In Range */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>{t('time_in_range')}</Text>
              <Text style={[styles.cardSubtitle, { color: colors.mutedForeground }]}>{t('last_14_days')}</Text>
            </View>
            <View style={[styles.tirBadge, { backgroundColor: tir.inRange >= 70 ? `${colors.success}20` : `${colors.warning}20` }]}>
              <Text style={[styles.tirBadgeText, { color: tir.inRange >= 70 ? colors.success : colors.warning }]}>
                {tir.inRange}% in range
              </Text>
            </View>
          </View>

          <View style={styles.tirContent}>
            <CircularProgress
              percentage={tir.inRange}
              size={110}
              strokeWidth={11}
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
                <View key={label} style={styles.tirRow}>
                  <Text style={[styles.tirLabel, { color: colors.mutedForeground }]}>{label}</Text>
                  <View style={[styles.tirTrack, { backgroundColor: colors.muted }]}>
                    <View style={[styles.tirFill, { width: `${value}%` as any, backgroundColor: color }]} />
                  </View>
                  <Text style={[styles.tirValue, { color }]}>{value}%</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Glucose Chart */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>7-Day Trend</Text>
              <Text style={[styles.cardSubtitle, { color: colors.mutedForeground }]}>Glucose readings</Text>
            </View>
          </View>
          <GlucoseChart
            readings={glucoseReadings}
            days={7}
            targetMin={user?.targetMin ?? 70}
            targetMax={user?.targetMax ?? 180}
            height={160}
          />
        </View>

        {/* Medication Adherence */}
        <View style={styles.metricsGrid}>
          <MetricCard
            title={t('med_adherence')}
            value={`${adherence}%`}
            color={adherence >= 80 ? colors.success : adherence >= 60 ? colors.warning : colors.danger}
            subtitle={adherence >= 80 ? 'On track' : adherence >= 60 ? 'Keep going' : 'Needs attention'}
            icon={<Ionicons name="medical" size={14} color={adherence >= 80 ? colors.success : colors.warning} />}
            accentBg
          />
          <MetricCard
            title="Today's Readings"
            value={today.length}
            color={colors.primary}
            subtitle={today.length > 0 ? 'Logged today' : 'None yet'}
            icon={<Ionicons name="water" size={14} color={colors.primary} />}
            onPress={() => router.push('/glucose')}
          />
        </View>

        {/* Quick Actions */}
        <SectionHeader title={t('quick_actions')} />
        <View style={styles.actionsRow}>
          {[
            { label: t('log_glucose'), icon: 'water', color: colors.primary, bg: `${colors.primary}18`, onPress: () => setLogModal(true) },
            { label: 'AI Insights', icon: 'bulb', color: colors.accent, bg: `${colors.accent}18`, onPress: () => router.push('/intelligence') },
            { label: 'Analytics', icon: 'stats-chart', color: '#8B5CF6', bg: '#8B5CF618', onPress: () => router.push('/analytics') },
          ].map(action => (
            <TouchableOpacity
              key={action.label}
              style={[styles.actionBtn, { backgroundColor: action.bg, borderColor: `${action.color}30` }]}
              onPress={action.onPress}
              activeOpacity={0.8}
            >
              <View style={[styles.actionIconBox, { backgroundColor: action.color }]}>
                <Ionicons name={action.icon as any} size={20} color="#FFFFFF" />
              </View>
              <Text style={[styles.actionLabel, { color: colors.foreground }]}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Readings */}
        <SectionHeader
          title={t('recent_readings')}
          onPress={() => router.push('/glucose')}
          actionLabel="See all"
        />
        {lastFive.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.emptyIcon, { backgroundColor: `${colors.primary}15` }]}>
              <Ionicons name="water-outline" size={28} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No readings yet</Text>
            <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
              {t('no_readings_yet')}
            </Text>
            <TouchableOpacity
              style={[styles.emptyAction, { backgroundColor: colors.primary }]}
              onPress={() => setLogModal(true)}
              activeOpacity={0.85}
            >
              <Text style={styles.emptyActionText}>Log First Reading</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.readingsList}>
            {lastFive.map((r, idx) => {
              const status = getGlucoseStatus(r.value, user?.targetMin, user?.targetMax);
              const statusColor = getStatusColor(status);
              return (
                <View
                  key={r.id}
                  style={[
                    styles.readingRow,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                    idx === 0 && styles.readingRowFirst,
                  ]}
                >
                  <View style={[styles.readingDot, { backgroundColor: statusColor, shadowColor: statusColor }]} />
                  <View style={styles.readingInfo}>
                    <Text style={[styles.readingValue, { color: statusColor }]}>
                      {r.value} <Text style={[styles.readingUnit, { color: colors.mutedForeground }]}>mg/dL</Text>
                    </Text>
                    <Text style={[styles.readingMeta, { color: colors.mutedForeground }]}>
                      {r.timing?.replace('_', ' ')} · {new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                  <View style={[styles.statusTag, { backgroundColor: `${statusColor}15`, borderColor: `${statusColor}30` }]}>
                    <Text style={[styles.statusTagText, { color: statusColor }]}>{status.replace('_', ' ')}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* FAB */}
      <View style={[styles.fab, { bottom: bottomPad + 100 }]}>
        <TouchableOpacity
          onPress={() => setLogModal(true)}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={['#6B8BFF', '#4F6EF7']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.fabGradient}
          >
            <Ionicons name="add" size={28} color="#FFFFFF" />
          </LinearGradient>
        </TouchableOpacity>
      </View>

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
  headerGradient: { paddingHorizontal: 20, paddingBottom: 16, overflow: 'hidden' },
  headerGlow: {
    position: 'absolute', top: -60, right: -40,
    width: 180, height: 180, borderRadius: 90, opacity: 0.15,
  },
  headerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingTop: 14, marginBottom: 14 },
  rowReverse: { flexDirection: 'row-reverse' },
  greeting: { fontSize: 13, color: 'rgba(255,255,255,0.55)', fontFamily: 'Inter_400Regular' },
  userName: { fontSize: 28, color: '#FFFFFF', fontFamily: 'Inter_700Bold', marginTop: 1, letterSpacing: -0.8 },
  headerActions: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 4 },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  badge: {
    position: 'absolute', top: -2, right: -2,
    backgroundColor: '#EF4444', borderRadius: 8,
    minWidth: 15, height: 15,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: '#0D1B3E',
  },
  badgeText: { color: '#FFF', fontSize: 8, fontFamily: 'Inter_700Bold' },
  scorePill: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1,
  },
  scoreDot: { width: 7, height: 7, borderRadius: 3.5 },
  scorePillText: { flex: 1, fontSize: 13, color: 'rgba(255,255,255,0.75)', fontFamily: 'Inter_400Regular' },
  scorePillValue: { fontFamily: 'Inter_700Bold' },
  scorePillMax: { color: 'rgba(255,255,255,0.4)', fontFamily: 'Inter_400Regular' },
  scorePillBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  scorePillBadgeText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  content: { paddingHorizontal: 16, paddingTop: 16, gap: 14 },
  warningCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 16, padding: 14, borderWidth: 1.5,
  },
  warningIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  warningTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold', marginBottom: 2 },
  warningDesc: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  metricsGrid: { flexDirection: 'row', gap: 12 },
  card: { borderRadius: 20, padding: 18, borderWidth: 1, gap: 16 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold', letterSpacing: -0.3 },
  cardSubtitle: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },
  tirBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  tirBadgeText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  tirContent: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  tirBars: { flex: 1, gap: 7 },
  tirRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tirLabel: { fontSize: 10, fontFamily: 'Inter_400Regular', width: 56 },
  tirTrack: { flex: 1, height: 5, borderRadius: 3, overflow: 'hidden' },
  tirFill: { height: '100%', borderRadius: 3 },
  tirValue: { fontSize: 10, fontFamily: 'Inter_700Bold', width: 30, textAlign: 'right' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 17, fontFamily: 'Inter_700Bold', letterSpacing: -0.4 },
  sectionAction: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  actionsRow: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1, borderRadius: 16, padding: 14, alignItems: 'center', gap: 10, borderWidth: 1 },
  actionIconBox: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: 11, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  emptyCard: {
    borderRadius: 20, padding: 28, borderWidth: 1,
    alignItems: 'center', gap: 12,
  },
  emptyIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  emptySubtitle: { fontSize: 13, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  emptyAction: {
    marginTop: 4, paddingHorizontal: 20, paddingVertical: 10,
    borderRadius: 12,
  },
  emptyActionText: { color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  readingsList: { gap: 8 },
  readingRow: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 14, padding: 14, borderWidth: 1, gap: 12,
  },
  readingRowFirst: { borderWidth: 1.5 },
  readingDot: {
    width: 11, height: 11, borderRadius: 5.5,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5, shadowRadius: 4,
    elevation: 2,
  },
  readingInfo: { flex: 1, gap: 2 },
  readingValue: { fontSize: 18, fontFamily: 'Inter_700Bold', letterSpacing: -0.5 },
  readingUnit: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  readingMeta: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  statusTag: {
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 8, borderWidth: 1,
  },
  statusTagText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', textTransform: 'capitalize' },
  fab: {
    position: 'absolute', right: 20,
    shadowColor: '#4F6EF7',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4, shadowRadius: 16,
    elevation: 12,
  },
  fabGradient: {
    width: 58, height: 58, borderRadius: 29,
    alignItems: 'center', justifyContent: 'center',
  },
});
