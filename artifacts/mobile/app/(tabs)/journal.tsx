import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Modal, TextInput, ScrollView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useData } from '@/context/DataContext';
import { JournalEntry } from '@/types';
import { analyzeSymptoms } from '@/utils/calculations';

const MOODS: { key: JournalEntry['mood']; icon: string; label: string }[] = [
  { key: 'happy', icon: '😊', label: 'Great' },
  { key: 'neutral', icon: '😐', label: 'Okay' },
  { key: 'sad', icon: '😟', label: 'Low' },
  { key: 'exhausted', icon: '😫', label: 'Tired' },
  { key: 'angry', icon: '😤', label: 'Stressed' },
];

const SYMPTOM_OPTIONS = [
  'Dizziness', 'Fatigue', 'Headache', 'Sweating',
  'Blurred Vision', 'Trembling', 'Hunger', 'Nausea',
];

const CATEGORY_CONFIG: Record<NonNullable<JournalEntry['aiCategory']>, { color: string; label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  hypoglycemia: { color: '#EF4444', label: 'Hypoglycemia', icon: 'arrow-down-circle' },
  hyperglycemia: { color: '#F97316', label: 'Hyperglycemia', icon: 'arrow-up-circle' },
  medication: { color: '#8B5CF6', label: 'Medication Related', icon: 'medical' },
  general: { color: '#10B981', label: 'General', icon: 'checkmark-circle' },
};

export default function JournalScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { journalEntries, addJournalEntry, glucoseReadings } = useData();
  const [addModal, setAddModal] = useState(false);
  const [text, setText] = useState('');
  const [mood, setMood] = useState<JournalEntry['mood']>('neutral');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [aiResult, setAiResult] = useState<{ category: JournalEntry['aiCategory']; explanation: string; severity: JournalEntry['aiSeverity'] } | null>(null);

  const lastGlucose = useMemo(() => {
    const sorted = [...glucoseReadings].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return sorted[0]?.value;
  }, [glucoseReadings]);

  const filtered = useMemo(() => {
    if (!search) return journalEntries;
    return journalEntries.filter(e =>
      e.text.toLowerCase().includes(search.toLowerCase()) ||
      e.symptoms.some(s => s.toLowerCase().includes(search.toLowerCase()))
    );
  }, [journalEntries, search]);

  const toggleSymptom = (s: string) => {
    setSymptoms(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  };

  const handleSave = async () => {
    const ai = analyzeSymptoms(text, symptoms, lastGlucose ?? 120);
    setAiResult(ai);
    await addJournalEntry({
      text,
      mood,
      symptoms,
      glucoseValue: lastGlucose,
      timestamp: new Date().toISOString(),
      aiCategory: ai.category,
      aiExplanation: ai.explanation,
      aiSeverity: ai.severity,
    });
  };

  const handleClose = () => {
    setAddModal(false);
    setText(''); setMood('neutral'); setSymptoms([]); setAiResult(null);
  };

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const renderEntry = ({ item }: { item: JournalEntry }) => {
    const moodData = MOODS.find(m => m.key === item.mood);
    const cat = item.aiCategory ? CATEGORY_CONFIG[item.aiCategory] : null;
    return (
      <View style={[styles.entryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.entryTop}>
          <Text style={styles.moodEmoji}>{moodData?.icon}</Text>
          <View style={styles.entryMeta}>
            <Text style={[styles.entryDate, { color: colors.foreground }]}>
              {new Date(item.timestamp).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
            </Text>
            <Text style={[styles.entryTime, { color: colors.mutedForeground }]}>
              {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              {item.glucoseValue ? ` · ${item.glucoseValue} mg/dL` : ''}
            </Text>
          </View>
          {cat && (
            <View style={[styles.catBadge, { backgroundColor: `${cat.color}15` }]}>
              <Text style={[styles.catBadgeText, { color: cat.color }]}>{cat.label}</Text>
            </View>
          )}
        </View>
        <Text style={[styles.entryText, { color: colors.foreground }]} numberOfLines={3}>{item.text}</Text>
        {item.symptoms.length > 0 && (
          <View style={styles.symptomsRow}>
            {item.symptoms.map(s => (
              <View key={s} style={[styles.symptomChip, { backgroundColor: colors.muted }]}>
                <Text style={[styles.symptomChipText, { color: colors.mutedForeground }]}>{s}</Text>
              </View>
            ))}
          </View>
        )}
        {item.aiExplanation && cat && (
          <View style={[styles.aiInsight, { backgroundColor: `${cat.color}10`, borderLeftColor: cat.color }]}>
            <Ionicons name="bulb-outline" size={14} color={cat.color} />
            <Text style={[styles.aiInsightText, { color: cat.color }]} numberOfLines={2}>{item.aiExplanation}</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 10, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Journal</Text>
        <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.primary }]} onPress={() => setAddModal(true)}>
          <Ionicons name="add" size={22} color="#FFF" />
        </TouchableOpacity>
      </View>

      <View style={[styles.searchWrap, { padding: 16 }]}>
        <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            value={search}
            onChangeText={setSearch}
            placeholder="Search entries..."
            placeholderTextColor={colors.mutedForeground}
          />
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={i => i.id}
        renderItem={renderEntry}
        contentContainerStyle={[styles.list, { paddingBottom: botPad + 100 }]}
        scrollEnabled={filtered.length > 0}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="book-outline" size={40} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No journal entries yet</Text>
            <Text style={[styles.emptyHint, { color: colors.mutedForeground }]}>Tap + to write your first entry</Text>
          </View>
        }
      />

      <Modal visible={addModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <TouchableOpacity onPress={handleClose}>
              <Ionicons name="close" size={24} color={colors.mutedForeground} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>New Entry</Text>
            {aiResult ? (
              <TouchableOpacity onPress={handleClose} style={[styles.saveBtn, { backgroundColor: colors.success }]}>
                <Text style={styles.saveBtnText}>Done</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={handleSave} style={[styles.saveBtn, { backgroundColor: colors.primary }]} disabled={!text}>
                <Text style={styles.saveBtnText}>Analyze</Text>
              </TouchableOpacity>
            )}
          </View>

          <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            {lastGlucose && (
              <View style={[styles.glucoseBanner, { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}20` }]}>
                <Ionicons name="water" size={14} color={colors.primary} />
                <Text style={[styles.glucoseBannerText, { color: colors.primary }]}>Last glucose: {lastGlucose} mg/dL</Text>
              </View>
            )}

            <Text style={[styles.label, { color: colors.mutedForeground }]}>HOW ARE YOU FEELING?</Text>
            <View style={styles.moodRow}>
              {MOODS.map(m => (
                <TouchableOpacity
                  key={m.key}
                  style={[styles.moodBtn, mood === m.key && { backgroundColor: colors.secondary, borderColor: colors.primary, borderWidth: 2 }]}
                  onPress={() => setMood(m.key)}
                >
                  <Text style={styles.moodBtnEmoji}>{m.icon}</Text>
                  <Text style={[styles.moodBtnLabel, { color: colors.mutedForeground }]}>{m.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { color: colors.mutedForeground }]}>SYMPTOMS</Text>
            <View style={styles.symptomsGrid}>
              {SYMPTOM_OPTIONS.map(s => (
                <TouchableOpacity
                  key={s}
                  style={[styles.symptomBtn, { borderColor: colors.border, backgroundColor: colors.card },
                    symptoms.includes(s) && { backgroundColor: `${colors.primary}15`, borderColor: colors.primary }]}
                  onPress={() => toggleSymptom(s)}
                >
                  <Text style={[styles.symptomBtnText, { color: symptoms.includes(s) ? colors.primary : colors.foreground }]}>
                    {s}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { color: colors.mutedForeground }]}>NOTES</Text>
            <TextInput
              style={[styles.textInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
              value={text}
              onChangeText={setText}
              placeholder="How was your day? Any symptoms or notable events?"
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={6}
            />

            {aiResult && aiResult.category && (
              <View style={[styles.aiCard, { backgroundColor: `${CATEGORY_CONFIG[aiResult.category].color}10`, borderColor: `${CATEGORY_CONFIG[aiResult.category].color}30` }]}>
                <View style={styles.aiCardHeader}>
                  <Ionicons name={CATEGORY_CONFIG[aiResult.category].icon} size={20} color={CATEGORY_CONFIG[aiResult.category].color} />
                  <Text style={[styles.aiCardTitle, { color: CATEGORY_CONFIG[aiResult.category].color }]}>
                    AI Analysis: {CATEGORY_CONFIG[aiResult.category].label}
                  </Text>
                  <View style={[styles.severityBadge, { backgroundColor: CATEGORY_CONFIG[aiResult.category].color }]}>
                    <Text style={styles.severityText}>{aiResult.severity?.toUpperCase()}</Text>
                  </View>
                </View>
                <Text style={[styles.aiCardBody, { color: colors.foreground }]}>{aiResult.explanation}</Text>
              </View>
            )}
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
  searchWrap: {},
  searchBox: { flexDirection: 'row', alignItems: 'center', borderRadius: 10, padding: 10, borderWidth: 1, gap: 8 },
  searchInput: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 14 },
  list: { padding: 16, gap: 12 },
  entryCard: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 10 },
  entryTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  moodEmoji: { fontSize: 28 },
  entryMeta: { flex: 1 },
  entryDate: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  entryTime: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  catBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  catBadgeText: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  entryText: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 20 },
  symptomsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  symptomChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  symptomChipText: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  aiInsight: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 10, borderLeftWidth: 3, alignItems: 'flex-start' },
  aiInsightText: { fontSize: 12, fontFamily: 'Inter_400Regular', flex: 1, lineHeight: 18 },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 8 },
  emptyText: { fontSize: 16, fontFamily: 'Inter_500Medium' },
  emptyHint: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  modal: { flex: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingTop: Platform.OS === 'web' ? 72 : 16, borderBottomWidth: 1 },
  modalTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold' },
  saveBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  saveBtnText: { color: '#FFF', fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  modalContent: { padding: 20, gap: 12 },
  glucoseBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10, borderRadius: 10, borderWidth: 1 },
  glucoseBannerText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  label: { fontSize: 11, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.5, textTransform: 'uppercase' },
  moodRow: { flexDirection: 'row', gap: 8 },
  moodBtn: { flex: 1, alignItems: 'center', padding: 10, borderRadius: 12, gap: 4 },
  moodBtnEmoji: { fontSize: 28 },
  moodBtnLabel: { fontSize: 10, fontFamily: 'Inter_500Medium' },
  symptomsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  symptomBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  symptomBtnText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  textInput: { borderRadius: 12, borderWidth: 1, padding: 14, fontFamily: 'Inter_400Regular', fontSize: 14, minHeight: 120, textAlignVertical: 'top', lineHeight: 20 },
  aiCard: { borderRadius: 14, padding: 16, borderWidth: 1, gap: 10 },
  aiCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  aiCardTitle: { fontSize: 14, fontFamily: 'Inter_600SemiBold', flex: 1 },
  severityBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  severityText: { fontSize: 9, fontFamily: 'Inter_700Bold', color: '#FFF', letterSpacing: 0.5 },
  aiCardBody: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 20 },
});
