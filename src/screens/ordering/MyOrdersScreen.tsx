import React, { useCallback } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useSelector } from 'react-redux';
import { useOrderSync } from '../../hooks/useOrderSync';
import { RootState } from '../../store';
import { ROUTES } from '../../utils';
import type { UserStackParamList } from '../../navigations/userStackTypes';
import { SHOP_THEME as C } from '../../theme/shopTheme';
import type { CustomerOrder } from '../../app/api/orderSync';
import {
  formatOrderStatus,
  formatPaymentStatus,
  orderStatusColor,
} from '../../utils/orderTracking';

type MyOrdersScreenProps = StackScreenProps<UserStackParamList, typeof ROUTES.MY_ORDERS>;

const MyOrdersScreen: React.FC<MyOrdersScreenProps> = ({ navigation }) => {
  const { data } = useSelector((state: RootState) => state.auth);
  const token = data?.token as string | undefined;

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

  const onRefresh = useCallback(async () => {
    if (!token) return;
    setRefreshing(true);
    try {
      await reload();
    } finally {
      setRefreshing(false);
    }
  }, [token, reload]);

  const openOrder = useCallback(
    (orderId: number) => {
      navigation.navigate(ROUTES.ORDER_DETAIL, { orderId });
    },
    [navigation],
  );

  const renderOrder = ({ item }: { item: CustomerOrder }) => {
    const statusColor = orderStatusColor(item.status);
    const preview =
      item.items && item.items.length > 0
        ? item.items
            .slice(0, 2)
            .map((l) => `${l.quantity ?? 0}× ${l.productName ?? 'Item'}`)
            .join(', ')
        : null;

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => openOrder(item.id)}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.orderId}>Order #{item.id}</Text>
          <View style={[styles.statusPill, { borderColor: statusColor }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>
              {formatOrderStatus(item.status)}
            </Text>
          </View>
        </View>
        <Text style={styles.total}>₱{item.total.toFixed(2)}</Text>
        {item.paymentStatus ? (
          <Text style={styles.paymentLine}>
            Payment: {formatPaymentStatus(item.paymentStatus)}
          </Text>
        ) : null}
        {item.createdAt && (
          <Text style={styles.meta}>{new Date(item.createdAt).toLocaleString()}</Text>
        )}
        {preview ? (
          <Text style={styles.preview} numberOfLines={1}>
            {preview}
            {(item.items?.length ?? 0) > 2 ? '…' : ''}
          </Text>
        ) : null}
        <View style={styles.trackRow}>
          <Text style={styles.trackLink}>View & track order</Text>
          <Text style={styles.chevron}>›</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.navigate(ROUTES.ORDERING)}>
          <Text style={styles.backLink}>← Shop</Text>
        </TouchableOpacity>
        <Text style={styles.title}>My Orders</Text>
        {lastSyncedAt ? <Text style={styles.live}>● Live</Text> : <View style={styles.liveSpacer} />}
      </View>

      {lastSyncedAt && orders.length > 0 && (
        <Text style={styles.syncHint}>
          Status updates automatically when the shop changes your order.
        </Text>
      )}

      {loading && orders.length === 0 ? (
        <ActivityIndicator color={C.accent} style={styles.loader} />
      ) : error ? (
        <View style={styles.centerBox}>
          <Text style={styles.error}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => reload()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderOrder}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.empty}>No orders yet. Place one from the shop.</Text>
          }
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} />
          }
        />
      )}
    </SafeAreaView>
  );
};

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
  title: { flex: 1, fontSize: 20, fontWeight: '800', color: C.title },
  live: { color: C.success, fontSize: 11, fontWeight: '700' },
  liveSpacer: { width: 40 },
  syncHint: {
    color: C.muted,
    fontSize: 11,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    lineHeight: 16,
  },
  loader: { marginTop: 40 },
  centerBox: { alignItems: 'center', marginTop: 32, paddingHorizontal: 24 },
  list: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { color: C.title, fontWeight: '700', fontSize: 16 },
  statusPill: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  total: { color: C.accentDark, fontWeight: '800', fontSize: 18, marginTop: 8 },
  paymentLine: { color: C.muted, fontSize: 12, marginTop: 4 },
  meta: { color: C.muted, fontSize: 12, marginTop: 2 },
  preview: { color: C.text, fontSize: 13, marginTop: 8 },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  trackLink: { color: C.accent, fontWeight: '700', fontSize: 14 },
  chevron: { color: C.accent, fontSize: 20, fontWeight: '700' },
  empty: { color: C.muted, textAlign: 'center', marginTop: 48, lineHeight: 22 },
  error: { color: C.danger, textAlign: 'center', marginBottom: 12 },
  retryBtn: {
    backgroundColor: C.accent,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: { color: '#fff', fontWeight: '600' },
});

export default MyOrdersScreen;
