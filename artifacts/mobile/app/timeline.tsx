import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { TimelineEvent } from '@/types';
import { getGlucoseStatus, getStatusColor } from '@/utils/calculations';

const EVENT_CONFIG: Record<TimelineEvent['type'], { color: string; icon: keyof typeof Ionicons.glyphMap; label: string }> = {
  glucose: { color: '#2563EB', icon: 'water', label: 'Glucose' },
  medication: { color: '#10B981', icon: 'medical', label: 'Medication' },
  meal: { color: '#F97316', icon: 'restaurant', label: 'Meal' },
  journal: { color: '#8B5CF6', icon: 'book', label: 'Journal' },
  alert: { color: '#EF4444', icon: 'warning', label: 'Alert' },
  insulin: { color: '#14B8A6', icon: 'pulse', label: 'Insulin' },
};

type FilterType = TimelineEvent['type'] | 'all';

export default function TimelineScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { glucoseReadings, medicationLogs, medications, journalEntries } = useData();
  const { user } = useAuth();
  const [filter, setFilter] = useState<FilterType>('all');

  const events = useMemo((): TimelineEvent[] => {
    const result: TimelineEvent[] = [];

    for (const r of glucoseReadings) {
      const status = getGlucoseStatus(r.value, user?.targetMin, user?.targetMax);
      const isCritical = status === 'very_low' || status === 'very_high';
      result.push({
        id: `glucose-${r.id}`,
        type: 'glucose',
        timestamp: r.timestamp,
        title: `Glucose: ${r.value} mg/dL`,
        subtitle: r.timing.replace('_', ' '),
        value: `${r.value}`,
        severity: isCritical ? 'danger' : status !== 'normal' ? 'warning' : 'normal',
      });
      if (r.carbs) {
        result.push({
          id: `meal-${r.id}`,
          type: 'meal',
          timestamp: new Date(new Date(r.timestamp).getTime() - 5 * 60 * 1000).toISOString(),
          title: `Meal — ${r.carbs}g carbs`,
          severity: 'normal',
        });
      }
      if (r.insulinDose) {
        result.push({
          id: `insulin-${r.id}`,
          type: 'insulin',
          timestamp: r.timestamp,
          title: `Insulin: ${r.insulinDose} units`,
          severity: 'normal',
        });
      }
    }

    for (const log of medicationLogs.filter(l => l.status === 'taken')) {
      const med = medications.find(m => m.id === log.medicationId);
      if (med && log.takenAt) {
        result.push({
          id: `med-${log.id}`,
          type: 'medication',
          timestamp: log.takenAt,
          title: `${med.name} ${med.dose}${med.unit}`,
          subtitle: 'Taken',
          severity: 'normal',
        });
      }
    }

    for (const entry of journalEntries) {
      result.push({
        id: `journal-${entry.id}`,
        type: 'journal',
        timestamp: entry.timestamp,
        title: entry.symptoms.length > 0 ? `Symptom: ${entry.symptoms[0]}` : 'Journal entry',
        subtitle: entry.aiCategory ? `AI: ${entry.aiCategory}` : undefined,
        severity: entry.aiSeverity === 'high' ? 'danger' : entry.aiSeverity === 'medium' ? 'warning' : 'normal',
      });
    }

    return result.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [glucoseReadings, medicationLogs, medications, journalEntries, user]);

  const filtered = useMemo(() =>
    filter === 'all' ? events : events.filter(e => e.type === filter),
    [events, filter]
  );

  const groupedByDay = useMemo(() => {
    const groups: { date: string; events: TimelineEvent[] }[] = [];
    let currentDate = '';
    for (const e of filtered) {
      const day = new Date(e.timestamp).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
      if (day !== currentDate) {
        currentDate = day;
        groups.push({ date: day, events: [] });
      }
      groups[groups.length - 1].events.push(e);
    }
    return groups;
  }, [filtered]);

  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.filterBar, { borderBottomColor: colors.border }]}>
        <FlatList
          data={['all', ...Object.keys(EVENT_CONFIG)] as FilterType[]}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterList}
          keyExtractor={i => i}
          renderItem={({ item }) => {
            const config = item === 'all' ? null : EVENT_CONFIG[item as TimelineEvent['type']];
            const active = filter === item;
            return (
              <TouchableOpacity
                style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.card },
                  active && { backgroundColor: config?.color ?? colors.primary, borderColor: 'transparent' }]}
                onPress={() => setFilter(item)}
              >
                {config && <Ionicons name={config.icon} size={12} color={active ? '#FFF' : config.color} />}
                <Text style={[styles.filterChipText, { color: active ? '#FFF' : colors.mutedForeground }]}>
                  {item === 'all' ? 'All Events' : config?.label ?? item}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      <FlatList
        data={groupedByDay}
        keyExtractor={g => g.date}
        contentContainerStyle={[styles.content, { paddingBottom: botPad + 40 }]}
        scrollEnabled={groupedByDay.length > 0}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="time-outline" size={40} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No events in timeline</Text>
          </View>
        }
        renderItem={({ item: group }) => (
          <View style={styles.dayGroup}>
            <View style={styles.dayHeader}>
              <View style={[styles.dayLine, { backgroundColor: colors.border }]} />
              <Text style={[styles.dayLabel, { color: colors.mutedForeground, backgroundColor: colors.background }]}>
                {group.date}
              </Text>
              <View style={[styles.dayLine, { backgroundColor: colors.border }]} />
            </View>
            {group.events.map((event, idx) => {
              const config = EVENT_CONFIG[event.type];
              const isLast = idx === group.events.length - 1;
              return (
                <View key={event.id} style={styles.eventRow}>
                  <View style={styles.eventLeft}>
                    <Text style={[styles.eventTime, { color: colors.mutedForeground }]}>
                      {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                    {!isLast && <View style={[styles.eventLine, { backgroundColor: colors.border }]} />}
                  </View>
                  <View style={[styles.eventDot, { backgroundColor: `${config.color}20`, borderColor: config.color }]}>
                    <Ionicons name={config.icon} size={14} color={config.color} />
                  </View>
                  <View style={[styles.eventCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={[styles.eventTitle, { color: colors.foreground }]}>{event.title}</Text>
                    {event.subtitle && (
                      <Text style={[styles.eventSubtitle, { color: colors.mutedForeground }]}>{event.subtitle}</Text>
                    )}
                    {event.severity === 'danger' && (
                      <View style={[styles.severityBadge, { backgroundColor: '#EF444415' }]}>
                        <Text style={[styles.severityText, { color: '#EF4444' }]}>Alert</Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  filterBar: { borderBottomWidth: 1 },
  filterList: { padding: 12, gap: 8 },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  filterChipText: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  content: { padding: 16, gap: 8 },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 15, fontFamily: 'Inter_400Regular' },
  dayGroup: { gap: 6 },
  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 8 },
  dayLine: { flex: 1, height: 1 },
  dayLabel: { fontSize: 12, fontFamily: 'Inter_600SemiBold', paddingHorizontal: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  eventRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  eventLeft: { width: 48, alignItems: 'flex-end', paddingTop: 14 },
  eventTime: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  eventLine: { width: 1, flex: 1, marginTop: 4 },
  eventDot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, marginTop: 10 },
  eventCard: { flex: 1, borderRadius: 12, padding: 12, borderWidth: 1, gap: 3 },
  eventTitle: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  eventSubtitle: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  severityBadge: { alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginTop: 2 },
  severityText: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
});
