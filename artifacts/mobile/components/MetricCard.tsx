import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useColors } from '@/hooks/useColors';

interface MetricCardProps {
  title: string;
  value: string | number;
  unit?: string;
  subtitle?: string;
  color?: string;
  icon?: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  onPress?: () => void;
  accentBg?: boolean;
}

export function MetricCard({
  title, value, unit, subtitle, color, icon, trend, onPress, accentBg,
}: MetricCardProps) {
  const colors = useColors();
  const valueColor = color ?? colors.primary;

  const trendSymbol = trend === 'up' ? '↑' : trend === 'down' ? '↓' : null;
  const trendColor = trend === 'up' ? colors.success : trend === 'down' ? colors.danger : colors.mutedForeground;

  const CardWrapper = onPress ? TouchableOpacity : View;

  return (
    <CardWrapper
      onPress={onPress}
      activeOpacity={0.85}
      style={[
        styles.card,
        {
          backgroundColor: accentBg ? `${valueColor}12` : colors.card,
          borderColor: accentBg ? `${valueColor}25` : colors.border,
        },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.mutedForeground }]}>{title}</Text>
        {icon ? (
          <View style={[styles.iconBox, { backgroundColor: `${valueColor}15` }]}>{icon}</View>
        ) : trendSymbol ? (
          <Text style={{ color: trendColor, fontSize: 14, fontFamily: 'Inter_600SemiBold' }}>{trendSymbol}</Text>
        ) : null}
      </View>
      <View style={styles.valueRow}>
        <Text style={[styles.value, { color: valueColor }]} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
        {unit ? (
          <Text style={[styles.unit, { color: colors.mutedForeground }]}>{unit}</Text>
        ) : null}
      </View>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]} numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </CardWrapper>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    flex: 1,
    minWidth: 140,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    flex: 1,
    marginRight: 4,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    marginBottom: 4,
  },
  value: {
    fontSize: 30,
    fontFamily: 'Inter_700Bold',
    lineHeight: 34,
    letterSpacing: -1,
  },
  unit: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    marginBottom: 3,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
});
