import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RiskAssessment, RiskLevel } from '@/types';
import { useColors } from '@/hooks/useColors';

interface RiskCardProps {
  assessment: RiskAssessment;
}

const RISK_CONFIG: Record<RiskLevel, { color: string; bg: string; label: string }> = {
  low: { color: '#10B981', bg: '#ECFDF5', label: 'LOW' },
  medium: { color: '#F59E0B', bg: '#FFFBEB', label: 'MEDIUM' },
  high: { color: '#EF4444', bg: '#FEF2F2', label: 'HIGH' },
  critical: { color: '#DC2626', bg: '#FEF2F2', label: 'CRITICAL' },
};

export function RiskCard({ assessment }: RiskCardProps) {
  const colors = useColors();
  const config = RISK_CONFIG[assessment.level];
  const isHypo = assessment.type === 'hypoglycemia';

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.header, { backgroundColor: config.bg }]}>
        <Ionicons
          name={assessment.level === 'low' ? 'checkmark-circle' : 'warning'}
          size={20}
          color={config.color}
        />
        <Text style={[styles.riskType, { color: config.color }]}>
          {isHypo ? 'Hypoglycemia' : 'Hyperglycemia'} Risk
        </Text>
        <View style={[styles.badge, { backgroundColor: config.color }]}>
          <Text style={styles.badgeText}>{config.label}</Text>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>Because:</Text>
        {assessment.factors.map((factor, i) => (
          <View key={i} style={styles.factorRow}>
            <View style={styles.factorInfo}>
              <Text style={[styles.factorName, { color: colors.foreground }]}>{factor.factor}</Text>
              <Text style={[styles.factorValue, { color: colors.mutedForeground }]}>{factor.value}</Text>
            </View>
            <View style={styles.factorRight}>
              <Ionicons
                name={factor.impactDirection === 'up' ? 'arrow-up' : 'arrow-down'}
                size={14}
                color={factor.impactDirection === 'up' ? colors.danger : colors.success}
              />
              <View style={styles.barContainer}>
                <View
                  style={[
                    styles.bar,
                    {
                      width: `${factor.riskContribution}%` as any,
                      backgroundColor: factor.riskContribution > 60 ? colors.danger : factor.riskContribution > 35 ? colors.warning : colors.success,
                    },
                  ]}
                />
              </View>
            </View>
          </View>
        ))}

        <View style={[styles.recommendation, { backgroundColor: config.bg }]}>
          <Ionicons name="bulb" size={16} color={config.color} />
          <Text style={[styles.recommendationText, { color: config.color }]}>
            {assessment.recommendation}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 8,
  },
  riskType: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    flex: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  body: {
    padding: 14,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  factorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  factorInfo: {
    flex: 1,
    gap: 1,
  },
  factorName: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  factorValue: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  factorRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: 100,
  },
  barContainer: {
    flex: 1,
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    borderRadius: 3,
  },
  recommendation: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 10,
    gap: 8,
    marginTop: 4,
  },
  recommendationText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    flex: 1,
    lineHeight: 18,
  },
});
