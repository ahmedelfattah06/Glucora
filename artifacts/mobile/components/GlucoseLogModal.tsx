import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GlucoseReading } from '@/types';
import { useColors } from '@/hooks/useColors';
import * as Haptics from 'expo-haptics';

interface GlucoseLogModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (reading: Omit<GlucoseReading, 'id'>) => void;
}

const TIMINGS = [
  { key: 'fasting', label: 'Fasting' },
  { key: 'before_meal', label: 'Before Meal' },
  { key: 'after_meal', label: 'After Meal' },
  { key: 'bedtime', label: 'Bedtime' },
] as const;

export function GlucoseLogModal({ visible, onClose, onSave }: GlucoseLogModalProps) {
  const colors = useColors();
  const [glucose, setGlucose] = useState('');
  const [timing, setTiming] = useState<GlucoseReading['timing']>('fasting');
  const [insulin, setInsulin] = useState('');
  const [carbs, setCarbs] = useState('');
  const [exercise, setExercise] = useState('');
  const [sleep, setSleep] = useState('');
  const [stress, setStress] = useState('5');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const reset = () => {
    setGlucose(''); setTiming('fasting'); setInsulin(''); setCarbs('');
    setExercise(''); setSleep(''); setStress('5'); setNotes(''); setError('');
  };

  const handleSave = () => {
    const val = parseInt(glucose, 10);
    if (!glucose || isNaN(val) || val < 20 || val > 600) {
      setError('Please enter a valid glucose value (20–600 mg/dL)');
      return;
    }
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onSave({
      value: val,
      timestamp: new Date().toISOString(),
      timing,
      insulinDose: insulin ? parseFloat(insulin) : undefined,
      carbs: carbs ? parseFloat(carbs) : undefined,
      exerciseMinutes: exercise ? parseFloat(exercise) : undefined,
      sleepHours: sleep ? parseFloat(sleep) : undefined,
      stressLevel: stress ? parseInt(stress, 10) : undefined,
      notes: notes || undefined,
    });
    reset();
    onClose();
  };

  const stressVal = parseInt(stress || '5', 10);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => { reset(); onClose(); }}>
            <Ionicons name="close" size={24} color={colors.mutedForeground} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.foreground }]}>Log Glucose</Text>
          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSave}>
            <Text style={styles.saveBtnText}>Save</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer} keyboardShouldPersistTaps="handled">
          <View style={[styles.glucoseInput, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <TextInput
              style={[styles.glucoseValue, { color: colors.foreground }]}
              value={glucose}
              onChangeText={t => { setGlucose(t); setError(''); }}
              placeholder="0"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="number-pad"
              maxLength={3}
            />
            <Text style={[styles.glucoseUnit, { color: colors.mutedForeground }]}>mg/dL</Text>
          </View>
          {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>TIMING</Text>
          <View style={styles.timingRow}>
            {TIMINGS.map(t => (
              <TouchableOpacity
                key={t.key}
                style={[
                  styles.timingBtn,
                  { borderColor: colors.border, backgroundColor: colors.card },
                  timing === t.key && { backgroundColor: colors.primary, borderColor: colors.primary },
                ]}
                onPress={() => setTiming(t.key)}
              >
                <Text style={[styles.timingText, { color: timing === t.key ? '#FFF' : colors.foreground }]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>DETAILS (OPTIONAL)</Text>
          <View style={styles.detailGrid}>
            {[
              { label: 'Insulin (units)', value: insulin, onChange: setInsulin, placeholder: '0' },
              { label: 'Carbs (g)', value: carbs, onChange: setCarbs, placeholder: '0' },
              { label: 'Exercise (min)', value: exercise, onChange: setExercise, placeholder: '0' },
              { label: 'Sleep (hours)', value: sleep, onChange: setSleep, placeholder: '7' },
            ].map(field => (
              <View key={field.label} style={[styles.detailField, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>{field.label}</Text>
                <TextInput
                  style={[styles.detailInput, { color: colors.foreground }]}
                  value={field.value}
                  onChangeText={field.onChange}
                  placeholder={field.placeholder}
                  placeholderTextColor={colors.mutedForeground}
                  keyboardType="decimal-pad"
                />
              </View>
            ))}
          </View>

          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>STRESS LEVEL: {stressVal}/10</Text>
          <View style={[styles.stressRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map(n => (
              <TouchableOpacity
                key={n}
                style={[
                  styles.stressBtn,
                  n <= stressVal && { backgroundColor: n > 7 ? colors.danger : n > 4 ? colors.warning : colors.success },
                ]}
                onPress={() => setStress(String(n))}
              >
                <Text style={[styles.stressBtnText, { color: n <= stressVal ? '#FFF' : colors.mutedForeground }]}>
                  {n}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>NOTES</Text>
          <TextInput
            style={[styles.notesInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Any additional notes..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            numberOfLines={3}
          />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    paddingTop: Platform.OS === 'web' ? 72 : 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 17, fontFamily: 'Inter_600SemiBold' },
  saveBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  saveBtnText: { color: '#FFF', fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  content: { flex: 1 },
  contentContainer: { padding: 20, gap: 12 },
  glucoseInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  glucoseValue: { fontSize: 56, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  glucoseUnit: { fontSize: 18, fontFamily: 'Inter_500Medium' },
  error: { fontSize: 13, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  sectionLabel: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginTop: 8,
    marginBottom: 4,
  },
  timingRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  timingBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  timingText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  detailField: {
    width: '47%',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  detailLabel: { fontSize: 11, fontFamily: 'Inter_500Medium', marginBottom: 4 },
  detailInput: { fontSize: 20, fontFamily: 'Inter_600SemiBold' },
  stressRow: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  stressBtn: { flex: 1, padding: 10, alignItems: 'center' },
  stressBtnText: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  notesInput: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
  },
});
