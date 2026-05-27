import React, { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useSelector } from 'react-redux';
import type { CustomerOrder } from '../../app/api/orderSync';
import { useOrderSync } from '../../hooks/useOrderSync';
import { RootState } from '../../store';
import { ROUTES } from '../../utils';
import type { UserStackParamList } from '../../navigations/userStackTypes';
import { SHOP_THEME as C } from '../../theme/shopTheme';
import {
  buildTrackingSteps,
  formatOrderStatus,
  formatPaymentStatus,
  orderStatusColor,
  type TrackStep,
} from '../../utils/orderTracking';

type OrderDetailProps = StackScreenProps<UserStackParamList, typeof ROUTES.ORDER_DETAIL>;

function formatPaymentMethod(method: string | undefined): string {
  if (!method) return '—';
  const m = method.toLowerCase();
  if (m === 'gcash') return 'GCash';
  if (m === 'maya' || m === 'paymaya') return 'Maya';
  if (m === 'grab_pay') return 'GrabPay';
  if (m === 'pickup') return 'Pay on pickup';
  if (m === 'cod') return 'Cash on delivery';
  if (m === 'card') return 'Card';
  return method;
}

function StepRow({ step, isLast }: { step: TrackStep; isLast?: boolean }) {
  const dotColor =
    step.state === 'done'
      ? C.success
      : step.state === 'current'
        ? C.accent
        : step.state === 'cancelled'
          ? C.danger
          : C.muted;

  return (
    <View style={styles.stepRow}>
      <View style={styles.stepRail}>
        <View style={[styles.stepDot, { backgroundColor: dotColor, borderColor: dotColor }]} />
        {!isLast ? <View style={styles.stepLine} /> : null}
      </View>
      <View style={styles.stepBody}>
        <Text
          style={[
            styles.stepLabel,
            step.state === 'current' && styles.stepLabelCurrent,
            step.state === 'cancelled' && styles.stepLabelCancelled,
          ]}
        >
          {step.label}
        </Text>
        <Text style={styles.stepDesc}>{step.description}</Text>
      </View>
    </View>
  );
}

const OrderDetailScreen: React.FC<OrderDetailProps> = ({ navigation, route }) => {
  const orderId = route.params.orderId;
  const token = useSelector((state: RootState) => state.auth.data?.token) as string | undefined;

  const { orders, loading, error, lastSyncedAt, reload } = useOrderSync({
    token,
    enabled: !!token,
  });

  const [refreshing, setRefreshing] = React.useState(false);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const order: CustomerOrder | undefined = useMemo(
    () => orders.find((o) => o.id === orderId),
    [orders, orderId],
  );

  const steps = useMemo(() => (order ? buildTrackingSteps(order) : []), [order]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await reload();
    } finally {
      setRefreshing(false);
    }
  }, [reload]);

  if (!order && loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={C.accent} style={{ marginTop: 48 }} />
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backLink}>← Back</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.centerBox}>
          <Text style={styles.errorTitle}>Order not found</Text>
          <Text style={styles.errorSub}>
            {error ?? `Order #${orderId} could not be loaded.`}
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => void reload()}>
            <Text style={styles.retryText}>Refresh</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const statusColor = orderStatusColor(order.status);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backLink}>← Orders</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Order #{order.id}</Text>
        {lastSyncedAt ? <Text style={styles.live}>Live</Text> : <View style={styles.liveSpacer} />}
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} />
        }
      >
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>Current status</Text>
          <View style={[styles.statusPill, { borderColor: statusColor }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>
              {formatOrderStatus(order.status)}
            </Text>
          </View>
          {order.paymentStatus ? (
            <Text style={styles.paymentMeta}>
              Payment: {formatPaymentStatus(order.paymentStatus)}
            </Text>
          ) : null}
          <Text style={styles.heroTotal}>₱{order.total.toFixed(2)}</Text>
          {order.createdAt && (
            <Text style={styles.heroDate}>
              Placed {new Date(order.createdAt).toLocaleString()}
            </Text>
          )}
        </View>

        <Text style={styles.sectionTitle}>Track your order</Text>
        <View style={styles.timelineCard}>
          {steps.map((step, index) => (
            <StepRow key={step.id} step={step} isLast={index === steps.length - 1} />
          ))}
        </View>

        <Text style={styles.sectionTitle}>Items</Text>
        <View style={styles.itemsCard}>
          {order.items && order.items.length > 0 ? (
            order.items.map((line, idx) => (
              <View key={`${order.id}-line-${idx}`} style={styles.lineRow}>
                <Text style={styles.lineName} numberOfLines={2}>
                  {line.quantity ?? 0}× {line.productName ?? 'Item'}
                </Text>
                <Text style={styles.linePrice}>₱{(line.subtotal ?? 0).toFixed(2)}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.muted}>No line items listed.</Text>
          )}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>₱{order.total.toFixed(2)}</Text>
          </View>
        </View>

        {order.payment && (
          <>
            <Text style={styles.sectionTitle}>Payment</Text>
            <View style={styles.infoCard}>
              <InfoLine label="Method" value={formatPaymentMethod(order.payment.method)} />
              <InfoLine label="Status" value={formatPaymentStatus(order.payment.status)} />
              {order.payment.amount != null && (
                <InfoLine label="Amount" value={`₱${order.payment.amount.toFixed(2)}`} />
              )}
            </View>
          </>
        )}

        {lastSyncedAt && (
          <Text style={styles.syncNote}>
            Last updated {new Date(lastSyncedAt).toLocaleTimeString()} — pull down to refresh.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.page },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  backLink: { color: C.accent, fontWeight: '700', fontSize: 15, marginRight: 12 },
  title: { flex: 1, fontSize: 18, fontWeight: '800', color: C.title },
  live: { color: C.success, fontSize: 11, fontWeight: '700' },
  liveSpacer: { width: 36 },
  scroll: { padding: 16, paddingBottom: 32 },
  heroCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 20,
    alignItems: 'center',
  },
  heroLabel: { color: C.muted, fontSize: 12, fontWeight: '600', textTransform: 'uppercase' },
  statusPill: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginTop: 10,
  },
  statusText: { fontSize: 16, fontWeight: '800' },
  paymentMeta: { color: C.muted, fontSize: 13, marginTop: 8 },
  heroTotal: { color: C.accentDark, fontSize: 28, fontWeight: '800', marginTop: 12 },
  heroDate: { color: C.muted, fontSize: 12, marginTop: 6 },
  sectionTitle: {
    color: C.title,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
  },
  timelineCard: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 20,
  },
  stepRow: { flexDirection: 'row', marginBottom: 4 },
  stepRail: { width: 28, alignItems: 'center' },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    marginTop: 4,
  },
  stepLine: {
    flex: 1,
    width: 2,
    backgroundColor: C.border,
    marginVertical: 4,
    minHeight: 28,
  },
  stepBody: { flex: 1, paddingBottom: 16 },
  stepLabel: { color: C.muted, fontSize: 14, fontWeight: '700' },
  stepLabelCurrent: { color: C.title },
  stepLabelCancelled: { color: C.danger },
  stepDesc: { color: C.muted, fontSize: 12, marginTop: 4, lineHeight: 18 },
  itemsCard: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 20,
  },
  lineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
    gap: 12,
  },
  lineName: { flex: 1, color: C.text, fontSize: 14 },
  linePrice: { color: C.title, fontWeight: '700', fontSize: 14 },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  totalLabel: { color: C.title, fontWeight: '800', fontSize: 16 },
  totalValue: { color: C.accentDark, fontWeight: '800', fontSize: 18 },
  infoCard: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  infoLabel: { color: C.muted, fontSize: 13 },
  infoValue: { color: C.text, fontSize: 13, fontWeight: '600' },
  muted: { color: C.muted, fontSize: 13 },
  syncNote: {
    color: C.muted,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
  },
  centerBox: { alignItems: 'center', marginTop: 48, paddingHorizontal: 24 },
  errorTitle: { color: C.title, fontSize: 18, fontWeight: '700' },
  errorSub: { color: C.muted, textAlign: 'center', marginTop: 8 },
  retryBtn: {
    marginTop: 16,
    backgroundColor: C.accent,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: { color: '#fff', fontWeight: '600' },
});

export default OrderDetailScreen;
