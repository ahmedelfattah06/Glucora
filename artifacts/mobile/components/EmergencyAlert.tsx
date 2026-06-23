import React, { useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Linking,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

interface EmergencyAlertProps {
  visible: boolean;
  glucoseValue: number;
  emergencyPhone?: string;
  onDismiss: () => void;
}

export function EmergencyAlert({ visible, glucoseValue, emergencyPhone, onDismiss }: EmergencyAlertProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.05, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      pulse.start();
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
      return () => pulse.stop();
    } else {
      fadeAnim.setValue(0);
    }
  }, [visible, fadeAnim, pulseAnim]);

  const handleCallEmergency = () => {
    if (emergencyPhone) {
      Linking.openURL(`tel:${emergencyPhone}`);
    } else {
      Linking.openURL('tel:911');
    }
  };

  const handleShareLocation = () => {
    Linking.openURL('https://www.google.com/maps');
  };

  const handleConfirmSafe = () => {
    Alert.alert(
      'Confirm Safety',
      'Are you sure you are safe and your glucose level is improving?',
      [
        { text: 'Not yet', style: 'cancel' },
        { text: 'I am safe', style: 'default', onPress: onDismiss },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="fade" transparent={false} statusBarTranslucent>
      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
        <Animated.View style={[styles.pulseContainer, { transform: [{ scale: pulseAnim }] }]}>
          <View style={styles.iconCircle}>
            <Ionicons name="warning" size={56} color="#FFFFFF" />
          </View>
        </Animated.View>

        <Text style={styles.title}>Severe Hypoglycemia</Text>
        <Text style={styles.subtitle}>Detected</Text>

        <View style={styles.valueBox}>
          <Text style={styles.glucoseValue}>{glucoseValue}</Text>
          <Text style={styles.glucoseUnit}>mg/dL</Text>
        </View>

        <Text style={styles.message}>
          Your glucose is critically low.{'\n'}Act immediately.
        </Text>

        <Text style={styles.instruction}>
          Consume 15–20g of fast-acting carbohydrates right away (juice, glucose tablets, candy).
        </Text>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.emergencyBtn} onPress={handleCallEmergency}>
            <Ionicons name="call" size={22} color="#FFFFFF" />
            <Text style={styles.emergencyBtnText}>Call Emergency Contact</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.locationBtn} onPress={handleShareLocation}>
            <Ionicons name="location" size={22} color="#FFFFFF" />
            <Text style={styles.locationBtnText}>Share My Location</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.safeBtn} onPress={handleConfirmSafe}>
          <Text style={styles.safeBtnText}>I am safe — Dismiss</Text>
        </TouchableOpacity>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#8B0000',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  pulseContainer: {
    marginBottom: 24,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  title: {
    fontSize: 30,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 36,
  },
  subtitle: {
    fontSize: 24,
    fontFamily: 'Inter_700Bold',
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 20,
  },
  valueBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginBottom: 20,
    gap: 8,
  },
  glucoseValue: {
    fontSize: 52,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  glucoseUnit: {
    fontSize: 20,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.8)',
  },
  message: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 26,
  },
  instruction: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 20,
  },
  actions: {
    width: '100%',
    gap: 12,
    marginBottom: 20,
  },
  emergencyBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  emergencyBtnText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#8B0000',
  },
  locationBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  locationBtnText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
  safeBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  safeBtnText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.7)',
    textDecorationLine: 'underline',
  },
});
