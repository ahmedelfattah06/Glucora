import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, TextInput, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useData } from '@/context/DataContext';
import { useLanguage } from '@/context/LanguageContext';
import { Meal } from '@/types';

const MEAL_TYPES: Meal['type'][] = ['breakfast', 'lunch', 'dinner', 'snack'];
const MEAL_ICONS: Record<Meal['type'], string> = {
  breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍎',
};
const MEAL_COLORS: Record<Meal['type'], string> = {
  breakfast: '#F59E0B', lunch: '#10B981', dinner: '#8B5CF6', snack: '#EC4899',
};

export default function MealsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { meals, addMeal, deleteMeal, glucoseReadings } = useData();
  const { t } = useLanguage();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    type: 'breakfast' as Meal['type'],
    name: '',
    carbs: '',
    protein: '',
    fat: '',
    calories: '',
    notes: '',
  });

  const getPostMealGlucoseImpact = (meal: Meal) => {
    const mealTime = new Date(meal.timestamp).getTime();
    const pre = glucoseReadings.filter(r => {
      const t = new Date(r.timestamp).getTime();
      return t >= mealTime - 30 * 60000 && t <= mealTime;
    });
    const post = glucoseReadings.filter(r => {
      const t = new Date(r.timestamp).getTime();
      return t >= mealTime + 30 * 60000 && t <= mealTime + 120 * 60000;
    });
    if (pre.length === 0 || post.length === 0) return null;
    const preAvg = pre.reduce((s, r) => s + r.value, 0) / pre.length;
    const postAvg = post.reduce((s, r) => s + r.value, 0) / post.length;
    return Math.round(postAvg - preAvg);
  };

  const mealStats = useMemo(() => {
    const withImpact = meals.map(m => ({ meal: m, impact: getPostMealGlucoseImpact(m) }))
      .filter(x => x.impact !== null) as { meal: Meal; impact: number }[];

    if (withImpact.length === 0) return { best: null, worst: null };
    const sorted = [...withImpact].sort((a, b) => a.impact - b.impact);
    return { best: sorted[0], worst: sorted[sorted.length - 1] };
  }, [meals, glucoseReadings]);

  const handleSave = async () => {
    if (!form.name.trim()) return;
    await addMeal({
      timestamp: new Date().toISOString(),
      type: form.type,
      name: form.name.trim(),
      carbs: parseFloat(form.carbs) || 0,
      protein: form.protein ? parseFloat(form.protein) : undefined,
      fat: form.fat ? parseFloat(form.fat) : undefined,
      calories: form.calories ? parseFloat(form.calories) : undefined,
      notes: form.notes || undefined,
    });
    setShowAdd(false);
    setForm({ type: 'breakfast', name: '', carbs: '', protein: '', fat: '', calories: '', notes: '' });
  };

  const grouped = useMemo(() => {
    const days: Record<string, Meal[]> = {};
    for (const meal of meals) {
      const date = meal.timestamp.split('T')[0];
      if (!days[date]) days[date] = [];
      days[date].push(meal);
    }
    return Object.entries(days).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 14);
  }, [meals]);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
    if (d >= today) return t('today');
    if (d >= yesterday) return t('yesterday');
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]} showsVerticalScrollIndicator={false}>

        {/* Stats Row */}
        {mealStats.best && (
          <View style={styles.statsRow}>
            <View style={[styles.statCard, { backgroundColor: '#10B98118', borderColor: '#10B98140' }]}>
              <Text style={styles.statEmoji}>✅</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{t('best_meals')}</Text>
              <Text style={[styles.statValue, { color: '#10B981' }]}>{mealStats.best.meal.name}</Text>
              <Text style={[styles.statSub, { color: colors.mutedForeground }]}>+{mealStats.best.impact} mg/dL</Text>
            </View>
            {mealStats.worst && (
              <View style={[styles.statCard, { backgroundColor: '#EF444418', borderColor: '#EF444440' }]}>
                <Text style={styles.statEmoji}>⚠️</Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{t('worst_meals')}</Text>
                <Text style={[styles.statValue, { color: '#EF4444' }]}>{mealStats.worst.meal.name}</Text>
                <Text style={[styles.statSub, { color: colors.mutedForeground }]}>+{mealStats.worst.impact} mg/dL</Text>
              </View>
            )}
          </View>
        )}

        {grouped.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={{ fontSize: 40 }}>🍽️</Text>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{t('no_meals')}</Text>
            <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>{t('no_meals_sub')}</Text>
          </View>
        ) : (
          grouped.map(([date, dayMeals]) => (
            <View key={date} style={{ gap: 8 }}>
              <Text style={[styles.dateLabel, { color: colors.mutedForeground }]}>{formatDate(date)}</Text>
              {dayMeals.map(meal => {
                const impact = getPostMealGlucoseImpact(meal);
                return (
                  <View key={meal.id} style={[styles.mealCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <View style={styles.mealLeft}>
                      <Text style={styles.mealEmoji}>{MEAL_ICONS[meal.type]}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.mealName, { color: colors.foreground }]}>{meal.name}</Text>
                        <Text style={[styles.mealType, { color: MEAL_COLORS[meal.type] }]}>
                          {t(meal.type as any)}
                        </Text>
                        <View style={styles.macrosRow}>
                          <Text style={[styles.macro, { color: colors.mutedForeground }]}>🌾 {meal.carbs}g carbs</Text>
                          {meal.protein && <Text style={[styles.macro, { color: colors.mutedForeground }]}>🥩 {meal.protein}g</Text>}
                          {meal.calories && <Text style={[styles.macro, { color: colors.mutedForeground }]}>🔥 {meal.calories} kcal</Text>}
                        </View>
                      </View>
                    </View>
                    <View style={styles.mealRight}>
                      {impact !== null ? (
                        <View style={[styles.impactBadge, { backgroundColor: impact > 40 ? '#EF444415' : impact > 20 ? '#F59E0B15' : '#10B98115' }]}>
                          <Text style={[styles.impactText, { color: impact > 40 ? '#EF4444' : impact > 20 ? '#F59E0B' : '#10B981' }]}>
                            {impact > 0 ? '+' : ''}{impact} mg/dL
                          </Text>
                        </View>
                      ) : (
                        <Text style={[styles.noImpact, { color: colors.mutedForeground }]}>{t('no_glucose_data')}</Text>
                      )}
                      <TouchableOpacity onPress={() => {
                        Alert.alert('Delete Meal', 'Remove this meal?', [
                          { text: t('cancel'), style: 'cancel' },
                          { text: t('delete'), style: 'destructive', onPress: () => deleteMeal(meal.id) },
                        ]);
                      }}>
                        <Ionicons name="trash-outline" size={16} color={colors.mutedForeground} />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          ))
        )}

        <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.primary }]} onPress={() => setShowAdd(true)}>
          <Ionicons name="add" size={22} color="#FFFFFF" />
          <Text style={styles.addBtnText}>{t('add_meal')}</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={showAdd} transparent animationType="slide">
        <View style={styles.overlay}>
          <ScrollView style={[styles.modal, { backgroundColor: colors.card }]} showsVerticalScrollIndicator={false}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>{t('add_meal')}</Text>

            <Text style={[styles.label, { color: colors.mutedForeground }]}>{t('meal_type')}</Text>
            <View style={styles.typeRow}>
              {MEAL_TYPES.map(mt => (
                <TouchableOpacity
                  key={mt}
                  style={[styles.typeBtn, {
                    backgroundColor: form.type === mt ? `${MEAL_COLORS[mt]}25` : colors.muted,
                    borderColor: form.type === mt ? MEAL_COLORS[mt] : colors.border,
                  }]}
                  onPress={() => setForm(f => ({ ...f, type: mt }))}
                >
                  <Text style={styles.typeEmoji}>{MEAL_ICONS[mt]}</Text>
                  <Text style={[styles.typeLabel, { color: form.type === mt ? MEAL_COLORS[mt] : colors.mutedForeground }]}>
                    {t(mt as any)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {[
              { key: 'name', label: t('meal_name'), placeholder: 'e.g. Grilled chicken salad', type: 'default' as const },
              { key: 'carbs', label: t('carbs'), placeholder: '0', type: 'numeric' as const },
              { key: 'protein', label: t('protein'), placeholder: '0', type: 'numeric' as const },
              { key: 'fat', label: t('fat'), placeholder: '0', type: 'numeric' as const },
              { key: 'calories', label: t('calories'), placeholder: '0', type: 'numeric' as const },
            ].map(field => (
              <View key={field.key}>
                <Text style={[styles.label, { color: colors.mutedForeground }]}>{field.label}</Text>
                <TextInput
                  style={[styles.input, { color: colors.foreground, backgroundColor: colors.muted, borderColor: colors.border }]}
                  value={(form as any)[field.key]}
                  onChangeText={v => setForm(f => ({ ...f, [field.key]: v }))}
                  keyboardType={field.type}
                  placeholder={field.placeholder}
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>
            ))}

            <Text style={[styles.label, { color: colors.mutedForeground }]}>{t('notes')}</Text>
            <TextInput
              style={[styles.input, styles.textarea, { color: colors.foreground, backgroundColor: colors.muted, borderColor: colors.border }]}
              value={form.notes}
              onChangeText={v => setForm(f => ({ ...f, notes: v }))}
              placeholder={t('any_additional_notes')}
              placeholderTextColor={colors.mutedForeground}
              multiline
            />

            <View style={[styles.modalButtons, { marginBottom: insets.bottom + 24 }]}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: colors.muted }]} onPress={() => setShowAdd(false)}>
                <Text style={[styles.modalBtnText, { color: colors.foreground }]}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: form.name.trim() ? colors.primary : colors.muted, opacity: form.name.trim() ? 1 : 0.5 }]}
                onPress={handleSave}
                disabled={!form.name.trim()}
              >
                <Text style={[styles.modalBtnText, { color: form.name.trim() ? '#FFFFFF' : colors.mutedForeground }]}>{t('save')}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 14 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, borderRadius: 12, padding: 12, borderWidth: 1, gap: 4 },
  statEmoji: { fontSize: 20 },
  statLabel: { fontSize: 10, fontFamily: 'Inter_500Medium', textTransform: 'uppercase' },
  statValue: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  statSub: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  emptyCard: { borderRadius: 16, padding: 32, borderWidth: 1, alignItems: 'center', gap: 10, marginTop: 32 },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  emptyDesc: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  dateLabel: { fontSize: 13, fontFamily: 'Inter_500Medium', marginTop: 4 },
  mealCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14, borderWidth: 1, gap: 12 },
  mealLeft: { flex: 1, flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  mealEmoji: { fontSize: 28, marginTop: 2 },
  mealName: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  mealType: { fontSize: 12, fontFamily: 'Inter_500Medium', marginTop: 1 },
  macrosRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  macro: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  mealRight: { alignItems: 'flex-end', gap: 8 },
  impactBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  impactText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  noImpact: { fontSize: 10, fontFamily: 'Inter_400Regular', textAlign: 'right' },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16, borderRadius: 14 },
  addBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#FFFFFF' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modal: { maxHeight: '90%', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', marginBottom: 12 },
  label: { fontSize: 12, fontFamily: 'Inter_500Medium', textTransform: 'uppercase', marginBottom: 6, marginTop: 12 },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeBtn: { flex: 1, alignItems: 'center', padding: 10, borderRadius: 10, borderWidth: 1, gap: 4 },
  typeEmoji: { fontSize: 18 },
  typeLabel: { fontSize: 11, fontFamily: 'Inter_500Medium' },
  input: { borderRadius: 10, padding: 12, borderWidth: 1, fontSize: 15, fontFamily: 'Inter_400Regular' },
  textarea: { height: 80, textAlignVertical: 'top' },
  modalButtons: { flexDirection: 'row', gap: 10, marginTop: 16 },
  modalBtn: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center' },
  modalBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
});
