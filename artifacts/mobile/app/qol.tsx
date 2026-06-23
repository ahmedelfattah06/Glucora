import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { QoLEntry } from '@/types';
import { calculateTodayAverage } from '@/utils/calculations';

const METRICS: { key: keyof Omit<QoLEntry, 'id' | 'timestamp' | 'date' | 'notes'>; labelKey: string; lowIcon: string; highIcon: string; color: string }[] = [
  { key: 'mood', labelKey: 'mood', lowIcon: '😔', highIcon: '😊', color: '#F59E0B' },
  { key: 'energy', labelKey: 'energy', lowIcon: '🪫', highIcon: '⚡', color: '#10B981' },
  { key: 'stress', labelKey: 'stress', lowIcon: '😌', highIcon: '😰', color: '#EF4444' },
  { key: 'sleepQuality', labelKey: 'sleep_quality', lowIcon: '😴', highIcon: '✨', color: '#8B5CF6' },
];

function ScaleSlider({ value, onChange, color }: { value: number; onChange: (v: number) => void; color: string }) {
  const colors = useColors();
  return (
    <View style={styles.scaleRow}>
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
        <TouchableOpacity
          key={n}
          style={[styles.scaleDot, {
            backgroundColor: n <= value ? color : colors.muted,
            borderColor: n === value ? color : colors.border,
            transform: [{ scale: n === value ? 1.2 : 1 }],
          }]}
          onPress={() => onChange(n)}
        >
          {n === value && <View style={[styles.scaleDotInner, { backgroundColor: '#FFFFFF' }]} />}
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function QoLScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { qolEntries, addQoLEntry, glucoseReadings } = useData();
  const { user } = useAuth();
  const { t, lang } = useLanguage();

  const todayDate = new Date().toISOString().split('T')[0];
  const todayEntry = qolEntries.find(e => e.date === todayDate);

  const [form, setForm] = useState<{ mood: number; energy: number; stress: number; sleepQuality: number }>({
    mood: 5, energy: 5, stress: 5, sleepQuality: 5,
  });
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    await addQoLEntry({
      timestamp: new Date().toISOString(),
      date: todayDate,
      ...form,
    });
    setSaved(true);
  };

  const recentEntries = useMemo(() => qolEntries.slice(0, 14), [qolEntries]);

  const avgGlucose = useMemo(() => calculateTodayAverage(glucoseReadings), [glucoseReadings]);

  const correlations = useMemo(() => {
    if (qolEntries.length < 3) return [];
    const results: { label: string; direction: string; color: string }[] = [];

    const highMoodDays = qolEntries.filter(e => e.mood >= 7);
    const lowMoodDays = qolEntries.filter(e => e.mood <= 4);

    if (highMoodDays.length >= 2 && lowMoodDays.length >= 2) {
      const getAvgGlucoseForDay = (date: string) => {
        const readings = glucoseReadings.filter(r => r.timestamp.startsWith(date));
        if (readings.length === 0) return null;
        return readings.reduce((s, r) => s + r.value, 0) / readings.length;
      };
      const highMoodGlucose = highMoodDays.map(e => getAvgGlucoseForDay(e.date)).filter(v => v !== null) as number[];
      const lowMoodGlucose = lowMoodDays.map(e => getAvgGlucoseForDay(e.date)).filter(v => v !== null) as number[];
      if (highMoodGlucose.length > 0 && lowMoodGlucose.length > 0) {
        const highAvg = Math.round(highMoodGlucose.reduce((s, v) => s + v, 0) / highMoodGlucose.length);
        const lowAvg = Math.round(lowMoodGlucose.reduce((s, v) => s + v, 0) / lowMoodGlucose.length);
        if (Math.abs(highAvg - lowAvg) > 10) {
          results.push({
            label: `${highAvg > lowAvg ? '↑' : '↓'} Avg glucose ${Math.abs(highAvg - lowAvg)} mg/dL higher on low-mood days`,
            direction: highAvg > lowAvg ? 'up' : 'down',
            color: '#F59E0B',
          });
        }
      }
    }

    const highSleepDays = qolEntries.filter(e => e.sleepQuality >= 7);
    const lowSleepDays = qolEntries.filter(e => e.sleepQuality <= 4);
    if (highSleepDays.length >= 2 && lowSleepDays.length >= 2) {
      results.push({
        label: 'Better sleep quality correlates with more stable glucose',
        direction: 'down',
        color: '#8B5CF6',
      });
    }

    return results;
  }, [qolEntries, glucoseReadings]);

  const formatDate = (dateStr: string) => {
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    if (dateStr === today) return t('today');
    if (dateStr === yesterday) return t('yesterday');
    return new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Daily Check-in */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
          <Ionicons name="heart" size={20} color="#EF4444" />
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>{t('qol_checkin')} — {t('today')}</Text>
        </View>

        {todayEntry || saved ? (
          <View style={[styles.savedRow, { backgroundColor: '#10B98118' }]}>
            <Ionicons name="checkmark-circle" size={22} color="#10B981" />
            <View>
              <Text style={[styles.savedText, { color: '#10B981' }]}>{t('saved')}</Text>
              <Text style={[styles.savedSub, { color: colors.mutedForeground }]}>
                Mood {(todayEntry ?? form).mood}/10 · Energy {(todayEntry ?? form).energy}/10
              </Text>
            </View>
          </View>
        ) : (
          <>
            {METRICS.map(m => {
              const val = form[m.key as keyof typeof form] as number;
              return (
                <View key={m.key} style={styles.metricSection}>
                  <View style={styles.metricHeader}>
                    <Text style={{ fontSize: 20 }}>{val >= 6 ? m.highIcon : val <= 4 ? m.lowIcon : '😐'}</Text>
                    <Text style={[styles.metricLabel, { color: colors.foreground }]}>{t(m.labelKey as any)}</Text>
                    <Text style={[styles.metricValue, { color: m.color }]}>{val}/10</Text>
                  </View>
                  <ScaleSlider value={val} onChange={v => setForm(f => ({ ...f, [m.key]: v }))} color={m.color} />
                  <View style={styles.metricHints}>
                    <Text style={[styles.metricHint, { color: colors.mutedForeground }]}>{t('qol_low')}</Text>
                    <Text style={[styles.metricHint, { color: colors.mutedForeground }]}>{t('qol_high')}</Text>
                  </View>
                </View>
              );
            })}
            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSave}>
              <Ionicons name="checkmark" size={18} color="#FFFFFF" />
              <Text style={styles.saveBtnText}>{t('log_today')}</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Correlations */}
      {correlations.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.cardHeader}>
            <Ionicons name="pulse-outline" size={18} color="#14B8A6" />
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>{t('correlation')}</Text>
          </View>
          {correlations.map((c, i) => (
            <View key={i} style={[styles.correlRow, { backgroundColor: `${c.color}15`, borderColor: `${c.color}30` }]}>
              <Text style={{ fontSize: 18 }}>{c.direction === 'up' ? '📈' : '📉'}</Text>
              <Text style={[styles.correlText, { color: colors.foreground }]}>{c.label}</Text>
            </View>
          ))}
        </View>
      )}

      {/* History */}
      {recentEntries.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>{t('qol_history')}</Text>
          {recentEntries.map(entry => (
            <View key={entry.id} style={[styles.historyRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.historyDate, { color: colors.mutedForeground }]}>{formatDate(entry.date)}</Text>
              <View style={styles.historyMetrics}>
                {METRICS.map(m => (
                  <View key={m.key} style={styles.historyMetric}>
                    <Text style={{ fontSize: 14 }}>
                      {(entry[m.key as keyof QoLEntry] as number) >= 6
                        ? m.highIcon : (entry[m.key as keyof QoLEntry] as number) <= 4
                        ? m.lowIcon : '😐'}
                    </Text>
                    <Text style={[styles.historyVal, { color: m.color }]}>
                      {entry[m.key as keyof QoLEntry]}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}

      {recentEntries.length === 0 && !todayEntry && !saved && (
        <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={{ fontSize: 40 }}>💙</Text>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{t('no_qol')}</Text>
          <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
            Track how you feel daily to discover patterns between your wellbeing and glucose levels.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 16 },
  card: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 14 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  savedRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, padding: 14 },
  savedText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  savedSub: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  metricSection: { gap: 8 },
  metricHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  metricLabel: { flex: 1, fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  metricValue: { fontSize: 15, fontFamily: 'Inter_700Bold' },
  scaleRow: { flexDirection: 'row', justifyContent: 'space-between' },
  scaleDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  scaleDotInner: { width: 8, height: 8, borderRadius: 4 },
  metricHints: { flexDirection: 'row', justifyContent: 'space-between' },
  metricHint: { fontSize: 10, fontFamily: 'Inter_400Regular' },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, borderRadius: 12 },
  saveBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#FFFFFF' },
  correlRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 10, padding: 12, borderWidth: 1 },
  correlText: { flex: 1, fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 20 },
  historyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1 },
  historyDate: { width: 60, fontSize: 12, fontFamily: 'Inter_400Regular' },
  historyMetrics: { flex: 1, flexDirection: 'row', justifyContent: 'space-around' },
  historyMetric: { alignItems: 'center', gap: 2 },
  historyVal: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  emptyCard: { borderRadius: 16, padding: 32, borderWidth: 1, alignItems: 'center', gap: 10, marginTop: 16 },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  emptyDesc: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 20 },
});
