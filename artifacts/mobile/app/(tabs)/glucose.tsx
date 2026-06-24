import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Platform, TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { GlucoseLogModal } from '@/components/GlucoseLogModal';
import { EmergencyAlert } from '@/components/EmergencyAlert';
import { GlucoseChart } from '@/components/GlucoseChart';
import { GlucoseReading } from '@/types';
import { getStatusColor, getGlucoseStatus } from '@/utils/calculations';

const TIMING_LABELS: Record<GlucoseReading['timing'], string> = {
  fasting: 'Fasting',
  before_meal: 'Before Meal',
  after_meal: 'After Meal',
  bedtime: 'Bedtime',
};

const TIMING_ICONS: Record<GlucoseReading['timing'], string> = {
  fasting: 'moon',
  before_meal: 'restaurant-outline',
  after_meal: 'restaurant',
  bedtime: 'bed',
};

export default function GlucoseScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { glucoseReadings, addGlucoseReading } = useData();
  const [logModal, setLogModal] = useState(false);
  const [emergencyVisible, setEmergencyVisible] = useState(false);
  const [emergencyGlucose, setEmergencyGlucose] = useState(0);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | GlucoseReading['timing']>('all');
  const [tab, setTab] = useState<'history' | 'chart'>('history');

  const filtered = useMemo(() => {
    let items = [...glucoseReadings].reverse();
    if (filter !== 'all') items = items.filter(r => r.timing === filter);
    if (search) {
      const s = parseInt(search, 10);
      if (!isNaN(s)) items = items.filter(r => r.value === s || Math.abs(r.value - s) <= 10);
    }
    return items;
  }, [glucoseReadings, filter, search]);

  const stats = useMemo(() => {
    if (!glucoseReadings.length) return null;
    const vals = glucoseReadings.map(r => r.value);
    const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    const inRange = glucoseReadings.filter(r => r.value >= (user?.targetMin ?? 70) && r.value <= (user?.targetMax ?? 180)).length;
    const tir = Math.round((inRange / glucoseReadings.length) * 100);
    return { avg, tir, total: glucoseReadings.length };
  }, [glucoseReadings, user]);

  const handleSave = async (reading: Omit<GlucoseReading, 'id'>) => {
    await addGlucoseReading(reading);
    if (reading.value < 55) { setEmergencyGlucose(reading.value); setEmergencyVisible(true); }
  };

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const renderItem = ({ item, index }: { item: GlucoseReading; index: number }) => {
    const status = getGlucoseStatus(item.value, user?.targetMin, user?.targetMax);
    const statusColor = getStatusColor(status);
    const isFirst = index === 0;
    return (
      <View style={[
        styles.readingCard,
        {
          backgroundColor: colors.card,
          borderColor: isFirst ? `${statusColor}40` : colors.border,
          borderLeftColor: statusColor,
          borderLeftWidth: 3,
        },
      ]}>
        <View style={styles.readingTop}>
          <View style={styles.readingLeft}>
            <Text style={[styles.readingValue, { color: statusColor }]}>{item.value}</Text>
            <Text style={[styles.readingUnit, { color: colors.mutedForeground }]}>mg/dL</Text>
          </View>
          <View style={styles.readingRight}>
            <View style={[styles.timingBadge, { backgroundColor: `${statusColor}12` }]}>
              <Ionicons name={TIMING_ICONS[item.timing] as any} size={10} color={statusColor} />
              <Text style={[styles.timingText, { color: statusColor }]}>{TIMING_LABELS[item.timing]}</Text>
            </View>
            <Text style={[styles.readingDate, { color: colors.mutedForeground }]}>
              {new Date(item.timestamp).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
              {'  '}
              {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
        </View>
        {(item.carbs || item.insulinDose || item.exerciseMinutes) ? (
          <View style={styles.detailRow}>
            {item.carbs ? (
              <View style={[styles.detailChip, { backgroundColor: colors.muted }]}>
                <Ionicons name="restaurant-outline" size={10} color={colors.mutedForeground} />
                <Text style={[styles.detailChipText, { color: colors.mutedForeground }]}>{item.carbs}g carbs</Text>
              </View>
            ) : null}
            {item.insulinDose ? (
              <View style={[styles.detailChip, { backgroundColor: colors.muted }]}>
                <Ionicons name="medical-outline" size={10} color={colors.mutedForeground} />
                <Text style={[styles.detailChipText, { color: colors.mutedForeground }]}>{item.insulinDose}u insulin</Text>
              </View>
            ) : null}
            {item.exerciseMinutes ? (
              <View style={[styles.detailChip, { backgroundColor: colors.muted }]}>
                <Ionicons name="fitness-outline" size={10} color={colors.mutedForeground} />
                <Text style={[styles.detailChipText, { color: colors.mutedForeground }]}>{item.exerciseMinutes}min active</Text>
              </View>
            ) : null}
          </View>
        ) : null}
        {(status === 'very_low' || status === 'low' || status === 'very_high') && (
          <View style={[styles.alertBanner, { backgroundColor: `${statusColor}10` }]}>
            <Ionicons name="warning-outline" size={12} color={statusColor} />
            <Text style={[styles.alertText, { color: statusColor }]}>
              {status === 'very_low' ? 'Severe hypoglycemia — seek help immediately' :
               status === 'low' ? 'Low — consider 15g fast carbs' :
               'Very high — check ketones, contact provider'}
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <LinearGradient colors={['#060D1F', '#0D1B3E']} style={[styles.header, { paddingTop: topPad + 10 }]}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Glucose Log</Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => setLogModal(true)}
            activeOpacity={0.85}
          >
            <LinearGradient colors={['#6B8BFF', '#4F6EF7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.addBtnGradient}>
              <Ionicons name="add" size={22} color="#FFF" />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Stats strip */}
        {stats && (
          <View style={styles.statsStrip}>
            {[
              { label: 'Average', value: `${stats.avg} mg/dL`, color: '#FFFFFF' },
              { label: 'Time in Range', value: `${stats.tir}%`, color: stats.tir >= 70 ? '#34D399' : '#FBBF24' },
              { label: 'Total', value: String(stats.total), color: 'rgba(255,255,255,0.7)' },
            ].map((s, i) => (
              <View key={s.label} style={[styles.statItem, i > 0 && styles.statItemBorder]}>
                <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>
        )}
      </LinearGradient>

      {/* Tab bar */}
      <View style={[styles.tabBar, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        {(['history', 'chart'] as const).map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.tabBtn, tab === t && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
            onPress={() => setTab(t)}
          >
            <Ionicons
              name={t === 'history' ? 'list-outline' : 'stats-chart-outline'}
              size={16}
              color={tab === t ? colors.primary : colors.mutedForeground}
            />
            <Text style={[styles.tabText, { color: tab === t ? colors.primary : colors.mutedForeground }]}>
              {t === 'history' ? 'History' : 'Charts'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'chart' ? (
        <View style={styles.chartContainer}>
          <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.chartTitle, { color: colors.foreground }]}>30-Day Trend</Text>
            <Text style={[styles.chartSubtitle, { color: colors.mutedForeground }]}>Glucose readings over time</Text>
            <GlucoseChart
              readings={glucoseReadings}
              days={30}
              targetMin={user?.targetMin ?? 70}
              targetMax={user?.targetMax ?? 180}
              height={200}
              showDots={glucoseReadings.length < 20}
            />
          </View>
        </View>
      ) : (
        <>
          {/* Filter bar */}
          <View style={[styles.filterBar, { backgroundColor: colors.background }]}>
            <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="search-outline" size={15} color={colors.mutedForeground} />
              <TextInput
                style={[styles.searchInput, { color: colors.foreground }]}
                value={search}
                onChangeText={setSearch}
                placeholder="Search by value..."
                placeholderTextColor={colors.mutedForeground}
                keyboardType="number-pad"
              />
              {search ? (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={15} color={colors.mutedForeground} />
                </TouchableOpacity>
              ) : null}
            </View>
            <View style={styles.chips}>
              {(['all', 'fasting', 'before_meal', 'after_meal', 'bedtime'] as const).map(f => (
                <TouchableOpacity
                  key={f}
                  style={[styles.chip, { backgroundColor: filter === f ? colors.primary : colors.card, borderColor: filter === f ? colors.primary : colors.border }]}
                  onPress={() => setFilter(f)}
                >
                  <Text style={[styles.chipText, { color: filter === f ? '#FFF' : colors.mutedForeground }]}>
                    {f === 'all' ? 'All' : TIMING_LABELS[f]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <FlatList
            data={filtered}
            keyExtractor={i => i.id}
            renderItem={renderItem}
            contentContainerStyle={[styles.list, { paddingBottom: botPad + 110 }]}
            ListEmptyComponent={
              <View style={styles.empty}>
                <View style={[styles.emptyIcon, { backgroundColor: `${colors.primary}15` }]}>
                  <Ionicons name="water-outline" size={32} color={colors.primary} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No readings found</Text>
                <Text style={[styles.emptyHint, { color: colors.mutedForeground }]}>Log your first glucose reading to get started</Text>
                <TouchableOpacity
                  style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
                  onPress={() => setLogModal(true)}
                >
                  <Text style={styles.emptyBtnText}>Log Reading</Text>
                </TouchableOpacity>
              </View>
            }
          />
        </>
      )}

      <GlucoseLogModal visible={logModal} onClose={() => setLogModal(false)} onSave={handleSave} />
      <EmergencyAlert
        visible={emergencyVisible}
        glucoseValue={emergencyGlucose}
        emergencyPhone={user?.emergencyContactPhone}
        onDismiss={() => setEmergencyVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  headerTitle: { fontSize: 28, fontFamily: 'Inter_700Bold', color: '#FFFFFF', letterSpacing: -0.8 },
  addBtn: { borderRadius: 14, overflow: 'hidden', shadowColor: '#4F6EF7', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6 },
  addBtnGradient: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  statsStrip: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 14, padding: 14 },
  statItem: { flex: 1, alignItems: 'center', gap: 3 },
  statItemBorder: { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.1)' },
  statValue: { fontSize: 17, fontFamily: 'Inter_700Bold', letterSpacing: -0.5 },
  statLabel: { fontSize: 10, fontFamily: 'Inter_500Medium', color: 'rgba(255,255,255,0.45)', letterSpacing: 0.3 },
  tabBar: { flexDirection: 'row', borderBottomWidth: 1 },
  tabBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12 },
  tabText: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  chartContainer: { flex: 1, padding: 16 },
  chartCard: { borderRadius: 20, padding: 18, borderWidth: 1, gap: 12 },
  chartTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold', letterSpacing: -0.3 },
  chartSubtitle: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: -8 },
  filterBar: { paddingHorizontal: 16, paddingVertical: 12, gap: 10 },
  searchBox: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, gap: 8 },
  searchInput: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 14 },
  chips: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  chipText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  list: { paddingHorizontal: 16, paddingTop: 4, gap: 10 },
  readingCard: { borderRadius: 16, padding: 14, borderWidth: 1, gap: 8 },
  readingTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  readingLeft: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  readingValue: { fontSize: 28, fontFamily: 'Inter_700Bold', letterSpacing: -0.8 },
  readingUnit: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  readingRight: { alignItems: 'flex-end', gap: 4 },
  timingBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  timingText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  readingDate: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  detailRow: { flexDirection: 'row', gap: 6 },
  detailChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  detailChipText: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  alertBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, borderRadius: 8 },
  alertText: { fontSize: 12, fontFamily: 'Inter_500Medium', flex: 1 },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyIcon: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold', letterSpacing: -0.3 },
  emptyHint: { fontSize: 13, fontFamily: 'Inter_400Regular', textAlign: 'center', paddingHorizontal: 24 },
  emptyBtn: { marginTop: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 14 },
  emptyBtnText: { color: '#FFF', fontFamily: 'Inter_600SemiBold', fontSize: 15 },
});
