import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, TextInput, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { Goal, GoalType } from '@/types';
import { calculateTIR, calculateAdherence } from '@/utils/calculations';

const GOAL_TYPES: { type: GoalType; titleKey: string; unit: string; defaultTarget: number; period: 'daily' | 'weekly'; icon: string; color: string }[] = [
  { type: 'tir', titleKey: 'goal_tir', unit: '%', defaultTarget: 70, period: 'weekly', icon: 'water-outline', color: '#2563EB' },
  { type: 'glucose_readings', titleKey: 'goal_readings', unit: 'readings', defaultTarget: 4, period: 'daily', icon: 'analytics-outline', color: '#14B8A6' },
  { type: 'medication_adherence', titleKey: 'goal_adherence', unit: '%', defaultTarget: 90, period: 'daily', icon: 'medical-outline', color: '#10B981' },
  { type: 'exercise', titleKey: 'goal_exercise', unit: 'min', defaultTarget: 30, period: 'daily', icon: 'fitness-outline', color: '#F59E0B' },
  { type: 'hba1c', titleKey: 'goal_hba1c', unit: '%', defaultTarget: 7, period: 'weekly', icon: 'trending-down-outline', color: '#8B5CF6' },
];

export default function GoalsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { goals, addGoal, deleteGoal } = useData();
  const { glucoseReadings, medications, medicationLogs } = useData();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [showAdd, setShowAdd] = useState(false);
  const [selectedType, setSelectedType] = useState<GoalType | null>(null);
  const [targetValue, setTargetValue] = useState('');

  const getCurrentValue = (type: GoalType): number => {
    const tir = calculateTIR(glucoseReadings, 7, user?.targetMin, user?.targetMax);
    const adherence = calculateAdherence(medications, medicationLogs);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayReadings = glucoseReadings.filter(r => new Date(r.timestamp) >= today).length;
    const todayExercise = glucoseReadings
      .filter(r => new Date(r.timestamp) >= today)
      .reduce((s, r) => s + (r.exerciseMinutes ?? 0), 0);

    switch (type) {
      case 'tir': return tir.inRange;
      case 'glucose_readings': return todayReadings;
      case 'medication_adherence': return adherence;
      case 'exercise': return todayExercise;
      case 'hba1c': {
        const avg = glucoseReadings.length > 0
          ? glucoseReadings.slice(-90).reduce((s, r) => s + r.value, 0) / Math.min(90, glucoseReadings.length)
          : 100;
        return parseFloat(((avg + 46.7) / 28.7).toFixed(1));
      }
    }
  };

  const getProgress = (goal: Goal): number => {
    const current = getCurrentValue(goal.type);
    if (goal.type === 'hba1c') return Math.max(0, Math.min(100, ((goal.target / current) * 100)));
    return Math.max(0, Math.min(100, (current / goal.target) * 100));
  };

  const handleAdd = () => {
    if (!selectedType) return;
    const gtConf = GOAL_TYPES.find(g => g.type === selectedType)!;
    const target = parseFloat(targetValue) || gtConf.defaultTarget;
    addGoal({
      type: selectedType,
      title: t(gtConf.titleKey as any),
      target,
      unit: gtConf.unit,
      period: gtConf.period,
      isActive: true,
      createdAt: new Date().toISOString(),
    });
    setShowAdd(false);
    setSelectedType(null);
    setTargetValue('');
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Goal', 'Remove this goal?', [
      { text: t('cancel'), style: 'cancel' },
      { text: t('delete'), style: 'destructive', onPress: () => deleteGoal(id) },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]} showsVerticalScrollIndicator={false}>
        {goals.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="trophy-outline" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{t('no_goals')}</Text>
            <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>{t('no_goals_sub')}</Text>
          </View>
        ) : (
          goals.map(goal => {
            const progress = getProgress(goal);
            const current = getCurrentValue(goal.type);
            const gtConf = GOAL_TYPES.find(g => g.type === goal.type) ?? GOAL_TYPES[0];
            const achieved = progress >= 100;
            return (
              <View key={goal.id} style={[styles.goalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.goalHeader}>
                  <View style={[styles.goalIcon, { backgroundColor: `${gtConf.color}18` }]}>
                    <Ionicons name={gtConf.icon as any} size={22} color={gtConf.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.goalTitle, { color: colors.foreground }]}>{goal.title}</Text>
                    <Text style={[styles.goalPeriod, { color: colors.mutedForeground }]}>
                      {goal.period === 'daily' ? t('period_daily') : t('period_weekly')}
                    </Text>
                  </View>
                  {achieved ? (
                    <View style={[styles.achievedBadge, { backgroundColor: '#10B98120' }]}>
                      <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                      <Text style={[styles.achievedText, { color: '#10B981' }]}>{t('achieved')}</Text>
                    </View>
                  ) : (
                    <TouchableOpacity onPress={() => handleDelete(goal.id)} style={styles.deleteBtn}>
                      <Ionicons name="trash-outline" size={16} color={colors.danger} />
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.progressSection}>
                  <View style={styles.progressLabels}>
                    <Text style={[styles.progressLabel, { color: colors.mutedForeground }]}>
                      {t('current')}: <Text style={{ color: colors.foreground, fontFamily: 'Inter_600SemiBold' }}>{current}{goal.unit}</Text>
                    </Text>
                    <Text style={[styles.progressLabel, { color: colors.mutedForeground }]}>
                      {t('target')}: <Text style={{ color: gtConf.color, fontFamily: 'Inter_600SemiBold' }}>{goal.target}{goal.unit}</Text>
                    </Text>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
                    <View style={[styles.progressFill, {
                      width: `${Math.min(100, progress)}%` as any,
                      backgroundColor: achieved ? '#10B981' : gtConf.color,
                    }]} />
                  </View>
                  <Text style={[styles.progressPct, { color: achieved ? '#10B981' : gtConf.color }]}>{Math.round(progress)}%</Text>
                </View>
              </View>
            );
          })
        )}

        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => setShowAdd(true)}
        >
          <Ionicons name="add" size={22} color="#FFFFFF" />
          <Text style={styles.addBtnText}>{t('add_goal')}</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={showAdd} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={[styles.modal, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>{t('select_goal_type')}</Text>
            {GOAL_TYPES.map(gt => (
              <TouchableOpacity
                key={gt.type}
                style={[styles.goalTypeRow, {
                  backgroundColor: selectedType === gt.type ? `${gt.color}20` : 'transparent',
                  borderColor: selectedType === gt.type ? gt.color : colors.border,
                }]}
                onPress={() => { setSelectedType(gt.type); setTargetValue(String(gt.defaultTarget)); }}
              >
                <Ionicons name={gt.icon as any} size={20} color={gt.color} />
                <Text style={[styles.goalTypeLabel, { color: colors.foreground }]}>{t(gt.titleKey as any)}</Text>
                {selectedType === gt.type && <Ionicons name="checkmark-circle" size={18} color={gt.color} />}
              </TouchableOpacity>
            ))}

            {selectedType && (
              <View style={[styles.targetInput, { borderColor: colors.border }]}>
                <Text style={[styles.targetInputLabel, { color: colors.mutedForeground }]}>{t('target')}:</Text>
                <TextInput
                  style={[styles.targetInputField, { color: colors.foreground }]}
                  value={targetValue}
                  onChangeText={setTargetValue}
                  keyboardType="numeric"
                  placeholder={String(GOAL_TYPES.find(g => g.type === selectedType)?.defaultTarget ?? 0)}
                  placeholderTextColor={colors.mutedForeground}
                />
                <Text style={[styles.targetInputUnit, { color: colors.mutedForeground }]}>
                  {GOAL_TYPES.find(g => g.type === selectedType)?.unit}
                </Text>
              </View>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.muted }]}
                onPress={() => { setShowAdd(false); setSelectedType(null); setTargetValue(''); }}
              >
                <Text style={[styles.modalBtnText, { color: colors.foreground }]}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: selectedType ? colors.primary : colors.muted, opacity: selectedType ? 1 : 0.5 }]}
                onPress={handleAdd}
                disabled={!selectedType}
              >
                <Text style={[styles.modalBtnText, { color: selectedType ? '#FFFFFF' : colors.mutedForeground }]}>{t('add')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 14 },
  emptyCard: { borderRadius: 16, padding: 32, borderWidth: 1, alignItems: 'center', gap: 10, marginTop: 32 },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  emptyDesc: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  goalCard: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 12 },
  goalHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  goalIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  goalTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  goalPeriod: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  achievedBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  achievedText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  deleteBtn: { padding: 6 },
  progressSection: { gap: 6 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  progressTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  progressPct: { fontSize: 12, fontFamily: 'Inter_600SemiBold', textAlign: 'right' },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16, borderRadius: 14 },
  addBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#FFFFFF' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modal: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, gap: 12 },
  modalTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', marginBottom: 4 },
  goalTypeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12, borderWidth: 1 },
  goalTypeLabel: { flex: 1, fontSize: 15, fontFamily: 'Inter_500Medium' },
  targetInput: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 10, padding: 12 },
  targetInputLabel: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  targetInputField: { flex: 1, fontSize: 18, fontFamily: 'Inter_700Bold' },
  targetInputUnit: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  modalButtons: { flexDirection: 'row', gap: 10, marginTop: 4 },
  modalBtn: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center' },
  modalBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
});
