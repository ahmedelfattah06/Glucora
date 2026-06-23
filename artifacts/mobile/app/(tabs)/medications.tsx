import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal,
  TextInput, Platform, Alert, Switch,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useData } from '@/context/DataContext';
import { Medication, MedicationLog } from '@/types';
import { generateId } from '@/utils/storage';

const MED_COLORS = ['#2563EB', '#14B8A6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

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
    await addMedication({
      name, type, dose: parseFloat(dose), unit, frequency,
      scheduledTimes: getScheduledTimes(),
      startDate: today,
      color: selectedColor,
      isActive: true,
    });
    setName(''); setDose(''); setType('pill'); setFrequency('daily');
    setSelectedColor(MED_COLORS[0]);
    setAddModal(false);
  };

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 10, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Medications</Text>
        <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.primary }]} onPress={() => setAddModal(true)}>
          <Ionicons name="add" size={22} color="#FFF" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: botPad + 100 }]}>
        <View style={[styles.adherenceCard, { backgroundColor: colors.primary }]}>
          <View style={styles.adherenceTop}>
            <Text style={styles.adherenceLabel}>Today's Adherence</Text>
            <Text style={styles.adherenceValue}>{adherence}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${adherence}%` as any }]} />
          </View>
          <Text style={styles.adherenceDetail}>{takenToday} of {totalToday} doses taken</Text>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Today's Schedule</Text>
        {schedule.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="medical-outline" size={36} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No medications scheduled for today</Text>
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
                <View style={[styles.eventCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={[styles.eventColorBar, { backgroundColor: event.med.color }]} />
                  <View style={styles.eventContent}>
                    <Text style={[styles.eventName, { color: colors.foreground }]}>{event.med.name}</Text>
                    <Text style={[styles.eventDose, { color: colors.mutedForeground }]}>
                      {event.med.dose} {event.med.unit}
                    </Text>
                  </View>
                  {taken ? (
                    <View style={[styles.takenBadge, { backgroundColor: `${colors.success}15` }]}>
                      <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                    </View>
                  ) : missed ? (
                    <View style={[styles.takenBadge, { backgroundColor: `${colors.danger}15` }]}>
                      <Ionicons name="close-circle" size={20} color={colors.danger} />
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.takeBtn, { backgroundColor: event.med.color }]}
                      onPress={() => handleMarkTaken(event.med, event.scheduledTime)}
                    >
                      <Text style={styles.takeBtnText}>Take</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        )}

        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>All Medications</Text>
        {medications.filter(m => m.isActive).map(med => (
          <View key={med.id} style={[styles.medCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.medColorDot, { backgroundColor: med.color }]} />
            <View style={styles.medInfo}>
              <Text style={[styles.medName, { color: colors.foreground }]}>{med.name}</Text>
              <Text style={[styles.medDetails, { color: colors.mutedForeground }]}>
                {med.dose} {med.unit} · {med.frequency.replace('_', ' ')} · {med.scheduledTimes.join(', ')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => Alert.alert('Delete', `Remove ${med.name}?`, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => deleteMedication(med.id) },
              ])}
            >
              <Ionicons name="trash-outline" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      <Modal visible={addModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setAddModal(false)}>
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <TouchableOpacity onPress={() => setAddModal(false)}>
              <Ionicons name="close" size={24} color={colors.mutedForeground} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Add Medication</Text>
            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleAddMed}>
              <Text style={styles.saveBtnText}>Add</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>NAME</Text>
            <TextInput
              style={[styles.fieldInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
              value={name}
              onChangeText={setName}
              placeholder="Medication name"
              placeholderTextColor={colors.mutedForeground}
            />

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>TYPE</Text>
            <View style={styles.row}>
              {(['pill', 'injection', 'insulin'] as const).map(t => (
                <TouchableOpacity
                  key={t}
                  style={[styles.optBtn, { borderColor: colors.border, backgroundColor: colors.card },
                    type === t && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                  onPress={() => setType(t)}
                >
                  <Text style={[styles.optBtnText, { color: type === t ? '#FFF' : colors.foreground }]}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>DOSE</Text>
            <View style={styles.row}>
              <TextInput
                style={[styles.fieldInput, { flex: 1, backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                value={dose}
                onChangeText={setDose}
                placeholder="Amount"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="decimal-pad"
              />
              <TextInput
                style={[styles.fieldInput, { width: 80, backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                value={unit}
                onChangeText={setUnit}
                placeholder="mg"
                placeholderTextColor={colors.mutedForeground}
              />
            </View>

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>FREQUENCY</Text>
            <View style={styles.row}>
              {([
                { key: 'daily', label: 'Daily' },
                { key: 'twice_daily', label: '2x Daily' },
                { key: 'three_times_daily', label: '3x Daily' },
                { key: 'weekly', label: 'Weekly' },
              ] as const).map(f => (
                <TouchableOpacity
                  key={f.key}
                  style={[styles.optBtn, { borderColor: colors.border, backgroundColor: colors.card },
                    frequency === f.key && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                  onPress={() => setFrequency(f.key)}
                >
                  <Text style={[styles.optBtnText, { color: frequency === f.key ? '#FFF' : colors.foreground }]}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>TIMES</Text>
            <View style={styles.row}>
              <TextInput style={[styles.timeInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                value={time1} onChangeText={setTime1} placeholder="08:00" placeholderTextColor={colors.mutedForeground} />
              {(frequency === 'twice_daily' || frequency === 'three_times_daily') && (
                <TextInput style={[styles.timeInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                  value={time2} onChangeText={setTime2} placeholder="20:00" placeholderTextColor={colors.mutedForeground} />
              )}
              {frequency === 'three_times_daily' && (
                <TextInput style={[styles.timeInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                  value={time3} onChangeText={setTime3} placeholder="13:00" placeholderTextColor={colors.mutedForeground} />
              )}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>COLOR</Text>
            <View style={styles.colorRow}>
              {MED_COLORS.map(c => (
                <TouchableOpacity key={c} style={[styles.colorBtn, { backgroundColor: c }, selectedColor === c && styles.colorBtnSelected]}
                  onPress={() => setSelectedColor(c)}>
                  {selectedColor === c && <Ionicons name="checkmark" size={16} color="#FFF" />}
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 28, fontFamily: 'Inter_700Bold' },
  addBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, gap: 14 },
  adherenceCard: { borderRadius: 18, padding: 20, gap: 10 },
  adherenceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  adherenceLabel: { color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_500Medium', fontSize: 14 },
  adherenceValue: { color: '#FFF', fontFamily: 'Inter_700Bold', fontSize: 32 },
  progressTrack: { height: 8, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#FFF', borderRadius: 4 },
  adherenceDetail: { color: 'rgba(255,255,255,0.7)', fontFamily: 'Inter_400Regular', fontSize: 13 },
  sectionTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  emptyCard: { borderRadius: 14, padding: 32, borderWidth: 1, alignItems: 'center', gap: 10 },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  eventRow: { flexDirection: 'row', gap: 12 },
  timelineLeft: { width: 50, alignItems: 'center', paddingTop: 12 },
  eventTime: { fontSize: 11, fontFamily: 'Inter_500Medium', textAlign: 'center' },
  timelineLine: { width: 1, flex: 1, marginTop: 4 },
  eventCard: { flex: 1, flexDirection: 'row', borderRadius: 14, overflow: 'hidden', borderWidth: 1, alignItems: 'center' },
  eventColorBar: { width: 4, alignSelf: 'stretch' },
  eventContent: { flex: 1, padding: 14, gap: 2 },
  eventName: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  eventDose: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  takenBadge: { padding: 12, alignItems: 'center', justifyContent: 'center' },
  takeBtn: { margin: 10, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  takeBtnText: { color: '#FFF', fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  medCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14, borderWidth: 1, gap: 12 },
  medColorDot: { width: 12, height: 12, borderRadius: 6 },
  medInfo: { flex: 1, gap: 2 },
  medName: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  medDetails: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  modal: { flex: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingTop: Platform.OS === 'web' ? 72 : 16, borderBottomWidth: 1 },
  modalTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold' },
  saveBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  saveBtnText: { color: '#FFF', fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  modalContent: { padding: 20, gap: 10 },
  fieldLabel: { fontSize: 11, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.5, textTransform: 'uppercase', marginTop: 6 },
  fieldInput: { borderRadius: 12, borderWidth: 1, padding: 14, fontFamily: 'Inter_400Regular', fontSize: 15 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  optBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  optBtnText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  timeInput: { flex: 1, borderRadius: 12, borderWidth: 1, padding: 12, fontFamily: 'Inter_400Regular', fontSize: 15, textAlign: 'center' },
  colorRow: { flexDirection: 'row', gap: 10 },
  colorBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  colorBtnSelected: { borderWidth: 3, borderColor: '#FFFFFF' },
});
