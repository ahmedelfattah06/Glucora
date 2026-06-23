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
          if (!existing) {
            await setItem(STORAGE_KEYS.USER_PROFILE, seedProfile);
          }
          await login(seedProfile.email, seedProfile.password);
        } else {
          Alert.alert('Login Failed', 'Invalid email or password. Try: alex@example.com / password123');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    console.log('REGISTER BUTTON PRESSED');
    if (!name || !email || !password) { Alert.alert('Error', 'Please fill all required fields'); return; }
    if (password.length < 6) { Alert.alert('Error', 'Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      await register({
        name, email, password,
        diabetesType,
        targetMin: 70,
        targetMax: 180,
      });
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
      <LinearGradient
        colors={['#0B1220', '#1E3A5F', '#0B1220']}
        style={StyleSheet.absoluteFill}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[styles.container, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 20 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandSection}>
            <View style={styles.logoCircle}>
              <Ionicons name="pulse" size={36} color="#FFFFFF" />
            </View>
            <Text style={styles.appName}>Glucora</Text>
            <Text style={styles.tagline}>Your AI-Powered Diabetes Companion</Text>
          </View>

          <View style={[styles.card, { backgroundColor: 'rgba(255,255,255,0.08)' }]}>
            <View style={styles.modeToggle}>
              {(['login', 'register'] as Mode[]).map(m => (
                <TouchableOpacity
                  key={m}
                  style={[styles.modeBtn, mode === m && styles.modeBtnActive]}
                  onPress={() => setMode(m)}
                >
                  <Text style={[styles.modeBtnText, mode === m && styles.modeBtnTextActive]}>
                    {m === 'login' ? 'Sign In' : 'Create Account'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.fields}>
              {mode === 'register' && (
                <View style={styles.inputWrap}>
                  <Ionicons name="person-outline" size={18} color="rgba(255,255,255,0.5)" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="Full name"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    autoCapitalize="words"
                  />
                </View>
              )}

              <View style={styles.inputWrap}>
                <Ionicons name="mail-outline" size={18} color="rgba(255,255,255,0.5)" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email address"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              <View style={styles.inputWrap}>
                <Ionicons name="lock-closed-outline" size={18} color="rgba(255,255,255,0.5)" style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  secureTextEntry={!showPass}
                />
                <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                  <Ionicons name={showPass ? 'eye-off' : 'eye'} size={18} color="rgba(255,255,255,0.5)" />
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

            <TouchableOpacity
              style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
              onPress={mode === 'login' ? handleLogin : handleRegister}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator color="#FFFFFF" />
                : <Text style={styles.submitBtnText}>{mode === 'login' ? 'Sign In' : 'Create Account'}</Text>
              }
            </TouchableOpacity>

            {mode === 'login' && (
              <Text style={styles.hint}>
                Try: alex@example.com / password123
              </Text>
            )}
          </View>

          <Text style={styles.footer}>
            Glucora uses AI to assist diabetes management.{'\n'}Always consult your healthcare provider.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 24, gap: 32 },
  brandSection: { alignItems: 'center', gap: 12 },
  logoCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#2563EB',
    alignItems: 'center', justifyContent: 'center',
  },
  appName: { fontSize: 36, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  tagline: { fontSize: 14, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.6)', textAlign: 'center' },
  card: { borderRadius: 24, padding: 24, gap: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  modeToggle: { flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 12, padding: 4 },
  modeBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  modeBtnActive: { backgroundColor: '#2563EB' },
  modeBtnText: { color: 'rgba(255,255,255,0.5)', fontFamily: 'Inter_500Medium', fontSize: 14 },
  modeBtnTextActive: { color: '#FFFFFF' },
  fields: { gap: 12 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 12, paddingHorizontal: 14,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, height: 48, color: '#FFFFFF', fontFamily: 'Inter_400Regular', fontSize: 15 },
  eyeBtn: { padding: 4 },
  fieldLabel: { color: 'rgba(255,255,255,0.6)', fontFamily: 'Inter_500Medium', fontSize: 13 },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeBtn: {
    flex: 1, padding: 10, borderRadius: 10, alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  typeBtnActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  typeBtnText: { color: 'rgba(255,255,255,0.5)', fontFamily: 'Inter_500Medium', fontSize: 13 },
  typeBtnTextActive: { color: '#FFFFFF' },
  submitBtn: {
    backgroundColor: '#2563EB', borderRadius: 14, padding: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  submitBtnDisabled: { opacity: 0.7 },
  submitBtnText: { color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', fontSize: 16 },
  hint: { textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontFamily: 'Inter_400Regular', fontSize: 12 },
  footer: { textAlign: 'center', color: 'rgba(255,255,255,0.3)', fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 18 },
});
