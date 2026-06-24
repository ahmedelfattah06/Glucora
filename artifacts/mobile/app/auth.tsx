import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { generateSeedProfile } from '@/utils/seedData';
import { getItem, setItem, STORAGE_KEYS } from '@/utils/storage';

type Mode = 'login' | 'register';

export default function AuthScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login, register } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [diabetesType, setDiabetesType] = useState<'type1' | 'type2' | 'gestational'>('type2');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) { Alert.alert('Error', 'Please enter email and password'); return; }
    setLoading(true);
    try {
      const ok = await login(email, password);
      if (!ok) {
        const seedProfile = generateSeedProfile();
        if (email === seedProfile.email && password === seedProfile.password) {
          const existing = await getItem(STORAGE_KEYS.USER_PROFILE);
          if (!existing) await setItem(STORAGE_KEYS.USER_PROFILE, seedProfile);
          await login(seedProfile.email, seedProfile.password);
        } else {
          Alert.alert('Login Failed', 'Invalid credentials. Try: alex@example.com / password123');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!name || !email || !password) { Alert.alert('Error', 'Please fill all required fields'); return; }
    if (password.length < 6) { Alert.alert('Error', 'Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      await register({ name, email, password, diabetesType, targetMin: 70, targetMax: 180 });
    } finally {
      setLoading(false);
    }
  };

  const DIABETES_TYPES = [
    { key: 'type1', label: 'Type 1' },
    { key: 'type2', label: 'Type 2' },
    { key: 'gestational', label: 'Gestational' },
  ] as const;

  return (
    <View style={styles.root}>
      {/* Deep gradient background */}
      <LinearGradient
        colors={['#060D1F', '#0D1B3E', '#060D1F']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      {/* Ambient glow */}
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={[styles.container, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand */}
          <View style={styles.brand}>
            <View style={styles.logoOuter}>
              <View style={styles.logoInner}>
                <Ionicons name="pulse" size={32} color="#FFFFFF" />
              </View>
            </View>
            <Text style={styles.appName}>Glucora</Text>
            <Text style={styles.tagline}>AI-Powered Diabetes Management</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            {/* Tab switcher */}
            <View style={styles.tabs}>
              {(['login', 'register'] as Mode[]).map(m => (
                <TouchableOpacity
                  key={m} onPress={() => setMode(m)}
                  style={[styles.tab, mode === m && styles.tabActive]}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.tabText, mode === m && styles.tabTextActive]}>
                    {m === 'login' ? 'Sign In' : 'Create Account'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Fields */}
            <View style={styles.fields}>
              {mode === 'register' && (
                <View style={styles.inputGroup}>
                  <Ionicons name="person-outline" size={17} color="rgba(255,255,255,0.4)" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={name} onChangeText={setName}
                    placeholder="Full name"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    autoCapitalize="words"
                  />
                </View>
              )}

              <View style={styles.inputGroup}>
                <Ionicons name="mail-outline" size={17} color="rgba(255,255,255,0.4)" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={email} onChangeText={setEmail}
                  placeholder="Email address"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              <View style={styles.inputGroup}>
                <Ionicons name="lock-closed-outline" size={17} color="rgba(255,255,255,0.4)" style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  value={password} onChangeText={setPassword}
                  placeholder="Password"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  secureTextEntry={!showPass}
                />
                <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                  <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={17} color="rgba(255,255,255,0.4)" />
                </TouchableOpacity>
              </View>

              {mode === 'register' && (
                <>
                  <Text style={styles.fieldLabel}>Diabetes Type</Text>
                  <View style={styles.typeRow}>
                    {DIABETES_TYPES.map(t => (
                      <TouchableOpacity
                        key={t.key}
                        style={[styles.typeBtn, diabetesType === t.key && styles.typeBtnActive]}
                        onPress={() => setDiabetesType(t.key)}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.typeBtnText, diabetesType === t.key && styles.typeBtnTextActive]}>
                          {t.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}
            </View>

            {/* Submit */}
            <TouchableOpacity
              style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
              onPress={mode === 'login' ? handleLogin : handleRegister}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={['#6B8BFF', '#4F6EF7']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={styles.submitGradient}
              >
                {loading
                  ? <ActivityIndicator color="#FFFFFF" />
                  : <Text style={styles.submitBtnText}>
                      {mode === 'login' ? 'Sign In' : 'Create Account'}
                    </Text>
                }
              </LinearGradient>
            </TouchableOpacity>

            {mode === 'login' && (
              <View style={styles.hintBox}>
                <Ionicons name="information-circle-outline" size={13} color="rgba(255,255,255,0.3)" />
                <Text style={styles.hint}>
                  Demo: alex@example.com / password123
                </Text>
              </View>
            )}
          </View>

          {/* Features */}
          <View style={styles.features}>
            {[
              { icon: 'analytics-outline', text: 'AI-powered glucose analysis' },
              { icon: 'shield-checkmark-outline', text: 'Clinical-grade data privacy' },
              { icon: 'notifications-outline', text: 'Smart reminders & alerts' },
            ].map(f => (
              <View key={f.text} style={styles.feature}>
                <Ionicons name={f.icon as any} size={14} color="rgba(255,255,255,0.35)" />
                <Text style={styles.featureText}>{f.text}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.footer}>
            Glucora assists diabetes management.{'\n'}Always consult your healthcare provider.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  glowTop: {
    position: 'absolute',
    top: -80,
    left: '50%',
    marginLeft: -100,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#4F6EF7',
    opacity: 0.18,
  },
  glowBottom: {
    position: 'absolute',
    bottom: 80,
    right: -60,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#14B8A6',
    opacity: 0.12,
  },
  container: { paddingHorizontal: 24, gap: 28 },
  brand: { alignItems: 'center', gap: 10 },
  logoOuter: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: 'rgba(79,110,247,0.12)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(79,110,247,0.3)',
  },
  logoInner: {
    width: 68, height: 68, borderRadius: 34,
    backgroundColor: '#4F6EF7',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#4F6EF7',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
  },
  appName: { fontSize: 34, fontFamily: 'Inter_700Bold', color: '#FFFFFF', letterSpacing: -1 },
  tagline: { fontSize: 13, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.45)', textAlign: 'center' },
  card: {
    borderRadius: 28, padding: 24, gap: 18,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 14, padding: 4,
  },
  tab: {
    flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10,
  },
  tabActive: {
    backgroundColor: '#4F6EF7',
    shadowColor: '#4F6EF7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  tabText: { color: 'rgba(255,255,255,0.4)', fontFamily: 'Inter_500Medium', fontSize: 13 },
  tabTextActive: { color: '#FFFFFF', fontFamily: 'Inter_600SemiBold' },
  fields: { gap: 12 },
  inputGroup: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 14, paddingHorizontal: 14,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    minHeight: 52,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, height: 52, color: '#FFFFFF', fontFamily: 'Inter_400Regular', fontSize: 15 },
  eyeBtn: { padding: 6 },
  fieldLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontFamily: 'Inter_600SemiBold', fontSize: 12,
    letterSpacing: 0.5, textTransform: 'uppercase',
  },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  typeBtnActive: { backgroundColor: 'rgba(79,110,247,0.25)', borderColor: '#4F6EF7' },
  typeBtnText: { color: 'rgba(255,255,255,0.4)', fontFamily: 'Inter_500Medium', fontSize: 13 },
  typeBtnTextActive: { color: '#FFFFFF', fontFamily: 'Inter_600SemiBold' },
  submitBtn: { borderRadius: 16, overflow: 'hidden' },
  submitBtnDisabled: { opacity: 0.7 },
  submitGradient: {
    paddingVertical: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  submitBtnText: { color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 16, letterSpacing: -0.3 },
  hintBox: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  hint: { color: 'rgba(255,255,255,0.3)', fontFamily: 'Inter_400Regular', fontSize: 12, flex: 1 },
  features: { gap: 10 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { color: 'rgba(255,255,255,0.3)', fontFamily: 'Inter_400Regular', fontSize: 12 },
  footer: {
    textAlign: 'center',
    color: 'rgba(255,255,255,0.2)',
    fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 18,
  },
});
