import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

const MENU_SECTIONS = [
  {
    label: 'Analytics & AI',
    items: [
      { title: 'AI Intelligence', subtitle: 'Personalized health insights', icon: 'sparkles-outline' as const, color: '#14B8A6', route: '/intelligence' as const },
      { title: 'Predictions', subtitle: 'AI-powered glucose forecasts', icon: 'bulb-outline' as const, color: '#4F6EF7', route: '/predictions' as const },
      { title: 'Analytics', subtitle: 'Deep data analysis', icon: 'stats-chart-outline' as const, color: '#8B5CF6', route: '/analytics' as const },
      { title: 'Weekly Report', subtitle: 'Summary & trends', icon: 'document-text-outline' as const, color: '#10B981', route: '/weekly-report' as const },
    ],
  },
  {
    label: 'Health & Lifestyle',
    items: [
      { title: 'Goals', subtitle: 'Health milestones', icon: 'trophy-outline' as const, color: '#F59E0B', route: '/goals' as const },
      { title: 'Meals', subtitle: 'Nutrition tracking', icon: 'restaurant-outline' as const, color: '#EC4899', route: '/meals' as const },
      { title: 'Quality of Life', subtitle: 'Well-being tracker', icon: 'heart-outline' as const, color: '#EF4444', route: '/qol' as const },
      { title: 'Timeline', subtitle: 'Your health history', icon: 'time-outline' as const, color: '#F97316', route: '/timeline' as const },
    ],
  },
  {
    label: 'Account',
    items: [
      { title: 'Settings', subtitle: 'Profile & preferences', icon: 'settings-outline' as const, color: '#6B7280', route: '/settings' as const },
    ],
  },
];

export default function MoreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const { t, isRTL } = useLanguage();

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const diabetesLabel: Record<string, string> = {
    type1: 'Type 1', type2: 'Type 2', gestational: 'Gestational',
  };

  const initials = user?.name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) ?? 'GU';

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 10, paddingBottom: botPad + 110 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile Card */}
      <LinearGradient colors={['#060D1F', '#0D1B3E', '#0A1828']} style={styles.profileCard}>
        {/* Ambient glow */}
        <View style={[styles.cardGlow, { backgroundColor: '#4F6EF7' }]} />

        <TouchableOpacity style={styles.editBtn} onPress={() => router.push('/settings')} activeOpacity={0.7}>
          <Ionicons name="pencil-outline" size={16} color="rgba(255,255,255,0.6)" />
        </TouchableOpacity>

        <View style={styles.avatarWrapper}>
          <View style={styles.avatarOuter}>
            <View style={styles.avatarInner}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          </View>
          <View style={[styles.onlineDot, { backgroundColor: '#34D399' }]} />
        </View>

        <Text style={styles.profileName}>{user?.name ?? 'Glucora User'}</Text>
        <Text style={styles.profileEmail}>{user?.email ?? ''}</Text>

        <View style={styles.profileBadges}>
          <View style={styles.profileBadge}>
            <Ionicons name="medical" size={11} color="#14B8A6" />
            <Text style={styles.profileBadgeText}>Diabetes {diabetesLabel[user?.diabetesType ?? 'type2']}</Text>
          </View>
          {user?.targetMin && (
            <View style={styles.profileBadge}>
              <Ionicons name="water" size={11} color="#6B8BFF" />
              <Text style={[styles.profileBadgeText, { color: '#6B8BFF' }]}>{user.targetMin}–{user.targetMax} mg/dL</Text>
            </View>
          )}
        </View>

        {/* Stats row */}
        {user?.emergencyContactName && (
          <View style={styles.statRow}>
            <View style={styles.statItem}>
              <Ionicons name="call-outline" size={12} color="rgba(255,255,255,0.4)" />
              <Text style={styles.statLabel}>Emergency</Text>
              <Text style={styles.statValue}>{user.emergencyContactName}</Text>
            </View>
          </View>
        )}
      </LinearGradient>

      {/* Menu Sections */}
      {MENU_SECTIONS.map(section => (
        <View key={section.label}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>{section.label.toUpperCase()}</Text>
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {section.items.map((item, idx) => (
              <React.Fragment key={item.title}>
                <TouchableOpacity
                  style={styles.menuRow}
                  onPress={() => router.push(item.route)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.menuIcon, { backgroundColor: `${item.color}15` }]}>
                    <Ionicons name={item.icon} size={21} color={item.color} />
                  </View>
                  <View style={styles.menuText}>
                    <Text style={[styles.menuTitle, { color: colors.foreground }]}>{item.title}</Text>
                    <Text style={[styles.menuSubtitle, { color: colors.mutedForeground }]}>{item.subtitle}</Text>
                  </View>
                  <Ionicons
                    name={isRTL ? 'chevron-back' : 'chevron-forward'}
                    size={16}
                    color={colors.mutedForeground}
                  />
                </TouchableOpacity>
                {idx < section.items.length - 1 && (
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                )}
              </React.Fragment>
            ))}
          </View>
        </View>
      ))}

      {/* Disclaimer */}
      <View style={[styles.disclaimerCard, { backgroundColor: `${colors.primary}08`, borderColor: `${colors.primary}20` }]}>
        <View style={[styles.disclaimerIcon, { backgroundColor: `${colors.primary}15` }]}>
          <Ionicons name="shield-checkmark-outline" size={16} color={colors.primary} />
        </View>
        <Text style={[styles.disclaimerText, { color: colors.mutedForeground }]}>
          Glucora assists with diabetes management. Always consult your healthcare provider before making medical decisions.
        </Text>
      </View>

      {/* Sign Out */}
      <TouchableOpacity
        style={[styles.logoutBtn, { backgroundColor: `${colors.danger}10`, borderColor: `${colors.danger}25` }]}
        onPress={handleSignOut}
        activeOpacity={0.8}
      >
        <Ionicons name="log-out-outline" size={18} color={colors.danger} />
        <Text style={[styles.logoutText, { color: colors.danger }]}>Sign Out</Text>
      </TouchableOpacity>

      <Text style={[styles.version, { color: colors.mutedForeground }]}>Glucora v2.0 · Made for people with diabetes</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 16 },
  profileCard: {
    borderRadius: 24, padding: 24, alignItems: 'center', gap: 8,
    overflow: 'hidden', position: 'relative',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  cardGlow: {
    position: 'absolute', top: -40, right: -40,
    width: 160, height: 160, borderRadius: 80, opacity: 0.12,
  },
  editBtn: {
    position: 'absolute', top: 16, right: 16,
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  avatarWrapper: { position: 'relative' },
  avatarOuter: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'rgba(79,110,247,0.15)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(79,110,247,0.3)',
  },
  avatarInner: {
    width: 66, height: 66, borderRadius: 33,
    backgroundColor: '#4F6EF7',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#4F6EF7', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,
  },
  avatarText: { fontSize: 26, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  onlineDot: {
    position: 'absolute', bottom: 2, right: 2,
    width: 14, height: 14, borderRadius: 7,
    borderWidth: 2, borderColor: '#060D1F',
  },
  profileName: { fontSize: 22, fontFamily: 'Inter_700Bold', color: '#FFFFFF', letterSpacing: -0.5, marginTop: 4 },
  profileEmail: { fontSize: 13, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.45)' },
  profileBadges: { flexDirection: 'row', gap: 8, marginTop: 4 },
  profileBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  profileBadgeText: { fontSize: 11, fontFamily: 'Inter_500Medium', color: '#14B8A6' },
  statRow: {
    flexDirection: 'row', gap: 12, marginTop: 4,
    paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)', width: '100%', justifyContent: 'center',
  },
  statItem: { alignItems: 'center', gap: 2 },
  statLabel: { fontSize: 10, fontFamily: 'Inter_500Medium', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: 0.4 },
  statValue: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: 'rgba(255,255,255,0.75)' },
  sectionLabel: {
    fontSize: 11, fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.8, textTransform: 'uppercase',
    paddingHorizontal: 4, marginBottom: -8,
  },
  sectionCard: {
    borderRadius: 20, borderWidth: 1, overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14, gap: 14,
  },
  menuIcon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  menuText: { flex: 1, gap: 2 },
  menuTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold', letterSpacing: -0.2 },
  menuSubtitle: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  divider: { height: 1, marginLeft: 76 },
  disclaimerCard: {
    flexDirection: 'row', gap: 12, padding: 14,
    borderRadius: 16, borderWidth: 1, alignItems: 'flex-start',
  },
  disclaimerIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  disclaimerText: { fontSize: 12, fontFamily: 'Inter_400Regular', flex: 1, lineHeight: 18 },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, padding: 16, borderRadius: 16, borderWidth: 1,
  },
  logoutText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  version: { fontSize: 11, fontFamily: 'Inter_400Regular', textAlign: 'center', paddingBottom: 4 },
});
