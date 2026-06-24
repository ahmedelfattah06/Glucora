import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal,
  TextInput, Platform, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useData } from '@/context/DataContext';
import { Medication, MedicationLog } from '@/types';
import { generateId } from '@/utils/storage';

const MED_COLORS = ['#4F6EF7', '#14B8A6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

const TYPE_ICONS: Record<string, string> = { pill: 'medical', injection: 'medkit', insulin: 'water' };

export default function MedicationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { medications, medicationLogs, markMedicationTaken, addMedication, deleteMedication } = useData();
  const [addModal, setAddModal] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<Medication['type']>('pill');
  const [dose, setDose] = useState('');
  const [unit, setUnit] = useState('mg');
  const [frequency, setFrequency] = useState<Medication['frequency']>('daily');
  const [time1, setTime1] = useState('08:00');
  const [time2, setTime2] = useState('20:00');
  const [time3, setTime3] = useState('13:00');
  const [selectedColor, setSelectedColor] = useState(MED_COLORS[0]);

  const today = new Date().toISOString().split('T')[0];
  const now = new Date();

  const todayLogs = useMemo(() => medicationLogs.filter(l => l.date === today), [medicationLogs, today]);

  const schedule = useMemo(() => {
    const events: Array<{
      med: Medication;
      scheduledTime: string;
      log: MedicationLog | undefined;
      isPast: boolean;
    }> = [];
    for (const med of medications.filter(m => m.isActive)) {
      for (const t of med.scheduledTimes) {
        const [h, m] = t.split(':').map(Number);
        const schedDate = new Date();
        schedDate.setHours(h, m, 0, 0);
        const log = todayLogs.find(l => l.medicationId === med.id && l.scheduledTime === t);
        events.push({ med, scheduledTime: t, log, isPast: schedDate < now });
      }
    }
    return events.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
  }, [medications, todayLogs, now]);

  const totalToday = schedule.length;
  const takenToday = schedule.filter(e => e.log?.status === 'taken').length;
  const adherence = totalToday > 0 ? Math.round((takenToday / totalToday) * 100) : 100;
  const adherenceColor = adherence >= 80 ? '#34D399' : adherence >= 60 ? '#FBBF24' : '#F87171';

  const handleMarkTaken = async (med: Medication, time: string) => {
    if (Platform.OS !== 'web') await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await markMedicationTaken(med.id, today, time);
  };

  const getScheduledTimes = () => {
    if (frequency === 'daily') return [time1];
    if (frequency === 'twice_daily') return [time1, time2];
    if (frequency === 'three_times_daily') return [time1, time3, time2];
    return [time1];
  };

  const handleAddMed = async () => {
    if (!name || !dose) { Alert.alert('Error', 'Name and dose are required'); return; }
    await addMedication({ name, type, dose: parseFloat(dose), unit, frequency, scheduledTimes: getScheduledTimes(), startDate: today, color: selectedColor, isActive: true });
    setName(''); setDose(''); setType('pill'); setFrequency('daily'); setSelectedColor(MED_COLORS[0]);
    setAddModal(false);
  };

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <LinearGradient colors={['#060D1F', '#0D1B3E']} style={[styles.header, { paddingTop: topPad + 10 }]}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Medications</Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => setAddModal(true)} activeOpacity={0.85}>
            <LinearGradient colors={['#6B8BFF', '#4F6EF7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.addBtnGradient}>
              <Ionicons name="add" size={22} color="#FFF" />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Adherence strip */}
        <View style={styles.adherenceStrip}>
          <View style={styles.adherenceLeft}>
            <Text style={styles.adherenceTitle}>Today's Adherence</Text>
            <Text style={[styles.adherenceValue, { color: adherenceColor }]}>{adherence}%</Text>
          </View>
          <View style={styles.adherenceRight}>
            <View style={[styles.progressTrack, { backgroundColor: 'rgba(255,255,255,0.12)' }]}>
              <View style={[styles.progressFill, { width: `${adherence}%` as any, backgroundColor: adherenceColor }]} />
            </View>
            <Text style={styles.adherenceDetail}>{takenToday} of {totalToday} doses taken today</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: botPad + 110 }]}>
        {/* Today's Schedule */}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Today's Schedule</Text>

        {schedule.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.emptyIcon, { backgroundColor: `${colors.primary}15` }]}>
              <Ionicons name="medical-outline" size={28} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No medications scheduled</Text>
            <Text style={[styles.emptyHint, { color: colors.mutedForeground }]}>Add your first medication to see your daily schedule</Text>
            <TouchableOpacity style={[styles.emptyBtn, { backgroundColor: colors.primary }]} onPress={() => setAddModal(true)}>
              <Text style={styles.emptyBtnText}>Add Medication</Text>
            </TouchableOpacity>
          </View>
        ) : (
          schedule.map((event, idx) => {
            const taken = event.log?.status === 'taken';
            const missed = event.log?.status === 'missed' || (!event.log && event.isPast);
            return (
              <View key={`${event.med.id}-${event.scheduledTime}-${idx}`} style={styles.eventRow}>
                <View style={styles.timelineLeft}>
                  <Text style={[styles.eventTime, { color: colors.mutedForeground }]}>{event.scheduledTime}</Text>
                  {idx < schedule.length - 1 && <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />}
                </View>
                <View style={[
                  styles.eventCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: taken ? `${colors.success}30` : missed ? `${colors.danger}30` : colors.border,
                    borderLeftColor: event.med.color, borderLeftWidth: 4,
                  },
                ]}>
                  <View style={[styles.medIconBox, { backgroundColor: `${event.med.color}15` }]}>
                    <Ionicons name={TYPE_ICONS[event.med.type] as any} size={18} color={event.med.color} />
                  </View>
                  <View style={styles.eventContent}>
                    <Text style={[styles.eventName, { color: colors.foreground }]}>{event.med.name}</Text>
                    <Text style={[styles.eventDose, { color: colors.mutedForeground }]}>
                      {event.med.dose} {event.med.unit} · {event.med.type}
                    </Text>
                  </View>
                  {taken ? (
                    <View style={[styles.statusBadge, { backgroundColor: `${colors.success}15` }]}>
                      <Ionicons name="checkmark-circle" size={22} color={colors.success} />
                    </View>
                  ) : missed ? (
                    <View style={[styles.statusBadge, { backgroundColor: `${colors.danger}15` }]}>
                      <Ionicons name="close-circle" size={22} color={colors.danger} />
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.takeBtn, { backgroundColor: event.med.color }]}
                      onPress={() => handleMarkTaken(event.med, event.scheduledTime)}
                      activeOpacity={0.85}
                    >
                      <Ionicons name="checkmark" size={14} color="#FFF" />
                      <Text style={styles.takeBtnText}>Take</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        )}

        {/* All medications */}
        {medications.filter(m => m.isActive).length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Active Medications</Text>
            {medications.filter(m => m.isActive).map(med => (
              <View key={med.id} style={[styles.medCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.medDot, { backgroundColor: med.color }]} />
                <View style={[styles.medIconBox, { backgroundColor: `${med.color}15` }]}>
                  <Ionicons name={TYPE_ICONS[med.type] as any} size={16} color={med.color} />
                </View>
                <View style={styles.medInfo}>
                  <Text style={[styles.medName, { color: colors.foreground }]}>{med.name}</Text>
                  <Text style={[styles.medDetails, { color: colors.mutedForeground }]}>
                    {med.dose} {med.unit} · {med.frequency.replace(/_/g, ' ')} · {med.scheduledTimes.join(', ')}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => Alert.alert('Remove Medication', `Remove ${med.name} from your schedule?`, [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Remove', style: 'destructive', onPress: () => deleteMedication(med.id) },
                  ])}
                >
                  <Ionicons name="trash-outline" size={17} color={colors.mutedForeground} />
                </TouchableOpacity>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {/* Add Modal */}
      <Modal visible={addModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setAddModal(false)}>
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border, paddingTop: Platform.OS === 'web' ? 72 : 16 }]}>
            <TouchableOpacity onPress={() => setAddModal(false)}>
              <Ionicons name="close" size={24} color={colors.mutedForeground} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Add Medication</Text>
            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleAddMed}>
              <Text style={styles.saveBtnText}>Add</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>NAME</Text>
              <TextInput style={[styles.fieldInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                value={name} onChangeText={setName} placeholder="Medication name" placeholderTextColor={colors.mutedForeground} />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>TYPE</Text>
              <View style={styles.optRow}>
                {(['pill', 'injection', 'insulin'] as const).map(t => (
                  <TouchableOpacity key={t} style={[styles.optBtn, { borderColor: type === t ? colors.primary : colors.border, backgroundColor: type === t ? `${colors.primary}15` : colors.card }]} onPress={() => setType(t)}>
                    <Ionicons name={TYPE_ICONS[t] as any} size={16} color={type === t ? colors.primary : colors.mutedForeground} />
                    <Text style={[styles.optBtnText, { color: type === t ? colors.primary : colors.foreground }]}>{t.charAt(0).toUpperCase() + t.slice(1)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>DOSE</Text>
              <View style={styles.optRow}>
                <TextInput style={[styles.fieldInput, { flex: 1, backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                  value={dose} onChangeText={setDose} placeholder="Amount" placeholderTextColor={colors.mutedForeground} keyboardType="decimal-pad" />
                <TextInput style={[styles.fieldInput, { width: 80, backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                  value={unit} onChangeText={setUnit} placeholder="mg" placeholderTextColor={colors.mutedForeground} />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>FREQUENCY</Text>
              <View style={styles.optRow}>
                {([{ key: 'daily', label: 'Daily' }, { key: 'twice_daily', label: '2× Daily' }, { key: 'three_times_daily', label: '3× Daily' }, { key: 'weekly', label: 'Weekly' }] as const).map(f => (
                  <TouchableOpacity key={f.key} style={[styles.optBtn, { borderColor: frequency === f.key ? colors.primary : colors.border, backgroundColor: frequency === f.key ? `${colors.primary}15` : colors.card }]} onPress={() => setFrequency(f.key)}>
                    <Text style={[styles.optBtnText, { color: frequency === f.key ? colors.primary : colors.foreground }]}>{f.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>SCHEDULED TIMES</Text>
              <View style={styles.optRow}>
                <TextInput style={[styles.timeInput, { flex: 1, backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                  value={time1} onChangeText={setTime1} placeholder="08:00" placeholderTextColor={colors.mutedForeground} />
                {(frequency === 'twice_daily' || frequency === 'three_times_daily') && (
                  <TextInput style={[styles.timeInput, { flex: 1, backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                    value={time2} onChangeText={setTime2} placeholder="20:00" placeholderTextColor={colors.mutedForeground} />
                )}
                {frequency === 'three_times_daily' && (
                  <TextInput style={[styles.timeInput, { flex: 1, backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                    value={time3} onChangeText={setTime3} placeholder="13:00" placeholderTextColor={colors.mutedForeground} />
                )}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>COLOR</Text>
              <View style={styles.colorRow}>
                {MED_COLORS.map(c => (
                  <TouchableOpacity key={c} style={[styles.colorBtn, { backgroundColor: c }, selectedColor === c && styles.colorBtnSelected]} onPress={() => setSelectedColor(c)}>
                    {selectedColor === c && <Ionicons name="checkmark" size={16} color="#FFF" />}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  headerTitle: { fontSize: 28, fontFamily: 'Inter_700Bold', color: '#FFFFFF', letterSpacing: -0.8 },
  addBtn: { borderRadius: 14, overflow: 'hidden', shadowColor: '#4F6EF7', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6 },
  addBtnGradient: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  adherenceStrip: { flexDirection: 'row', gap: 16, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 16, padding: 16 },
  adherenceLeft: { gap: 4, minWidth: 80 },
  adherenceTitle: { fontSize: 10, fontFamily: 'Inter_600SemiBold', color: 'rgba(255,255,255,0.5)', letterSpacing: 0.5, textTransform: 'uppercase' },
  adherenceValue: { fontSize: 32, fontFamily: 'Inter_700Bold', letterSpacing: -1 },
  adherenceRight: { flex: 1, gap: 8, justifyContent: 'center' },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  adherenceDetail: { fontSize: 11, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.45)' },
  content: { padding: 16, gap: 12 },
  sectionTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', letterSpacing: -0.4, marginTop: 4 },
  emptyCard: { borderRadius: 20, padding: 28, borderWidth: 1, alignItems: 'center', gap: 12 },
  emptyIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  emptyHint: { fontSize: 13, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  emptyBtn: { marginTop: 4, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12 },
  emptyBtnText: { color: '#FFF', fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  eventRow: { flexDirection: 'row', gap: 10 },
  timelineLeft: { width: 46, alignItems: 'center', paddingTop: 14 },
  eventTime: { fontSize: 11, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  timelineLine: { width: 1.5, flex: 1, marginTop: 6, borderRadius: 1 },
  eventCard: { flex: 1, flexDirection: 'row', borderRadius: 16, overflow: 'hidden', borderWidth: 1, alignItems: 'center', padding: 12, gap: 12 },
  medIconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', shrink: 0 } as any,
  eventContent: { flex: 1, gap: 2 },
  eventName: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  eventDose: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  statusBadge: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  takeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  takeBtnText: { color: '#FFF', fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  medCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 14, borderWidth: 1, gap: 10 },
  medDot: { width: 8, height: 8, borderRadius: 4, position: 'absolute', left: 0, top: 0, bottom: 0, marginVertical: 'auto' } as any,
  medInfo: { flex: 1, gap: 2 },
  medName: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  medDetails: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  deleteBtn: { padding: 6 },
  modal: { flex: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1 },
  modalTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold' },
  saveBtn: { paddingHorizontal: 18, paddingVertical: 9, borderRadius: 10 },
  saveBtnText: { color: '#FFF', fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  modalContent: { padding: 20, gap: 6 },
  fieldGroup: { gap: 8 },
  fieldLabel: { fontSize: 11, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.6, textTransform: 'uppercase' },
  fieldInput: { borderRadius: 14, borderWidth: 1, padding: 14, fontFamily: 'Inter_400Regular', fontSize: 15 },
  optRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  optBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12, borderWidth: 1 },
  optBtnText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  timeInput: { borderRadius: 14, borderWidth: 1, padding: 14, fontFamily: 'Inter_400Regular', fontSize: 15, textAlign: 'center' },
  colorRow: { flexDirection: 'row', gap: 12, paddingVertical: 4 },
  colorBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 3 },
  colorBtnSelected: { borderWidth: 3, borderColor: '#FFFFFF' },
});
