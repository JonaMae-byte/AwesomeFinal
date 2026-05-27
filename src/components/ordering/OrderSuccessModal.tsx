import React from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CART_THEME as T } from '../../theme/cartTheme';

interface OrderSuccessModalProps {
  visible: boolean;
  orderId?: number;
  onGoHome: () => void;
  onTrackOrder: () => void;
}

const OrderSuccessModal: React.FC<OrderSuccessModalProps> = ({
  visible,
  orderId,
  onGoHome,
  onTrackOrder,
}) => (
  <Modal visible={visible} transparent animationType="fade">
    <Pressable style={styles.backdrop}>
      <View style={styles.card}>
        <View style={styles.checkCircle}>
          <Text style={styles.checkMark}>✓</Text>
        </View>
        <Text style={styles.title}>Order placed successfully</Text>
        <Text style={styles.sub}>
          {orderId
            ? `Order #${orderId} is confirmed and being prepared.`
            : 'Your order has been confirmed and is now being prepared.'}
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={onGoHome}>
          <Text style={styles.primaryText}>Go to shop</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} onPress={onTrackOrder}>
          <Text style={styles.secondaryText}>Track your order</Text>
        </TouchableOpacity>
      </View>
    </Pressable>
  </Modal>
);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: T.card,
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
  },
  checkCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: T.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  checkMark: { color: '#fff', fontSize: 36, fontWeight: '800' },
  title: {
    color: T.title,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 10,
  },
  sub: {
    color: T.muted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: T.accent,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  secondaryBtn: {
    width: '100%',
    borderWidth: 1,
    borderColor: T.border,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryText: { color: T.text, fontWeight: '600', fontSize: 15 },
});

export default OrderSuccessModal;
