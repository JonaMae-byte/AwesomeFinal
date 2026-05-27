import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import type { UserStackParamList } from '../../navigations/userStackTypes';
import { fetchOrderingCatalog, OrderingProduct } from '../../app/api/ordering';
import { useOrderingCart } from '../../context/OrderingCartContext';
import { CART_THEME as T } from '../../theme/cartTheme';

type CartScreenProps = StackScreenProps<UserStackParamList, typeof ROUTES.CART>;

const CartScreen: React.FC<CartScreenProps> = ({ navigation }) => {
  const token = useSelector((state: RootState) => state.auth.data?.token) as string | undefined;
  const { cart, cartCount, changeQty, clearCart } = useOrderingCart();

  const [products, setProducts] = useState<OrderingProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCatalog = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const catalog = await fetchOrderingCatalog(token);
      setProducts(catalog.products);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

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

  const totalAmount = billingAmount;

  if (loading && cartLines.length === 0) {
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
        <Text style={styles.headerTitle}>My Cart</Text>
        <TouchableOpacity hitSlop={12} onPress={() => clearCart()}>
          <Text style={styles.menuBtn}>Clear</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {cartLines.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Your cart is empty</Text>
            <Text style={styles.emptySub}>Add products from the shop to continue.</Text>
            <TouchableOpacity
              style={styles.shopBtn}
              onPress={() => navigation.navigate(ROUTES.ORDERING as never)}
            >
              <Text style={styles.shopBtnText}>Browse products</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {cartLines.map(({ product, qty }) => (
              <View key={product.id} style={styles.itemCard}>
                {product.imageUrl ? (
                  <Image source={{ uri: product.imageUrl }} style={styles.itemImage} />
                ) : (
                  <View style={[styles.itemImage, styles.itemImagePh]}>
                    <Text style={styles.itemImagePhText}>🖨️</Text>
                  </View>
                )}
                <View style={styles.itemBody}>
                  <Text style={styles.itemName} numberOfLines={2}>
                    {product.name}
                  </Text>
                  <Text style={styles.itemShop}>JMB Prints</Text>
                  <Text style={styles.itemPrice}>₱{(product.price * qty).toFixed(2)}</Text>
                  <Text style={styles.itemUnit}>
                    ₱{product.price.toFixed(2)} each
                  </Text>
                </View>
                <View style={styles.qtyCol}>
                  <TouchableOpacity
                    style={styles.qtyBtn}
                    onPress={() => changeQty(product, 1)}
                  >
                    <Text style={styles.qtyBtnText}>+</Text>
                  </TouchableOpacity>
                  <Text style={styles.qtyValue}>{qty}</Text>
                  <TouchableOpacity
                    style={styles.qtyBtn}
                    onPress={() => changeQty(product, -1)}
                  >
                    <Text style={styles.qtyBtnText}>−</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            <View style={styles.billingCard}>
              <Text style={styles.billingTitle}>Order summary</Text>
              <View style={styles.billRow}>
                <Text style={styles.billLabel}>Subtotal</Text>
                <Text style={styles.billValue}>₱{billingAmount.toFixed(2)}</Text>
              </View>
              <View style={styles.billDivider} />
              <View style={styles.billRow}>
                <Text style={styles.billTotalLabel}>Total amount</Text>
                <Text style={styles.billTotalValue}>₱{totalAmount.toFixed(2)}</Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {cartLines.length > 0 && (
        <View style={styles.placeOrderWrap}>
          <TouchableOpacity
            style={styles.placeOrderBtn}
            onPress={() => navigation.navigate(ROUTES.CHECKOUT_REVIEW, {})}
            disabled={cartCount === 0}
            activeOpacity={0.85}
          >
            <Text style={styles.placeOrderBtnText}>Pay now</Text>
          </TouchableOpacity>
        </View>
      )}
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
  menuBtn: { color: T.muted, fontSize: 13, fontWeight: '600', width: 48, textAlign: 'right' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 24 },
  emptyBox: { alignItems: 'center', marginTop: 48, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: T.title },
  emptySub: { color: T.muted, marginTop: 8, textAlign: 'center' },
  shopBtn: {
    marginTop: 20,
    backgroundColor: T.accent,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  shopBtnText: { color: '#fff', fontWeight: '700' },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: T.card,
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: T.border,
    alignItems: 'center',
  },
  itemImage: { width: 72, height: 72, borderRadius: 12 },
  itemImagePh: { backgroundColor: '#e5e7eb', alignItems: 'center', justifyContent: 'center' },
  itemImagePhText: { fontSize: 28 },
  itemBody: { flex: 1, marginLeft: 12 },
  itemName: { fontSize: 15, fontWeight: '700', color: T.title },
  itemShop: { fontSize: 12, color: T.muted, marginTop: 2 },
  itemPrice: { fontSize: 16, fontWeight: '800', color: T.accentDark, marginTop: 6 },
  itemUnit: { fontSize: 11, color: T.muted },
  qtyCol: { alignItems: 'center', gap: 6 },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: T.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  qtyValue: { fontSize: 15, fontWeight: '800', color: T.title },
  billingCard: {
    backgroundColor: T.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: T.border,
    marginTop: 8,
  },
  billingTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: T.title,
    marginBottom: 14,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  billLabel: { color: T.muted, fontSize: 14 },
  billValue: { color: T.text, fontSize: 14, fontWeight: '600' },
  billDivider: { height: 1, backgroundColor: T.border, marginVertical: 8 },
  billTotalLabel: { fontSize: 16, fontWeight: '800', color: T.title },
  billTotalValue: { fontSize: 20, fontWeight: '800', color: T.title },
  placeOrderWrap: { paddingHorizontal: 16, paddingVertical: 12, paddingBottom: 16 },
  placeOrderBtn: {
    backgroundColor: T.accent,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  placeOrderBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});

export default CartScreen;
