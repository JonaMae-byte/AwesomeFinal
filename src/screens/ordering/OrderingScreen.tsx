import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useDispatch, useSelector } from 'react-redux';
import { ROUTES } from '../../utils';
import { RootState, AppDispatch } from '../../store';
import type { UserStackParamList } from '../../navigations/userStackTypes';
import { logoutUser } from '../../app/reducers/auth';
import { fetchOrderingCatalog, OrderingProduct } from '../../app/api/ordering';
import { useOrderSync } from '../../hooks/useOrderSync';
import { useOrderingCart } from '../../context/OrderingCartContext';
import { SHOP_THEME as C } from '../../theme/shopTheme';

const { width: SW } = Dimensions.get('window');
const GRID_GAP = 12;
const GRID_PAD = 16;
const CARD_W = (SW - GRID_PAD * 2 - GRID_GAP) / 2;

type BottomTab = 'shop' | 'orders' | 'cart' | 'profile';

type OrderingScreenProps = StackScreenProps<UserStackParamList, typeof ROUTES.ORDERING>;

const OrderingScreen: React.FC<OrderingScreenProps> = ({ navigation }) => {
  const dispatch: AppDispatch = useDispatch();
  const { data } = useSelector((state: RootState) => state.auth);
  const token = data?.token as string | undefined;
  const username = data?.user?.username ?? 'Guest';

  const [products, setProducts] = useState<OrderingProduct[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const { cart, cartCount, addToCart, changeQty } = useOrderingCart();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<BottomTab>('shop');
  const [detailProduct, setDetailProduct] = useState<OrderingProduct | null>(null);

  const loadCatalog = useCallback(
    async (showSpinner = true) => {
      if (!token) return;
      if (showSpinner) setLoading(true);
      setError(null);
      try {
        const catalog = await fetchOrderingCatalog(token);
        setProducts(catalog.products);
        setCategories(catalog.categories);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load products');
      } finally {
        if (showSpinner) setLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    void loadCatalog(true);
  }, [loadCatalog]);

  useOrderSync({
    token,
    enabled: !!token,
    mode: 'catalog',
    onCatalogChange: () => {
      void loadCatalog(false);
    },
  });

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadCatalog(false);
    setRefreshing(false);
  }, [loadCatalog]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchSearch =
        !term ||
        p.name.toLowerCase().includes(term) ||
        (p.description && p.description.toLowerCase().includes(term));
      const matchCat =
        category === 'all' || p.categoryName.toLowerCase() === category.toLowerCase();
      return matchSearch && matchCat;
    });
  }, [products, search, category]);

  const cartLines = useMemo(() => {
    return products
      .filter((p) => (cart[p.id] ?? 0) > 0)
      .map((p) => ({ product: p, qty: cart[p.id]! }));
  }, [cart, products]);

  const cartTotal = useMemo(
    () => cartLines.reduce((sum, line) => sum + line.qty * line.product.price, 0),
    [cartLines],
  );

  const showCartToast = (message: string | null) => {
    if (message) setToast(message);
  };

  const handleAddToCart = (product: OrderingProduct, qty = 1) => {
    showCartToast(addToCart(product, qty));
  };

  const handleChangeQty = (product: OrderingProduct, delta: number) => {
    showCartToast(changeQty(product, delta));
  };

  const openCart = () => {
    if (cartCount > 0) {
      navigation.navigate(ROUTES.CART as never);
    } else {
      setToast('Your cart is empty');
    }
  };

  const handleBottomTab = (tab: BottomTab) => {
    setActiveTab(tab);
    if (tab === 'orders') {
      navigation.navigate(ROUTES.MY_ORDERS as never);
      return;
    }
    if (tab === 'profile') {
      navigation.navigate(ROUTES.PROFILE as never);
      return;
    }
    if (tab === 'cart') {
      openCart();
      return;
    }
    setActiveTab('shop');
  };

  const renderGridItem = ({ item }: { item: OrderingProduct }) => {
    const qty = cart[item.id] ?? 0;
    return (
      <TouchableOpacity
        style={styles.gridCard}
        activeOpacity={0.9}
        onPress={() => setDetailProduct(item)}
      >
        <View style={styles.gridImageWrap}>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.gridImage} resizeMode="cover" />
          ) : (
            <View style={styles.gridImagePlaceholder}>
              <Text style={styles.gridPlaceholderIcon}>🖨️</Text>
            </View>
          )}
          {!item.inStock && (
            <View style={styles.gridOosOverlay}>
              <Text style={styles.gridOosText}>Out of stock</Text>
            </View>
          )}
          {qty > 0 && (
            <View style={styles.gridQtyBadge}>
              <Text style={styles.gridQtyBadgeText}>{qty}</Text>
            </View>
          )}
        </View>
        <Text style={styles.gridName} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={styles.gridCat} numberOfLines={1}>
          {item.categoryName}
        </Text>
        <View style={styles.gridFooter}>
          <Text style={styles.gridPrice}>₱{item.price.toFixed(2)}</Text>
          <TouchableOpacity
            style={[styles.gridAddBtn, !item.inStock && styles.gridAddBtnDisabled]}
            disabled={!item.inStock}
            onPress={(e) => {
              e?.stopPropagation?.();
              handleAddToCart(item, 1);
            }}
          >
            <Text style={styles.gridAddBtnText}>+</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.gridStock}>
          {item.inStock ? `${item.stockQty} in stock` : 'Unavailable'}
        </Text>
      </TouchableOpacity>
    );
  };

  const listHeader = (
    <>
      <View style={styles.promoBanner}>
        <View style={styles.promoTextBlock}>
          <Text style={styles.promoTitle}>Custom prints, made for you</Text>
          <Text style={styles.promoSub}>Browse products · Live stock from JMB Prints</Text>
        </View>
        <Text style={styles.promoEmoji}>📦</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catScroll}
      >
        <TouchableOpacity
          style={[styles.catChip, category === 'all' && styles.catChipActive]}
          onPress={() => setCategory('all')}
        >
          <Text style={[styles.catChipText, category === 'all' && styles.catChipTextActive]}>
            All
          </Text>
        </TouchableOpacity>
        {categories.map((c) => (
          <TouchableOpacity
            key={c.id}
            style={[styles.catChip, category === c.name && styles.catChipActive]}
            onPress={() => setCategory(c.name)}
          >
            <Text style={[styles.catChipText, category === c.name && styles.catChipTextActive]}>
              {c.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.sectionLabel}>
        {filtered.length} product{filtered.length === 1 ? '' : 's'}
      </Text>
    </>
  );

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top bar — reference-style layout, JMB branding */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.avatar}
          onPress={() => navigation.navigate(ROUTES.PROFILE as never)}
        >
          <Text style={styles.avatarText}>{username.charAt(0).toUpperCase()}</Text>
        </TouchableOpacity>
        <View style={styles.topCenter}>
          <Text style={styles.topTitle}>Shop Products</Text>
          <Text style={styles.topSub}>JMB Prints ordering</Text>
        </View>
        <TouchableOpacity onPress={() => dispatch(logoutUser())}>
          <Text style={styles.logoutLink}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search products..."
          placeholderTextColor={C.muted}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={styles.searchClear}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator color={C.accent} style={styles.loader} />
      ) : error ? (
        <View style={styles.centerBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => loadCatalog(true)}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderGridItem}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={<Text style={styles.empty}>No products match your search.</Text>}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} />
          }
        />
      )}

      {/* Quick checkout bar when cart has items */}
      {cartCount > 0 && (
        <TouchableOpacity style={styles.floatingCart} onPress={openCart}>
          <View style={styles.floatingCartLeft}>
            <Text style={styles.floatingCartLabel}>View cart</Text>
            <Text style={styles.floatingCartMeta}>
              {cartCount} item{cartCount > 1 ? 's' : ''} · ₱{cartTotal.toFixed(2)}
            </Text>
          </View>
          <View style={styles.floatingCheckout}>
            <Text style={styles.floatingCheckoutText}>View cart →</Text>
          </View>
        </TouchableOpacity>
      )}

      {/* Bottom navigation — reference flow, web colors */}
      <View style={styles.bottomNav}>
        {(
          [
            { id: 'shop' as BottomTab, icon: '🏠', label: 'Shop' },
            { id: 'orders' as BottomTab, icon: '📋', label: 'Orders' },
            { id: 'cart' as BottomTab, icon: '🛒', label: 'Cart' },
            { id: 'profile' as BottomTab, icon: '👤', label: 'Profile' },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          const badge = tab.id === 'cart' && cartCount > 0;
          return (
            <TouchableOpacity
              key={tab.id}
              style={styles.bottomTab}
              onPress={() => handleBottomTab(tab.id)}
            >
              <View>
                <Text style={[styles.bottomIcon, active && styles.bottomIconActive]}>{tab.icon}</Text>
                {badge && (
                  <View style={styles.cartBadge}>
                    <Text style={styles.cartBadgeText}>{cartCount > 9 ? '9+' : cartCount}</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.bottomLabel, active && styles.bottomLabelActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Product detail modal */}
      <Modal visible={!!detailProduct} transparent animationType="slide" onRequestClose={() => setDetailProduct(null)}>
        {detailProduct && (
          <View style={styles.modalOverlay}>
            <Pressable style={styles.modalBackdrop} onPress={() => setDetailProduct(null)} />
            <View style={styles.detailSheet}>
              <TouchableOpacity style={styles.detailClose} onPress={() => setDetailProduct(null)}>
                <Text style={styles.detailCloseText}>← Back</Text>
              </TouchableOpacity>
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.detailImageWrap}>
                  {detailProduct.imageUrl ? (
                    <Image
                      source={{ uri: detailProduct.imageUrl }}
                      style={styles.detailImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.detailImagePlaceholder}>
                      <Text style={{ fontSize: 48 }}>🖨️</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.detailName}>{detailProduct.name}</Text>
                <Text style={styles.detailCat}>{detailProduct.categoryName}</Text>
                <Text style={styles.detailPrice}>₱{detailProduct.price.toFixed(2)}</Text>
                <Text style={styles.detailStock}>
                  {detailProduct.inStock
                    ? `${detailProduct.stockQty} available`
                    : 'Out of stock'}
                </Text>
                <Text style={styles.detailDesc}>
                  {detailProduct.description || 'High-quality custom printed product from JMB Prints.'}
                </Text>
                {detailProduct.inStock && (
                  <View style={styles.detailActions}>
                    <View style={styles.qtyWrap}>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() => handleChangeQty(detailProduct, -1)}
                      >
                        <Text style={styles.qtyBtnText}>−</Text>
                      </TouchableOpacity>
                      <Text style={styles.qtyNum}>{cart[detailProduct.id] ?? 0}</Text>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() =>
                          (cart[detailProduct.id] ?? 0) > 0
                            ? handleChangeQty(detailProduct, 1)
                            : handleAddToCart(detailProduct, 1)
                        }
                      >
                        <Text style={styles.qtyBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity
                      style={styles.detailOrderBtn}
                      onPress={() => {
                        handleAddToCart(detailProduct, 1);
                        setDetailProduct(null);
                        openCart();
                      }}
                    >
                      <Text style={styles.detailOrderBtnText}>Add to cart</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        )}
      </Modal>

      {toast && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.page },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: GRID_PAD,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  topCenter: { flex: 1, marginHorizontal: 12 },
  topTitle: { color: C.title, fontSize: 18, fontWeight: '800' },
  topSub: { color: C.muted, fontSize: 12, marginTop: 2 },
  logoutLink: { color: C.danger, fontSize: 12, fontWeight: '600' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: GRID_PAD,
    marginVertical: 12,
    backgroundColor: C.input,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
  },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, color: C.text, fontSize: 14, paddingVertical: 12 },
  searchClear: { color: C.muted, padding: 4, fontSize: 14 },
  promoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: GRID_PAD,
    marginBottom: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  promoTextBlock: { flex: 1 },
  promoTitle: { color: C.title, fontWeight: '700', fontSize: 15 },
  promoSub: { color: C.muted, fontSize: 12, marginTop: 4 },
  promoEmoji: { fontSize: 32 },
  catScroll: { paddingHorizontal: GRID_PAD, gap: 8, paddingBottom: 12 },
  catChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.input,
    marginRight: 8,
  },
  catChipActive: { backgroundColor: C.accentSoft, borderColor: C.accent },
  catChipText: { color: C.muted, fontSize: 13, fontWeight: '600' },
  catChipTextActive: { color: C.title },
  sectionLabel: {
    color: C.muted,
    fontSize: 12,
    fontWeight: '600',
    marginHorizontal: GRID_PAD,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  listContent: { paddingBottom: 160 },
  gridRow: { paddingHorizontal: GRID_PAD, gap: GRID_GAP, marginBottom: GRID_GAP },
  gridCard: {
    width: CARD_W,
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 10,
    overflow: 'hidden',
  },
  gridImageWrap: {
    width: '100%',
    height: CARD_W * 0.85,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    marginBottom: 8,
  },
  gridImage: { width: '100%', height: '100%' },
  gridImagePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  gridPlaceholderIcon: { fontSize: 28 },
  gridOosOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridOosText: { color: C.danger, fontWeight: '700', fontSize: 11 },
  gridQtyBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: C.accent,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridQtyBadgeText: { color: '#fff', fontWeight: '800', fontSize: 11 },
  gridName: { color: C.title, fontWeight: '700', fontSize: 13, minHeight: 34 },
  gridCat: { color: C.muted, fontSize: 11, marginBottom: 6 },
  gridFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  gridPrice: { color: C.accentDark, fontWeight: '800', fontSize: 15 },
  gridAddBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridAddBtnDisabled: { opacity: 0.4 },
  gridAddBtnText: { color: '#fff', fontSize: 20, fontWeight: '700', marginTop: -2 },
  gridStock: { color: C.muted, fontSize: 10, marginTop: 4 },
  floatingCart: {
    position: 'absolute',
    left: GRID_PAD,
    right: GRID_PAD,
    bottom: 72,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
  },
  floatingCartLeft: { flex: 1 },
  floatingCartLabel: { color: C.title, fontWeight: '700', fontSize: 14 },
  floatingCartMeta: { color: C.muted, fontSize: 12, marginTop: 2 },
  floatingCheckout: {
    backgroundColor: C.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  floatingCheckoutText: { color: '#fff', fontWeight: '700' },
  bottomNav: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: C.border,
    backgroundColor: C.cardAlt,
    paddingBottom: 6,
    paddingTop: 8,
  },
  bottomTab: { flex: 1, alignItems: 'center' },
  bottomIcon: { fontSize: 20, opacity: 0.55 },
  bottomIconActive: { opacity: 1 },
  bottomLabel: { fontSize: 10, color: C.muted, marginTop: 2 },
  bottomLabelActive: { color: C.accent, fontWeight: '700' },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -10,
    backgroundColor: C.danger,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(2, 6, 23, 0.75)' },
  detailSheet: {
    backgroundColor: C.page,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
    paddingBottom: 24,
  },
  detailClose: { padding: 16 },
  detailCloseText: { color: C.accent, fontWeight: '700', fontSize: 15 },
  detailImageWrap: {
    marginHorizontal: 16,
    height: 220,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
  },
  detailImage: { width: '100%', height: '100%' },
  detailImagePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  detailName: {
    color: C.title,
    fontSize: 22,
    fontWeight: '800',
    marginHorizontal: 16,
    marginTop: 16,
  },
  detailCat: { color: C.muted, marginHorizontal: 16, marginTop: 4 },
  detailPrice: {
    color: C.accentDark,
    fontSize: 24,
    fontWeight: '800',
    marginHorizontal: 16,
    marginTop: 8,
  },
  detailStock: { color: C.muted, marginHorizontal: 16, marginTop: 4, fontSize: 13 },
  detailDesc: {
    color: C.text,
    marginHorizontal: 16,
    marginTop: 12,
    lineHeight: 20,
    fontSize: 14,
  },
  detailActions: {
    flexDirection: 'row',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 8,
  },
  qtyWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    overflow: 'hidden',
  },
  qtyBtn: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { color: C.text, fontSize: 20 },
  qtyNum: {
    minWidth: 36,
    textAlign: 'center',
    color: C.title,
    fontWeight: '700',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: C.border,
    lineHeight: 44,
  },
  detailOrderBtn: {
    flex: 1,
    backgroundColor: C.accent,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
  },
  detailOrderBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  toast: {
    position: 'absolute',
    top: 100,
    alignSelf: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.96)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    zIndex: 100,
  },
  toastText: { color: '#fff', fontSize: 13 },
  loader: { marginTop: 48 },
  centerBox: { alignItems: 'center', marginTop: 40, paddingHorizontal: 24 },
  errorText: { color: C.danger, textAlign: 'center', marginBottom: 12 },
  retryBtn: {
    backgroundColor: C.accent,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: { color: '#fff', fontWeight: '600' },
  empty: { color: C.muted, textAlign: 'center', marginTop: 24, paddingHorizontal: 24 },
});

export default OrderingScreen;
