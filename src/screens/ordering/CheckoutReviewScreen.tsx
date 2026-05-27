import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Linking,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useSelector } from 'react-redux';
import { ROUTES } from '../../utils';
import { RootState } from '../../store';
import { checkoutOrder, fetchOrderingCatalog } from '../../app/api/ordering';
import {
  fetchPaymentMethods,
  fetchPaymentStatus,
  offlinePaymentMethodsOnly,
  paymongoCheckout,
  type PaymentMethodId,
  type PaymentMethodOption,
  type PayMongoMethodId,
} from '../../app/api/payment';
import { useOrderingCart } from '../../context/OrderingCartContext';
import SwipeToConfirmButton from '../../components/ordering/SwipeToConfirmButton';
import OrderSuccessModal from '../../components/ordering/OrderSuccessModal';
import { CART_THEME as T } from '../../theme/cartTheme';
import type { UserStackParamList } from '../../navigations/userStackTypes';

type CheckoutReviewProps = StackScreenProps<
  UserStackParamList,
  typeof ROUTES.CHECKOUT_REVIEW
>;

const PAYMONGO_METHODS: PayMongoMethodId[] = ['gcash', 'maya', 'card', 'grab_pay'];

const PAYMENT_SUBS: Record<PaymentMethodId, string> = {
  gcash: 'Pay securely via PayMongo',
  maya: 'Pay securely via PayMongo',
  card: 'Visa, Mastercard via PayMongo',
  grab_pay: 'Pay via GrabPay',
  pickup: 'Cash or card at JMB Prints',
  cod: 'When available in your area',
};

function isPayMongoMethod(id: PaymentMethodId): id is PayMongoMethodId {
  return PAYMONGO_METHODS.includes(id as PayMongoMethodId);
}

const CheckoutReviewScreen: React.FC<CheckoutReviewProps> = ({ navigation, route }) => {
  const promoDiscount = route.params?.promoDiscount ?? 0;

  const token = useSelector((state: RootState) => state.auth.data?.token) as string | undefined;
  const username = useSelector(
    (state: RootState) => state.auth.data?.user?.username ?? 'Customer',
  );
  const { cart, cartCount, clearCart } = useOrderingCart();

  const [products, setProducts] = useState<Awaited<ReturnType<typeof fetchOrderingCatalog>>['products']>([]);
  const [paymentOptions, setPaymentOptions] = useState<PaymentMethodOption[]>(
    offlinePaymentMethodsOnly(),
  );
  const [paymongoEnabled, setPaymongoEnabled] = useState(false);
  const [payMethod, setPayMethod] = useState<PaymentMethodId>('pickup');
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [successVisible, setSuccessVisible] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState<number | undefined>();
  const [pendingPaymentId, setPendingPaymentId] = useState<number | null>(null);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    void Promise.all([
      fetchOrderingCatalog(token),
      fetchPaymentMethods(token).catch(() => ({
        methods: offlinePaymentMethodsOnly(),
        paymongoEnabled: false,
      })),
    ])
      .then(([catalog, payments]) => {
        setProducts(catalog.products);
        const methods =
          payments.methods.length > 0 ? payments.methods : offlinePaymentMethodsOnly();
        setPaymentOptions(methods);
        setPaymongoEnabled(payments.paymongoEnabled);
        setPayMethod((current) =>
          methods.some((m) => m.id === current) ? current : (methods[0]?.id ?? 'pickup'),
        );
      })
      .finally(() => setLoading(false));
  }, [token]);

  const cartLines = useMemo(
    () =>
      products
        .filter((p) => (cart[p.id] ?? 0) > 0)
        .map((p) => ({ product: p, qty: cart[p.id]! })),
    [cart, products],
  );

  const billingAmount = useMemo(
    () => cartLines.reduce((sum, line) => sum + line.qty * line.product.price, 0),
    [cartLines],
  );
  const deliveryFee = 0;
  const taxAmount = 0;
  const totalAmount = billingAmount - promoDiscount + deliveryFee + taxAmount;

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const handlePaymentSuccess = useCallback(
    (orderId: number) => {
      stopPolling();
      setPendingPaymentId(null);
      setPlacing(false);
      setPlacedOrderId(orderId);
      clearCart();
      setSuccessVisible(true);
    },
    [clearCart, stopPolling],
  );

  const pollPaymentStatus = useCallback(
    async (paymentId: number) => {
      if (!token) return;
      try {
        const { payment, order } = await fetchPaymentStatus(token, paymentId);
        if (payment.status === 'paid' && order?.id) {
          handlePaymentSuccess(order.id);
        } else if (payment.status === 'failed') {
          stopPolling();
          setPlacing(false);
          setPendingPaymentId(null);
          Alert.alert(
            'Payment failed',
            payment.failureMessage ?? 'Your payment could not be completed.',
          );
        }
      } catch {
        // Keep polling until timeout
      }
    },
    [token, handlePaymentSuccess, stopPolling],
  );

  const startPolling = useCallback(
    (paymentId: number) => {
      stopPolling();
      setPendingPaymentId(paymentId);
      void pollPaymentStatus(paymentId);
      pollRef.current = setInterval(() => void pollPaymentStatus(paymentId), 2500);
      setTimeout(() => {
        if (pollRef.current) {
          stopPolling();
          setPlacing(false);
          Alert.alert(
            'Payment pending',
            'If you completed payment, check My Orders in a moment. Otherwise try again.',
          );
        }
      }, 120000);
    },
    [pollPaymentStatus, stopPolling],
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && pendingPaymentId) {
        void pollPaymentStatus(pendingPaymentId);
      }
    });
    return () => {
      sub.remove();
      stopPolling();
    };
  }, [pendingPaymentId, pollPaymentStatus, stopPolling]);

  const placeOrder = useCallback(async () => {
    if (!token || cartCount === 0 || placing) return;

    const items = Object.entries(cart).map(([productId, quantity]) => ({
      productId: Number(productId),
      quantity,
    }));

    setPlacing(true);

    try {
      if (isPayMongoMethod(payMethod)) {
        if (!paymongoEnabled) {
          Alert.alert(
            'Online payment unavailable',
            'PayMongo is not configured on the server. Choose Pay on pickup or Cash on delivery.',
          );
          setPayMethod('pickup');
          setPlacing(false);
          return;
        }
        const result = await paymongoCheckout(token, items, payMethod);
        const redirectUrl = result.redirectUrl?.trim();
        if (!redirectUrl) {
          throw new Error('Payment link was not returned by the server.');
        }
        const canOpen = await Linking.canOpenURL(redirectUrl);
        if (!canOpen) {
          throw new Error('Cannot open PayMongo payment page on this device.');
        }
        await Linking.openURL(redirectUrl);
        setPlacing(false);
        startPolling(result.payment.id);
        return;
      }

      const result = await checkoutOrder(token, items);
      setPlacedOrderId(result.order.id);
      clearCart();
      setSuccessVisible(true);
      setPlacing(false);
    } catch (e) {
      let msg = e instanceof Error ? e.message : 'Checkout failed';
      if (
        msg.includes('PayMongo') ||
        msg.includes('secretKey') ||
        msg.includes('not configured')
      ) {
        msg =
          'Online payment is not set up on the server yet. Choose Pay on pickup or Cash on delivery.';
        if (!paymentOptions.some((m) => m.id === 'pickup')) {
          setPaymentOptions(offlinePaymentMethodsOnly());
        }
        setPaymongoEnabled(false);
        setPayMethod('pickup');
      }
      Alert.alert('Checkout failed', msg);
      setPlacing(false);
    }
  }, [token, cart, cartCount, placing, clearCart, payMethod, paymongoEnabled, paymentOptions, startPolling]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={T.accent} style={{ marginTop: 48 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={styles.backBtn}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionLabel}>Payment method</Text>
        {!paymongoEnabled && (
          <Text style={styles.paymongoDisabledNote}>
            GCash, Maya, and card pay are unavailable until PayMongo keys are added on the server.
            You can still place your order with pickup or COD.
          </Text>
        )}
        {paymentOptions.map((opt) => {
          const selected = payMethod === opt.id;
          return (
            <TouchableOpacity
              key={opt.id}
              style={[styles.payCard, selected && styles.payCardSelected]}
              onPress={() => setPayMethod(opt.id)}
            >
              <View style={styles.payRadio}>
                {selected && <View style={styles.payRadioInner} />}
              </View>
              <View style={styles.payBody}>
                <Text style={styles.payLabel}>{opt.label}</Text>
                <Text style={styles.paySub}>{PAYMENT_SUBS[opt.id]}</Text>
              </View>
            </TouchableOpacity>
          );
        })}

        <Text style={[styles.sectionLabel, { marginTop: 20 }]}>Pickup / delivery</Text>
        <TouchableOpacity style={styles.addressCard} activeOpacity={0.85}>
          <Text style={styles.addressIcon}>📍</Text>
          <View style={styles.addressBody}>
            <Text style={styles.addressTitle}>JMB Prints — store pickup</Text>
            <Text style={styles.addressSub}>Order for {username}</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.billingCard}>
          <Text style={styles.billingTitle}>Billing summary</Text>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Billing amount</Text>
            <Text style={styles.billValue}>₱{billingAmount.toFixed(2)}</Text>
          </View>
          {promoDiscount > 0 && (
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Promo</Text>
              <Text style={[styles.billValue, styles.billDiscount]}>
                -₱{promoDiscount.toFixed(2)}
              </Text>
            </View>
          )}
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Delivery</Text>
            <Text style={styles.billValue}>Free</Text>
          </View>
          <View style={styles.billDivider} />
          <View style={styles.billRow}>
            <Text style={styles.billTotalLabel}>Total amount</Text>
            <Text style={styles.billTotalValue}>₱{totalAmount.toFixed(2)}</Text>
          </View>
        </View>

        {isPayMongoMethod(payMethod) && (
          <Text style={styles.paymongoNote}>
            You will complete payment in {payMethod === 'gcash' ? 'GCash' : payMethod === 'maya' ? 'Maya' : payMethod === 'card' ? 'card checkout' : 'GrabPay'}, then return to this app.
          </Text>
        )}
      </ScrollView>

      <SwipeToConfirmButton
        label={isPayMongoMethod(payMethod) ? 'Swipe to pay now' : 'Swipe to place order'}
        onConfirm={() => void placeOrder()}
        disabled={cartCount === 0}
        loading={placing}
      />

      <OrderSuccessModal
        visible={successVisible}
        orderId={placedOrderId}
        onGoHome={() => {
          setSuccessVisible(false);
          navigation.navigate(ROUTES.ORDERING as never);
        }}
        onTrackOrder={() => {
          setSuccessVisible(false);
          if (placedOrderId) {
            navigation.navigate(ROUTES.ORDER_DETAIL, { orderId: placedOrderId });
          } else {
            navigation.navigate(ROUTES.MY_ORDERS);
          }
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: T.page },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: T.card,
    borderBottomWidth: 1,
    borderBottomColor: T.border,
  },
  backBtn: { fontSize: 24, color: T.text, width: 40 },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '800', color: T.title, textAlign: 'center' },
  headerSpacer: { width: 40 },
  scroll: { padding: 16, paddingBottom: 24 },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: T.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  payCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: T.border,
  },
  payCardSelected: { borderColor: T.accent, backgroundColor: T.accentSoft },
  payRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: T.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  payRadioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: T.accent,
  },
  payBody: { flex: 1 },
  payLabel: { fontSize: 15, fontWeight: '700', color: T.title },
  paySub: { fontSize: 12, color: T.muted, marginTop: 2 },
  addressCard: {
    flexDirection: 'row',
    backgroundColor: T.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: T.border,
    marginBottom: 20,
  },
  addressIcon: { fontSize: 22, marginRight: 12 },
  addressBody: { flex: 1 },
  addressTitle: { fontSize: 14, fontWeight: '700', color: T.title },
  addressSub: { fontSize: 12, color: T.muted, marginTop: 4 },
  billingCard: {
    backgroundColor: T.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: T.border,
  },
  billingTitle: { fontSize: 16, fontWeight: '800', color: T.title, marginBottom: 14 },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  billLabel: { color: T.muted, fontSize: 14 },
  billValue: { color: T.text, fontSize: 14, fontWeight: '600' },
  billDiscount: { color: T.success },
  billDivider: { height: 1, backgroundColor: T.border, marginVertical: 8 },
  billTotalLabel: { fontSize: 16, fontWeight: '800', color: T.title },
  billTotalValue: { fontSize: 20, fontWeight: '800', color: T.title },
  paymongoNote: {
    marginTop: 16,
    fontSize: 12,
    color: T.muted,
    lineHeight: 18,
    textAlign: 'center',
  },
  paymongoDisabledNote: {
    fontSize: 12,
    color: T.muted,
    lineHeight: 18,
    marginBottom: 12,
    padding: 12,
    backgroundColor: T.accentSoft,
    borderRadius: 10,
  },
});

export default CheckoutReviewScreen;
