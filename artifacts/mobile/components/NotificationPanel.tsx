import React from 'react';
import { View, Text, TouchableOpacity, FlatList, StyleSheet, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppNotification } from '@/types';
import { useColors } from '@/hooks/useColors';
import { useData } from '@/context/DataContext';

const ICON_MAP: Record<AppNotification['type'], { name: keyof typeof Ionicons.glyphMap; color: string }> = {
  medication: { name: 'medical', color: '#2563EB' },
  glucose_check: { name: 'water', color: '#14B8A6' },
  low_alert: { name: 'warning', color: '#F59E0B' },
  critical_low: { name: 'warning', color: '#EF4444' },
  high_alert: { name: 'arrow-up-circle', color: '#F97316' },
  daily_summary: { name: 'stats-chart', color: '#8B5CF6' },
  ai_recommendation: { name: 'bulb', color: '#10B981' },
};

interface NotificationPanelProps {
  visible: boolean;
  onClose: () => void;
}

export function NotificationPanel({ visible, onClose }: NotificationPanelProps) {
  const colors = useColors();
  const { notifications, markAllNotificationsRead } = useData();

  const formatTime = (ts: string) => {
    const d = new Date(ts);
    const now = new Date();
    const diff = (now.getTime() - d.getTime()) / 60000;
    if (diff < 60) return `${Math.round(diff)}m ago`;
    if (diff < 1440) return `${Math.round(diff / 60)}h ago`;
    return `${Math.round(diff / 1440)}d ago`;
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.mutedForeground} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.foreground }]}>Notifications</Text>
          <TouchableOpacity onPress={markAllNotificationsRead}>
            <Text style={[styles.readAll, { color: colors.primary }]}>Mark all read</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={notifications}
          keyExtractor={n => n.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const icon = ICON_MAP[item.type] ?? { name: 'notifications' as const, color: colors.primary };
            return (
              <View style={[
                styles.item,
                { backgroundColor: item.read ? colors.card : colors.secondary, borderColor: colors.border },
              ]}>
                <View style={[styles.iconWrap, { backgroundColor: `${icon.color}20` }]}>
                  <Ionicons name={icon.name} size={20} color={icon.color} />
                </View>
                <View style={styles.itemContent}>
                  <Text style={[styles.itemTitle, { color: colors.foreground }]}>{item.title}</Text>
                  <Text style={[styles.itemMessage, { color: colors.mutedForeground }]} numberOfLines={2}>
                    {item.message}
                  </Text>
                  <Text style={[styles.itemTime, { color: colors.mutedForeground }]}>
                    {formatTime(item.timestamp)}
                  </Text>
                </View>
                {!item.read && <View style={[styles.dot, { backgroundColor: colors.primary }]} />}
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="notifications-off-outline" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No notifications</Text>
            </View>
          }
        />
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
    paddingTop: 20,
    borderBottomWidth: 1,
  },
  title: { fontSize: 17, fontFamily: 'Inter_600SemiBold' },
  readAll: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  list: { padding: 16, gap: 10 },
  item: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemContent: { flex: 1, gap: 2 },
  itemTitle: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  itemMessage: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  itemTime: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 15, fontFamily: 'Inter_400Regular' },
});
