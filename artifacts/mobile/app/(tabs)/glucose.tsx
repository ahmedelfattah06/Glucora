import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Platform, TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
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

  const handleSave = async (reading: Omit<GlucoseReading, 'id'>) => {
    await addGlucoseReading(reading);
    if (reading.value < 55) {
      setEmergencyGlucose(reading.value);
      setEmergencyVisible(true);
    }
  };

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const renderItem = ({ item }: { item: GlucoseReading }) => {
    const status = getGlucoseStatus(item.value, user?.targetMin, user?.targetMax);
    const statusColor = getStatusColor(status);
    return (
      <View style={[styles.readingCard, { backgroundColor: colors.card, borderColor: `${statusColor}40`, borderLeftColor: statusColor, borderLeftWidth: 4 }]}>
        <View style={styles.readingTop}>
          <Text style={[styles.readingValue, { color: statusColor }]}>{item.value}</Text>
          <Text style={[styles.readingUnit, { color: colors.mutedForeground }]}>mg/dL</Text>
          <View style={{ flex: 1 }} />
          <View style={[styles.timingBadge, { backgroundColor: `${colors.primary}15` }]}>
            <Text style={[styles.timingText, { color: colors.primary }]}>{TIMING_LABELS[item.timing]}</Text>
          </View>
        </View>
        <Text style={[styles.readingDate, { color: colors.mutedForeground }]}>
          {new Date(item.timestamp).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
          {' · '}
          {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
        {(item.carbs || item.insulinDose || item.exerciseMinutes) ? (
          <View style={styles.detailRow}>
            {item.carbs ? (
              <View style={styles.detailChip}>
                <Ionicons name="restaurant-outline" size={11} color={colors.mutedForeground} />
                <Text style={[styles.detailChipText, { color: colors.mutedForeground }]}>{item.carbs}g</Text>
              </View>
            ) : null}
            {item.insulinDose ? (
              <View style={styles.detailChip}>
                <Ionicons name="medical-outline" size={11} color={colors.mutedForeground} />
                <Text style={[styles.detailChipText, { color: colors.mutedForeground }]}>{item.insulinDose}u</Text>
              </View>
            ) : null}
            {item.exerciseMinutes ? (
              <View style={styles.detailChip}>
                <Ionicons name="fitness-outline" size={11} color={colors.mutedForeground} />
                <Text style={[styles.detailChipText, { color: colors.mutedForeground }]}>{item.exerciseMinutes}m</Text>
              </View>
            ) : null}
          </View>
        ) : null}
        {status === 'very_low' && (
          <Text style={[styles.alertText, { color: colors.danger }]}>Severe hypoglycemia</Text>
        )}
        {status === 'low' && (
          <Text style={[styles.alertText, { color: colors.warning }]}>Low — consider 15g carbs</Text>
        )}
        {status === 'very_high' && (
          <Text style={[styles.alertText, { color: colors.danger }]}>Very high — check ketones</Text>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 10, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Glucose Log</Text>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => setLogModal(true)}
        >
          <Ionicons name="add" size={22} color="#FFF" />
        </TouchableOpacity>
      </View>

      <View style={[styles.tabs, { borderBottomColor: colors.border }]}>
        {(['history', 'chart'] as const).map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.tabBtn, tab === t && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, { color: tab === t ? colors.primary : colors.mutedForeground }]}>
              {t === 'history' ? 'History' : 'Charts'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'chart' ? (
        <View style={[styles.chartContainer, { padding: 20 }]}>
          <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.chartTitle, { color: colors.foreground }]}>30-Day Trend</Text>
            <GlucoseChart
              readings={glucoseReadings}
              days={30}
              targetMin={user?.targetMin ?? 70}
              targetMax={user?.targetMax ?? 180}
              height={200}
            />
          </View>
        </View>
      ) : (
        <>
          <View style={[styles.filterBar, { paddingHorizontal: 16, paddingVertical: 10, gap: 8 }]}>
            <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
              <TextInput
                style={[styles.searchInput, { color: colors.foreground }]}
                value={search}
                onChangeText={setSearch}
                placeholder="Search by value..."
                placeholderTextColor={colors.mutedForeground}
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.filterChips}>
              {(['all', 'fasting', 'before_meal', 'after_meal', 'bedtime'] as const).map(f => (
                <TouchableOpacity
                  key={f}
                  style={[
                    styles.chip,
                    { borderColor: colors.border, backgroundColor: colors.card },
                    filter === f && { backgroundColor: colors.primary, borderColor: colors.primary },
                  ]}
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
            contentContainerStyle={[styles.list, { paddingBottom: botPad + 100 }]}
            scrollEnabled={filtered.length > 0}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Ionicons name="water-outline" size={40} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No readings found</Text>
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
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 28, fontFamily: 'Inter_700Bold' },
  addBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', borderBottomWidth: 1 },
  tabBtn: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabText: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  chartContainer: { flex: 1 },
  chartCard: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 12 },
  chartTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  filterBar: { gap: 8 },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 10, padding: 10,
    borderWidth: 1, gap: 8,
  },
  searchInput: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 14 },
  filterChips: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  chipText: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  list: { padding: 16, gap: 10 },
  readingCard: { borderRadius: 14, padding: 14, borderWidth: 1, gap: 6 },
  readingTop: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  readingValue: { fontSize: 26, fontFamily: 'Inter_700Bold' },
  readingUnit: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  timingBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  timingText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  readingDate: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  detailRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
  detailChip: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  detailChipText: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  alertText: { fontSize: 12, fontFamily: 'Inter_500Medium', marginTop: 2 },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 15, fontFamily: 'Inter_400Regular' },
});
