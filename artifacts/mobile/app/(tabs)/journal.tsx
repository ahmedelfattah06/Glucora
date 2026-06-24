import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Modal, TextInput, ScrollView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '@/hooks/useColors';
import { useData } from '@/context/DataContext';
import { JournalEntry } from '@/types';
import { analyzeSymptoms } from '@/utils/calculations';

const MOODS: { key: JournalEntry['mood']; icon: string; label: string; color: string }[] = [
  { key: 'happy', icon: '😊', label: 'Great', color: '#10B981' },
  { key: 'neutral', icon: '😐', label: 'Okay', color: '#6B7280' },
  { key: 'sad', icon: '😟', label: 'Low', color: '#60A5FA' },
  { key: 'exhausted', icon: '😫', label: 'Tired', color: '#F59E0B' },
  { key: 'angry', icon: '😤', label: 'Stressed', color: '#EF4444' },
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
      text, mood, symptoms, glucoseValue: lastGlucose,
      timestamp: new Date().toISOString(),
      aiCategory: ai.category, aiExplanation: ai.explanation, aiSeverity: ai.severity,
    });
  };

  const handleClose = () => {
    setAddModal(false);
    setText(''); setMood('neutral'); setSymptoms([]); setAiResult(null);
  };

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;
  const selectedMood = MOODS.find(m => m.key === mood);

  const renderEntry = ({ item }: { item: JournalEntry }) => {
    const moodData = MOODS.find(m => m.key === item.mood);
    const cat = item.aiCategory ? CATEGORY_CONFIG[item.aiCategory] : null;
    return (
      <View style={[styles.entryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.entryTop}>
          <View style={[styles.moodBubble, { backgroundColor: `${moodData?.color ?? '#6B7280'}15` }]}>
            <Text style={styles.moodEmoji}>{moodData?.icon}</Text>
          </View>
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
            <View style={[styles.catBadge, { backgroundColor: `${cat.color}12`, borderColor: `${cat.color}25` }]}>
              <Ionicons name={cat.icon} size={10} color={cat.color} />
              <Text style={[styles.catBadgeText, { color: cat.color }]}>{cat.label}</Text>
            </View>
          )}
        </View>
        <Text style={[styles.entryText, { color: colors.foreground }]} numberOfLines={3}>{item.text}</Text>
        {item.symptoms.length > 0 && (
          <View style={styles.symptomsRow}>
            {item.symptoms.map(s => (
              <View key={s} style={[styles.symptomChip, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <Text style={[styles.symptomChipText, { color: colors.mutedForeground }]}>{s}</Text>
              </View>
            ))}
          </View>
        )}
        {item.aiExplanation && cat && (
          <View style={[styles.aiInsight, { backgroundColor: `${cat.color}08`, borderLeftColor: cat.color }]}>
            <Ionicons name="bulb-outline" size={13} color={cat.color} />
            <Text style={[styles.aiInsightText, { color: cat.color }]} numberOfLines={2}>{item.aiExplanation}</Text>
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
          <View>
            <Text style={styles.headerTitle}>Journal</Text>
            <Text style={styles.headerSub}>{journalEntries.length} entries</Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={() => setAddModal(true)} activeOpacity={0.85}>
            <LinearGradient colors={['#6B8BFF', '#4F6EF7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.addBtnGradient}>
              <Ionicons name="add" size={22} color="#FFF" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Search */}
      <View style={[styles.searchWrap, { backgroundColor: colors.background }]}>
        <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={15} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            value={search} onChangeText={setSearch}
            placeholder="Search entries..."
            placeholderTextColor={colors.mutedForeground}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={15} color={colors.mutedForeground} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={i => i.id}
        renderItem={renderEntry}
        contentContainerStyle={[styles.list, { paddingBottom: botPad + 110 }]}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: `${colors.primary}15` }]}>
              <Ionicons name="book-outline" size={32} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No entries yet</Text>
            <Text style={[styles.emptyHint, { color: colors.mutedForeground }]}>
              Track how you feel each day for{'\n'}better health insights
            </Text>
            <TouchableOpacity style={[styles.emptyBtn, { backgroundColor: colors.primary }]} onPress={() => setAddModal(true)}>
              <Text style={styles.emptyBtnText}>Write First Entry</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Add Modal */}
      <Modal visible={addModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border, paddingTop: Platform.OS === 'web' ? 72 : 16 }]}>
            <TouchableOpacity onPress={handleClose}>
              <Ionicons name="close" size={24} color={colors.mutedForeground} />
            </TouchableOpacity>
            <View style={styles.modalTitleRow}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>New Entry</Text>
              {selectedMood && <Text style={styles.selectedMoodEmoji}>{selectedMood.icon}</Text>}
            </View>
            {aiResult ? (
              <TouchableOpacity onPress={handleClose} style={[styles.saveBtn, { backgroundColor: colors.success }]}>
                <Text style={styles.saveBtnText}>Done</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={handleSave} style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: text ? 1 : 0.5 }]} disabled={!text}>
                <Ionicons name="bulb-outline" size={14} color="#FFF" />
                <Text style={styles.saveBtnText}>Analyze</Text>
              </TouchableOpacity>
            )}
          </View>

          <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            {lastGlucose && (
              <View style={[styles.glucoseBanner, { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}25` }]}>
                <Ionicons name="water" size={13} color={colors.primary} />
                <Text style={[styles.glucoseBannerText, { color: colors.primary }]}>Last reading: {lastGlucose} mg/dL</Text>
              </View>
            )}

            <Text style={[styles.label, { color: colors.mutedForeground }]}>HOW ARE YOU FEELING?</Text>
            <View style={styles.moodRow}>
              {MOODS.map(m => (
                <TouchableOpacity
                  key={m.key}
                  style={[
                    styles.moodBtn,
                    { backgroundColor: mood === m.key ? `${m.color}15` : colors.card, borderColor: mood === m.key ? m.color : colors.border, borderWidth: mood === m.key ? 2 : 1 },
                  ]}
                  onPress={() => setMood(m.key)}
                >
                  <Text style={styles.moodBtnEmoji}>{m.icon}</Text>
                  <Text style={[styles.moodBtnLabel, { color: mood === m.key ? m.color : colors.mutedForeground }]}>{m.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { color: colors.mutedForeground }]}>SYMPTOMS</Text>
            <View style={styles.symptomsGrid}>
              {SYMPTOM_OPTIONS.map(s => (
                <TouchableOpacity
                  key={s}
                  style={[
                    styles.symptomBtn,
                    {
                      borderColor: symptoms.includes(s) ? colors.danger : colors.border,
                      backgroundColor: symptoms.includes(s) ? `${colors.danger}10` : colors.card,
                    },
                  ]}
                  onPress={() => toggleSymptom(s)}
                >
                  {symptoms.includes(s) && <Ionicons name="checkmark" size={11} color={colors.danger} />}
                  <Text style={[styles.symptomBtnText, { color: symptoms.includes(s) ? colors.danger : colors.foreground }]}>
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
              placeholder="How was your day? Any symptoms or notable events related to your glucose or medications?"
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={6}
            />

            {aiResult && aiResult.category && (
              <View style={[styles.aiCard, { backgroundColor: `${CATEGORY_CONFIG[aiResult.category].color}08`, borderColor: `${CATEGORY_CONFIG[aiResult.category].color}30` }]}>
                <View style={styles.aiCardHeader}>
                  <View style={[styles.aiIconBox, { backgroundColor: `${CATEGORY_CONFIG[aiResult.category].color}15` }]}>
                    <Ionicons name={CATEGORY_CONFIG[aiResult.category].icon} size={18} color={CATEGORY_CONFIG[aiResult.category].color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.aiCardLabel, { color: colors.mutedForeground }]}>AI Analysis</Text>
                    <Text style={[styles.aiCardTitle, { color: CATEGORY_CONFIG[aiResult.category].color }]}>
                      {CATEGORY_CONFIG[aiResult.category].label}
                    </Text>
                  </View>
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
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerTitle: { fontSize: 28, fontFamily: 'Inter_700Bold', color: '#FFFFFF', letterSpacing: -0.8 },
  headerSub: { fontSize: 12, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  addBtn: { borderRadius: 14, overflow: 'hidden', shadowColor: '#4F6EF7', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6 },
  addBtnGradient: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  searchWrap: { paddingHorizontal: 16, paddingVertical: 12 },
  searchBox: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11, borderWidth: 1, gap: 8 },
  searchInput: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 14 },
  list: { paddingHorizontal: 16, paddingTop: 4, gap: 12 },
  entryCard: { borderRadius: 18, padding: 16, borderWidth: 1, gap: 10 },
  entryTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  moodBubble: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  moodEmoji: { fontSize: 24 },
  entryMeta: { flex: 1 },
  entryDate: { fontSize: 14, fontFamily: 'Inter_600SemiBold', letterSpacing: -0.3 },
  entryTime: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 1 },
  catBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  catBadgeText: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  entryText: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 21 },
  symptomsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  symptomChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1 },
  symptomChipText: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  aiInsight: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 10, borderLeftWidth: 3, alignItems: 'flex-start' },
  aiInsightText: { fontSize: 12, fontFamily: 'Inter_400Regular', flex: 1, lineHeight: 18 },
  empty: { alignItems: 'center', paddingVertical: 64, gap: 12 },
  emptyIcon: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold', letterSpacing: -0.3 },
  emptyHint: { fontSize: 13, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 20 },
  emptyBtn: { marginTop: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 14 },
  emptyBtnText: { color: '#FFF', fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  modal: { flex: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1 },
  modalTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  modalTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold' },
  selectedMoodEmoji: { fontSize: 20 },
  saveBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10 },
  saveBtnText: { color: '#FFF', fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  modalContent: { padding: 20, gap: 14 },
  glucoseBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10, borderRadius: 12, borderWidth: 1 },
  glucoseBannerText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  label: { fontSize: 11, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.6, textTransform: 'uppercase' },
  moodRow: { flexDirection: 'row', gap: 8 },
  moodBtn: { flex: 1, alignItems: 'center', padding: 10, borderRadius: 14, gap: 6 },
  moodBtnEmoji: { fontSize: 26 },
  moodBtnLabel: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  symptomsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  symptomBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  symptomBtnText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  textInput: { borderRadius: 14, borderWidth: 1, padding: 14, fontFamily: 'Inter_400Regular', fontSize: 14, minHeight: 120, textAlignVertical: 'top', lineHeight: 21 },
  aiCard: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 12 },
  aiCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  aiIconBox: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  aiCardLabel: { fontSize: 10, fontFamily: 'Inter_500Medium', textTransform: 'uppercase', letterSpacing: 0.4 },
  aiCardTitle: { fontSize: 15, fontFamily: 'Inter_700Bold', letterSpacing: -0.3 },
  severityBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  severityText: { fontSize: 9, fontFamily: 'Inter_700Bold', color: '#FFF', letterSpacing: 0.6 },
  aiCardBody: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 21 },
});
