import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  Alert, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
import { UserProfile } from '@/types';

function Toggle({ value, onToggle, color = '#2563EB' }: { value: boolean; onToggle: () => void; color?: string }) {
  const colors = useColors();
  return (
    <TouchableOpacity onPress={onToggle} style={[styles.toggle, { backgroundColor: value ? color : colors.muted }]}>
      <View style={[styles.toggleThumb, { transform: [{ translateX: value ? 20 : 2 }] }]} />
    </TouchableOpacity>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={{ gap: 8 }}>
      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>{title}</Text>
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {children}
      </View>
    </View>
  );
}

function Field({ label, value, onChangeText, keyboardType = 'default', placeholder }: {
  label: string; value: string; onChangeText: (v: string) => void;
  keyboardType?: 'default' | 'numeric' | 'email-address'; placeholder?: string;
}) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <TextInput
        style={[styles.fieldInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
      />
    </View>
  );
}

function ChoiceRow({ label, options, value, onSelect }: {
  label: string; options: { value: string; label: string }[];
  value: string; onSelect: (v: string) => void;
}) {
  const colors = useColors();
  return (
    <View style={styles.choiceRow}>
      <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <View style={styles.choiceOptions}>
        {options.map(opt => (
          <TouchableOpacity
            key={opt.value}
            style={[styles.choiceBtn, {
              backgroundColor: value === opt.value ? `${colors.primary}25` : colors.muted,
              borderColor: value === opt.value ? colors.primary : colors.border,
            }]}
            onPress={() => onSelect(opt.value)}
          >
            <Text style={[styles.choiceBtnText, { color: value === opt.value ? colors.primary : colors.mutedForeground }]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, updateProfile, logout } = useAuth();
  const { theme, setTheme, largeText, setLargeText, highContrast, setHighContrast } = useTheme();
  const { t, lang, setLang } = useLanguage();
  const [form, setForm] = useState<Partial<UserProfile>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name ?? '',
        age: user.age,
        weight: user.weight,
        height: user.height,
        diabetesType: user.diabetesType ?? 'type2',
        targetMin: user.targetMin ?? 70,
        targetMax: user.targetMax ?? 180,
        insulinType: user.insulinType ?? '',
        emergencyContactName: user.emergencyContactName ?? '',
        emergencyContactPhone: user.emergencyContactPhone ?? '',
      });
    }
  }, [user]);

  const handleSave = async () => {
    await updateProfile(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleLangChange = async (newLang: 'en' | 'ar') => {
    await setLang(newLang);
    if (newLang === 'ar' && Platform.OS !== 'web') {
      Alert.alert('Language Changed', 'Arabic selected. Reload the app for full RTL effect.', [{ text: 'OK' }]);
    }
  };

  const f = (key: keyof UserProfile) => String(form[key] ?? '');
  const set = (key: keyof UserProfile, val: string | number) => setForm(p => ({ ...p, [key]: val }));

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Appearance */}
      <Section title={t('appearance').toUpperCase()}>
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Ionicons name="moon-outline" size={20} color={colors.primary} />
            <Text style={[styles.settingLabel, { color: colors.foreground }]}>{t('theme')}</Text>
          </View>
          <View style={styles.themeOptions}>
            {([['light', t('theme_light')], ['dark', t('theme_dark')], ['system', t('theme_system')]] as const).map(([val, lbl]) => (
              <TouchableOpacity
                key={val}
                style={[styles.themeBtn, {
                  backgroundColor: theme === val ? `${colors.primary}20` : colors.muted,
                  borderColor: theme === val ? colors.primary : colors.border,
                }]}
                onPress={() => setTheme(val)}
              >
                <Text style={[styles.themeBtnText, { color: theme === val ? colors.primary : colors.mutedForeground }]}>{lbl}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Ionicons name="language-outline" size={20} color={colors.primary} />
            <Text style={[styles.settingLabel, { color: colors.foreground }]}>{t('language')}</Text>
          </View>
          <View style={styles.themeOptions}>
            {([['en', t('lang_en')], ['ar', t('lang_ar')]] as const).map(([val, lbl]) => (
              <TouchableOpacity
                key={val}
                style={[styles.themeBtn, {
                  backgroundColor: lang === val ? `${colors.primary}20` : colors.muted,
                  borderColor: lang === val ? colors.primary : colors.border,
                }]}
                onPress={() => handleLangChange(val)}
              >
                <Text style={[styles.themeBtnText, { color: lang === val ? colors.primary : colors.mutedForeground }]}>{lbl}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Section>

      {/* Accessibility */}
      <Section title={t('accessibility').toUpperCase()}>
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Ionicons name="text-outline" size={20} color="#8B5CF6" />
            <View>
              <Text style={[styles.settingLabel, { color: colors.foreground }]}>{t('large_text')}</Text>
              <Text style={[styles.settingSub, { color: colors.mutedForeground }]}>Increases font sizes throughout</Text>
            </View>
          </View>
          <Toggle value={largeText} onToggle={() => setLargeText(!largeText)} color="#8B5CF6" />
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Ionicons name="contrast-outline" size={20} color="#EF4444" />
            <View>
              <Text style={[styles.settingLabel, { color: colors.foreground }]}>{t('high_contrast')}</Text>
              <Text style={[styles.settingSub, { color: colors.mutedForeground }]}>Stronger color contrast for visibility</Text>
            </View>
          </View>
          <Toggle value={highContrast} onToggle={() => setHighContrast(!highContrast)} color="#EF4444" />
        </View>
      </Section>

      {/* Personal Info */}
      <Section title={t('personal_info').toUpperCase()}>
        <Field label={t('full_name')} value={f('name')} onChangeText={v => set('name', v)} />
        <Field label={t('age')} value={f('age')} onChangeText={v => set('age', parseInt(v) || 0)} keyboardType="numeric" placeholder="years" />
        <Field label={t('weight')} value={f('weight')} onChangeText={v => set('weight', parseFloat(v) || 0)} keyboardType="numeric" placeholder="kg" />
        <Field label={t('height')} value={f('height')} onChangeText={v => set('height', parseFloat(v) || 0)} keyboardType="numeric" placeholder="cm" />
        <ChoiceRow
          label={t('diabetes_type')}
          options={[
            { value: 'type1', label: t('diabetes_type1') },
            { value: 'type2', label: t('diabetes_type2') },
            { value: 'gestational', label: t('diabetes_gestational') },
          ]}
          value={form.diabetesType ?? 'type2'}
          onSelect={v => set('diabetesType', v)}
        />
      </Section>

      {/* Target Range */}
      <Section title={t('target_glucose_range').toUpperCase()}>
        <Field label={t('minimum')} value={f('targetMin')} onChangeText={v => set('targetMin', parseInt(v) || 70)} keyboardType="numeric" />
        <Field label={t('maximum')} value={f('targetMax')} onChangeText={v => set('targetMax', parseInt(v) || 180)} keyboardType="numeric" />
      </Section>

      {/* Insulin Type */}
      <Section title={t('insulin_type').toUpperCase()}>
        <ChoiceRow
          label={t('insulin_type')}
          options={[
            { value: 'rapid', label: 'Rapid-Acting' },
            { value: 'long', label: 'Long-Acting' },
            { value: 'mixed', label: 'Mixed' },
            { value: 'none', label: 'None' },
          ]}
          value={form.insulinType ?? 'none'}
          onSelect={v => set('insulinType', v)}
        />
      </Section>

      {/* Emergency Contact */}
      <Section title={t('emergency_contact').toUpperCase()}>
        <Field label={t('emergency_name')} value={f('emergencyContactName')} onChangeText={v => set('emergencyContactName', v)} />
        <Field label={t('emergency_phone')} value={f('emergencyContactPhone')} onChangeText={v => set('emergencyContactPhone', v)} keyboardType="numeric" />
      </Section>

      <TouchableOpacity
        style={[styles.saveBtn, { backgroundColor: saved ? colors.success : colors.primary }]}
        onPress={handleSave}
      >
        <Ionicons name={saved ? 'checkmark' : 'save-outline'} size={20} color="#FFFFFF" />
        <Text style={styles.saveBtnText}>{saved ? t('saved') : t('save_changes')}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.logoutBtn, { borderColor: colors.border }]}
        onPress={() => Alert.alert(t('sign_out'), t('sign_out_confirm'), [
          { text: t('cancel'), style: 'cancel' },
          { text: t('sign_out'), style: 'destructive', onPress: logout },
        ])}
      >
        <Ionicons name="log-out-outline" size={18} color={colors.danger} />
        <Text style={[styles.logoutText, { color: colors.danger }]}>{t('sign_out')}</Text>
      </TouchableOpacity>

      <Text style={[styles.version, { color: colors.mutedForeground }]}>{t('version')}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 20 },
  sectionTitle: { fontSize: 11, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.8 },
  sectionCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  divider: { height: 1, marginHorizontal: 16 },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, gap: 12 },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, flexShrink: 1 },
  settingLabel: { fontSize: 15, fontFamily: 'Inter_500Medium' },
  settingSub: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },
  themeOptions: { flexDirection: 'row', gap: 6 },
  themeBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  themeBtnText: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  toggle: { width: 44, height: 26, borderRadius: 13, padding: 3, justifyContent: 'center' },
  toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#FFFFFF', position: 'absolute' },
  field: { gap: 4, padding: 14, paddingBottom: 0 },
  fieldLabel: { fontSize: 11, fontFamily: 'Inter_500Medium', textTransform: 'uppercase', letterSpacing: 0.4 },
  fieldInput: { borderRadius: 10, borderWidth: 1, padding: 12, fontSize: 15, fontFamily: 'Inter_400Regular', marginTop: 4 },
  choiceRow: { gap: 8, padding: 14, paddingBottom: 14 },
  choiceOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choiceBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  choiceBtnText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16, borderRadius: 14 },
  saveBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#FFFFFF' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16, borderRadius: 14, borderWidth: 1 },
  logoutText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  version: { fontSize: 11, fontFamily: 'Inter_400Regular', textAlign: 'center' },
});
