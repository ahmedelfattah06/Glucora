import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

export default function MoreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const { t, isRTL } = useLanguage();

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const diabetesLabel: Record<string, string> = {
    type1: t('diabetes_type1'), type2: t('diabetes_type2'), gestational: t('diabetes_gestational'),
  };

  const MENU_ITEMS = [
    { title: t('intelligence'), subtitle: t('intelligence_sub'), icon: 'sparkles-outline' as const, color: '#14B8A6', route: '/intelligence' as const },
    { title: t('ai_predictions'), subtitle: t('ai_predictions_sub'), icon: 'bulb-outline' as const, color: '#2563EB', route: '/predictions' as const },
    { title: t('analytics'), subtitle: t('analytics_sub'), icon: 'stats-chart-outline' as const, color: '#8B5CF6', route: '/analytics' as const },
    { title: t('goals'), subtitle: t('goals_sub'), icon: 'trophy-outline' as const, color: '#F59E0B', route: '/goals' as const },
    { title: t('meals'), subtitle: t('meals_sub'), icon: 'restaurant-outline' as const, color: '#EC4899', route: '/meals' as const },
    { title: t('weekly_report'), subtitle: t('weekly_report_sub'), icon: 'document-text-outline' as const, color: '#10B981', route: '/weekly-report' as const },
    { title: t('qol'), subtitle: t('qol_sub'), icon: 'heart-outline' as const, color: '#EF4444', route: '/qol' as const },
    { title: t('timeline'), subtitle: t('timeline_sub'), icon: 'time-outline' as const, color: '#F97316', route: '/timeline' as const },
    { title: t('settings'), subtitle: t('settings_sub'), icon: 'settings-outline' as const, color: '#6B7280', route: '/settings' as const },
  ];

  const handleSignOut = () => {
    Alert.alert(t('sign_out'), t('sign_out_confirm'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('sign_out'), style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 10, paddingBottom: botPad + 100 }]}
    >
      <View style={styles.profileSection}>
        <LinearGradient colors={['#0B1220', '#1E3A5F']} style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{user?.name?.split(' ').map(w => w[0]).join('').toUpperCase() ?? 'GU'}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.name ?? 'Glucora User'}</Text>
            <Text style={styles.profileEmail}>{user?.email ?? ''}</Text>
            <View style={styles.profileBadge}>
              <Ionicons name="medical" size={12} color="#14B8A6" />
              <Text style={styles.profileBadgeText}>Diabetes {diabetesLabel[user?.diabetesType ?? 'type2']}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => router.push('/settings')} style={styles.editBtn}>
            <Ionicons name="pencil" size={16} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
        </LinearGradient>

        {user?.targetMin && (
          <View style={[styles.targetCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.targetItem}>
              <Text style={[styles.targetLabel, { color: colors.mutedForeground }]}>{t('target_range')}</Text>
              <Text style={[styles.targetValue, { color: colors.primary }]}>{user.targetMin}–{user.targetMax} mg/dL</Text>
            </View>
            <View style={[styles.targetDivider, { backgroundColor: colors.border }]} />
            <View style={styles.targetItem}>
              <Text style={[styles.targetLabel, { color: colors.mutedForeground }]}>{t('emergency')}</Text>
              <Text style={[styles.targetValue, { color: colors.success }]}>
                {user.emergencyContactName ?? t('not_set')}
              </Text>
            </View>
          </View>
        )}
      </View>

      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('features')}</Text>
      {MENU_ITEMS.map(item => (
        <TouchableOpacity
          key={item.title}
          style={[styles.menuCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => router.push(item.route)}
        >
          <View style={[styles.menuIcon, { backgroundColor: `${item.color}15` }]}>
            <Ionicons name={item.icon} size={24} color={item.color} />
          </View>
          <View style={styles.menuText}>
            <Text style={[styles.menuTitle, { color: colors.foreground }]}>{item.title}</Text>
            <Text style={[styles.menuSubtitle, { color: colors.mutedForeground }]}>{item.subtitle}</Text>
          </View>
          <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.mutedForeground} />
        </TouchableOpacity>
      ))}

      <View style={[styles.disclaimerCard, { backgroundColor: colors.muted, borderColor: colors.border }]}>
        <Ionicons name="information-circle-outline" size={16} color={colors.mutedForeground} />
        <Text style={[styles.disclaimerText, { color: colors.mutedForeground }]}>{t('disclaimer_health')}</Text>
      </View>

      <TouchableOpacity style={[styles.logoutBtn, { borderColor: colors.border }]} onPress={handleSignOut}>
        <Ionicons name="log-out-outline" size={18} color={colors.danger} />
        <Text style={[styles.logoutText, { color: colors.danger }]}>{t('sign_out')}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 20, gap: 16 },
  profileSection: { gap: 10 },
  profileCard: { borderRadius: 20, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatarCircle: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 20, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  profileInfo: { flex: 1, gap: 4 },
  profileName: { fontSize: 17, fontFamily: 'Inter_600SemiBold', color: '#FFFFFF' },
  profileEmail: { fontSize: 13, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.6)' },
  profileBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  profileBadgeText: { fontSize: 11, fontFamily: 'Inter_500Medium', color: '#14B8A6' },
  editBtn: { padding: 8 },
  targetCard: { borderRadius: 14, padding: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center' },
  targetItem: { flex: 1, alignItems: 'center', gap: 4 },
  targetLabel: { fontSize: 11, fontFamily: 'Inter_500Medium', textTransform: 'uppercase', letterSpacing: 0.3 },
  targetValue: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  targetDivider: { width: 1, height: 40 },
  sectionTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  menuCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 16, borderWidth: 1, gap: 14 },
  menuIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  menuText: { flex: 1, gap: 3 },
  menuTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  menuSubtitle: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  disclaimerCard: { flexDirection: 'row', gap: 8, padding: 14, borderRadius: 12, borderWidth: 1, alignItems: 'flex-start' },
  disclaimerText: { fontSize: 12, fontFamily: 'Inter_400Regular', flex: 1, lineHeight: 18 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16, borderRadius: 14, borderWidth: 1 },
  logoutText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
});
