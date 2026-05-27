import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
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
import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { logoutUser } from '../../app/reducers/auth';
import { RootState, AppDispatch } from '../../store';
import { ROUTES } from '../../utils';
import { useAdminDashboard } from '../../hooks/useAdminDashboard';
import {
  AdminDashboardStats,
  DashboardNotification,
  DashboardScheduleOrder,
  OrderAdminAction,
  updateOrderStatus,
} from '../../app/api/admin';
import AdminDrawer from '../../components/admin/AdminDrawer';
import {
  ADMIN_BOTTOM_TABS,
  ADMIN_MENU_ITEMS,
  AdminBottomTab,
  AdminMenuId,
} from '../../components/admin/adminMenuConfig';
import { ADMIN_THEME } from '../../theme/adminTheme';

const C = ADMIN_THEME;
const { width: SW } = Dimensions.get('window');

type SectionKey = 'home' | 'schedule' | 'products' | 'stock' | 'notifications';

function statusColor(status: string): string {
  if (status === 'Processing') return C.warning;
  if (status === 'Completed') return C.success;
  if (status === 'Cancelled') return C.danger;
  return C.muted;
}

function notifSeverityStyle(severity: string) {
  if (severity === 'danger') return { borderLeftColor: '#ef4444' };
  if (severity === 'warning') return { borderLeftColor: '#f59e0b' };
  return { borderLeftColor: C.accent };
}

interface StatCardProps {
  icon: string;
  label: string;
  value: string;
  trend?: string;
  trendPositive?: boolean;
  trendWarning?: boolean;
}

const StatCard: React.FC<StatCardProps> = ({
  icon,
  label,
  value,
  trend,
  trendPositive,
  trendWarning,
}) => (
  <View style={styles.statCard}>
    <View style={styles.statIconWrap}>
      <Text style={styles.statIcon}>{icon}</Text>
    </View>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    {trend ? (
      <View
        style={[
          styles.trendPill,
          trendWarning && styles.trendWarning,
          trendPositive && styles.trendPositive,
          !trendPositive && !trendWarning && styles.trendNeutral,
        ]}
      >
        <Text style={styles.trendText}>{trend}</Text>
      </View>
    ) : null}
  </View>
);

const MiniAreaChart: React.FC<{ values: number[] }> = ({ values }) => {
  const max = Math.max(...values, 1);
  const barW = Math.max(8, (SW - 80) / Math.max(values.length, 1) - 6);

  return (
    <View style={styles.chartRow}>
      {values.map((v, i) => {
        const h = Math.max(8, (v / max) * 72);
        return (
          <View key={`bar-${i}`} style={[styles.chartBarWrap, { width: barW }]}>
            <View style={[styles.chartBar, { height: h }]} />
            <Text style={styles.chartLabel}>{i + 1}</Text>
          </View>
        );
      })}
    </View>
  );
};

const AdminDashboardScreen: React.FC = () => {
  const navigation = useNavigation();
  const dispatch: AppDispatch = useDispatch();
  const { data } = useSelector((state: RootState) => state.auth);
  const token = data?.token as string | undefined;
  const username = data?.user?.username ?? 'Admin';

  const { stats, loading, error, live, reload } = useAdminDashboard(token, !!token);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState<AdminMenuId>('dashboard');
  const [activeTab, setActiveTab] = useState<AdminBottomTab>('home');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'info' | 'warning' | 'danger'>('all');

  const scrollRef = useRef<ScrollView>(null);
  const sectionY = useRef<Record<SectionKey, number>>({
    home: 0,
    schedule: 0,
    products: 0,
    stock: 0,
    notifications: 0,
  });

  const scrollToSection = useCallback((section: SectionKey) => {
    const y = Math.max(0, (sectionY.current[section] ?? 0) - 12);
    scrollRef.current?.scrollTo({ y, animated: true });
  }, []);

  const handleMenuSelect = useCallback(
    (menuId: AdminMenuId) => {
      setDrawerOpen(false);
      setActiveMenuId(menuId);
      const item = ADMIN_MENU_ITEMS.find((m) => m.id === menuId);
      if (!item) return;

      if (menuId === 'activity_log') {
        navigation.navigate(ROUTES.ACTIVITY_LOG as never);
        return;
      }

      if (item.webOnly) {
        Alert.alert(
          item.label,
          `${item.label} is fully managed in the Symfony web admin. Dashboard data here stays in sync automatically.`,
        );
        return;
      }

      if (item.section) {
        scrollToSection(item.section);
        if (item.section === 'schedule') setActiveTab('orders');
        else if (item.section === 'products') setActiveTab('products');
        else if (item.section === 'stock') setActiveTab('stock');
        else setActiveTab('home');
      }
    },
    [scrollToSection],
  );

  const handleBottomTab = useCallback(
    (tab: AdminBottomTab) => {
      setActiveTab(tab);
      if (tab === 'profile') {
        navigation.navigate(ROUTES.PROFILE as never);
        return;
      }
      const map: Record<AdminBottomTab, SectionKey | null> = {
        home: 'home',
        orders: 'schedule',
        products: 'products',
        stock: 'stock',
        profile: null,
      };
      const section = map[tab];
      if (section) scrollToSection(section);
    },
    [navigation, scrollToSection],
  );

  const handleOrderAction = async (orderId: number, action: OrderAdminAction) => {
    if (!token) return;
    setActionLoadingId(orderId);
    try {
      const result = await updateOrderStatus(token, orderId, action);
      Alert.alert('Success', result.message);
      reload();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Update failed');
    } finally {
      setActionLoadingId(null);
    }
  };

  const chartValues = useMemo(() => {
    if (!stats?.topProducts?.length) {
      return [0, 0, 0, 0, 0, 0];
    }
    return stats.topProducts.slice(0, 8).map((p) => p.revenue);
  }, [stats]);

  const filteredNotifications = useMemo(() => {
    if (!stats) return [];
    let list = stats.notifications;
    if (notifFilter !== 'all') {
      list = list.filter((n) => n.severity === notifFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (n) =>
          n.title.toLowerCase().includes(q) || n.message.toLowerCase().includes(q),
      );
    }
    return list.slice(0, 12);
  }, [stats, notifFilter, searchQuery]);

  const matchesSearch = useCallback(
    (text: string) => {
      if (!searchQuery.trim()) return true;
      return text.toLowerCase().includes(searchQuery.toLowerCase());
    },
    [searchQuery],
  );

  const renderScheduleRow = (order: DashboardScheduleOrder) => {
    if (!matchesSearch(`${order.id} ${order.customerName} ${order.status}`)) {
      return null;
    }
    const busy = actionLoadingId === order.id;
    const canProcess = order.status === 'Pending';
    const canComplete = order.status !== 'Completed';
    const canCancel = !['Processing', 'Completed'].includes(order.status);

    return (
      <View key={order.id} style={styles.scheduleCard}>
        <View style={styles.scheduleHeader}>
          <Text style={styles.scheduleId}>#{order.id}</Text>
          <Text style={[styles.scheduleStatus, { color: statusColor(order.status) }]}>
            {order.status}
          </Text>
        </View>
        <Text style={styles.scheduleMeta}>{order.customerName ?? 'Customer'}</Text>
        <Text style={styles.scheduleMeta}>{order.createdAt}</Text>
        {order.items.map((item, idx) => (
          <Text key={`${order.id}-${idx}`} style={styles.scheduleItem}>
            {item.productName} × {item.qty} — ₱{Number(item.subtotal).toFixed(2)}
          </Text>
        ))}
        <View style={styles.actionRow}>
          {canProcess && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionProcess]}
              disabled={busy}
              onPress={() => handleOrderAction(order.id, 'process')}
            >
              <Text style={styles.actionBtnText}>Process</Text>
            </TouchableOpacity>
          )}
          {canComplete && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionDone]}
              disabled={busy}
              onPress={() => handleOrderAction(order.id, 'complete')}
            >
              <Text style={styles.actionBtnText}>Done</Text>
            </TouchableOpacity>
          )}
          {canCancel && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionCancel]}
              disabled={busy}
              onPress={() => handleOrderAction(order.id, 'cancel')}
            >
              <Text style={styles.actionBtnText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  const renderAnalyticsSummary = (s: AdminDashboardStats) => (
    <View style={styles.analyticsGrid}>
      <View style={styles.analyticsMini}>
        <Text style={styles.analyticsMiniIcon}>🛒</Text>
        <Text style={styles.analyticsMiniLabel}>Total Sales</Text>
        <Text style={styles.analyticsMiniValue}>{s.totalOrders}</Text>
      </View>
      <View style={styles.analyticsMini}>
        <Text style={styles.analyticsMiniIcon}>📈</Text>
        <Text style={styles.analyticsMiniLabel}>Profit</Text>
        <Text style={styles.analyticsMiniValue}>₱{(s.revenue * 0.35).toFixed(0)}</Text>
      </View>
      <View style={styles.analyticsMini}>
        <Text style={styles.analyticsMiniIcon}>💰</Text>
        <Text style={styles.analyticsMiniLabel}>Revenue</Text>
        <Text style={styles.analyticsMiniValue}>₱{s.revenue.toFixed(0)}</Text>
      </View>
      <View style={styles.analyticsMini}>
        <Text style={styles.analyticsMiniIcon}>⏳</Text>
        <Text style={styles.analyticsMiniLabel}>Pending</Text>
        <Text style={styles.analyticsMiniValue}>{s.pendingOrders}</Text>
      </View>
    </View>
  );

  const notifCount = stats?.notifications?.length ?? 0;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => setDrawerOpen(true)}>
          <Text style={styles.iconBtnText}>☰</Text>
        </TouchableOpacity>

        <View style={styles.brandCenter}>
          <View style={styles.brandLogo}>
            <Text style={styles.brandLogoText}>J</Text>
          </View>
        </View>

        <View style={styles.topActions}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => setSearchOpen((v) => !v)}>
            <Text style={styles.iconBtnText}>🔍</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => setNotifOpen(true)}>
            <Text style={styles.iconBtnText}>🔔</Text>
            {notifCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{notifCount > 9 ? '9+' : notifCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.avatarBtn}
            onPress={() => navigation.navigate(ROUTES.PROFILE as never)}
          >
            <Text style={styles.avatarText}>{username.charAt(0).toUpperCase()}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {searchOpen ? (
        <View style={styles.searchBar}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search dashboard…"
            placeholderTextColor={C.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      ) : null}

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={loading && !!stats}
            onRefresh={reload}
            tintColor={C.accent}
          />
        }
      >
        <View
          onLayout={(e) => {
            sectionY.current.home = e.nativeEvent.layout.y;
          }}
        >
          <View style={styles.pageHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.pageTitle}>My Dashboard</Text>
              <Text style={styles.pageSubtitle}>JMB Prints admin — welcome, {username}</Text>
            </View>
            <View style={styles.headerRight}>
              {live ? <Text style={styles.liveBadge}>● LIVE</Text> : null}
              <View style={styles.adminPill}>
                <Text style={styles.adminPillText}>Admin</Text>
              </View>
            </View>
          </View>
        </View>

        {loading && !stats ? (
          <ActivityIndicator color={C.accent} style={{ marginTop: 48 }} />
        ) : error && !stats ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : stats ? (
          <>
            <View style={styles.statsGrid}>
              <StatCard
                icon="🛒"
                label="Total Orders"
                value={String(stats.totalOrders)}
                trend={live ? '▲ Live sync' : undefined}
                trendPositive
              />
              <StatCard
                icon="⏳"
                label="Pending Orders"
                value={String(stats.pendingOrders)}
                trend={
                  stats.pendingOrders > 0
                    ? `▲ ${stats.pendingOrders} active`
                    : '▼ All clear'
                }
                trendWarning={stats.pendingOrders > 0}
                trendPositive={stats.pendingOrders === 0}
              />
              <StatCard
                icon="📦"
                label="Low Stock"
                value={String(stats.lowStockCount)}
                trend={`Threshold ${stats.lowStockThreshold}`}
                trendWarning={stats.lowStockCount > 0}
              />
              <StatCard
                icon="💵"
                label="Revenue"
                value={`₱${stats.revenue.toFixed(2)}`}
                trend="▲ Synced"
                trendPositive
              />
            </View>

            <View style={styles.sectionCard}>
              <View style={styles.sectionCardHeader}>
                <Text style={styles.sectionTitle}>Sales Analytics</Text>
                <Text style={styles.sectionHint}>Top products revenue</Text>
              </View>
              <MiniAreaChart values={chartValues} />
              {renderAnalyticsSummary(stats)}
            </View>

            <View
              onLayout={(e) => {
                sectionY.current.schedule = e.nativeEvent.layout.y;
              }}
            >
              <Text style={styles.sectionTitle}>Printing Schedule</Text>
              {stats.printingSchedule.length === 0 ? (
                <Text style={styles.empty}>No active orders</Text>
              ) : (
                stats.printingSchedule.map(renderScheduleRow)
              )}
            </View>

            <View
              onLayout={(e) => {
                sectionY.current.products = e.nativeEvent.layout.y;
              }}
            >
              <Text style={styles.sectionTitle}>Top Products</Text>
              {stats.topProducts.length === 0 ? (
                <Text style={styles.empty}>No product sales yet</Text>
              ) : (
                stats.topProducts
                  .filter((p) => matchesSearch(p.name))
                  .map((p) => (
                    <View key={p.name} style={styles.rowCard}>
                      <Text style={styles.rowTitle}>{p.name}</Text>
                      <Text style={styles.rowMeta}>
                        {p.ordersCount} orders · ₱{p.revenue.toFixed(2)}
                      </Text>
                    </View>
                  ))
              )}
            </View>

            <View
              onLayout={(e) => {
                sectionY.current.stock = e.nativeEvent.layout.y;
              }}
            >
              <Text style={styles.sectionTitle}>Low Stock</Text>
              {stats.lowStocks.length === 0 ? (
                <Text style={styles.empty}>No low stock items</Text>
              ) : (
                stats.lowStocks
                  .filter((s) => matchesSearch(s.productName))
                  .map((s, i) => (
                    <View key={`${s.productName}-${i}`} style={styles.rowCard}>
                      <Text style={styles.rowTitle}>{s.productName}</Text>
                      <Text style={[styles.rowMeta, { color: C.warning }]}>Qty: {s.quantity}</Text>
                    </View>
                  ))
              )}
            </View>

            <View
              onLayout={(e) => {
                sectionY.current.notifications = e.nativeEvent.layout.y;
              }}
            >
              <Text style={styles.sectionTitle}>Notifications</Text>
              {filteredNotifications.slice(0, 6).map((n, i) => (
                <View
                  key={`${n.title}-${i}`}
                  style={[styles.notifCard, notifSeverityStyle(n.severity)]}
                >
                  <Text style={styles.notifTitle}>{n.title}</Text>
                  <Text style={styles.notifMsg}>{n.message}</Text>
                  <Text style={styles.notifTime}>{n.timestamp}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        <TouchableOpacity style={styles.logoutBtn} onPress={() => dispatch(logoutUser())}>
          <Text style={styles.logoutBtnText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.bottomBar}>
        {ADMIN_BOTTOM_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={styles.bottomTab}
              onPress={() => handleBottomTab(tab.id)}
            >
              <Text style={[styles.bottomIcon, active && styles.bottomIconActive]}>{tab.icon}</Text>
              <Text style={[styles.bottomLabel, active && styles.bottomLabelActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <AdminDrawer
        visible={drawerOpen}
        activeMenuId={activeMenuId}
        onClose={() => setDrawerOpen(false)}
        onSelect={handleMenuSelect}
      />

      <Modal visible={notifOpen} transparent animationType="fade" onRequestClose={() => setNotifOpen(false)}>
        <Pressable style={styles.notifOverlay} onPress={() => setNotifOpen(false)}>
          <Pressable style={styles.notifPanel} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.notifPanelTitle}>Notifications</Text>
            <View style={styles.notifFilters}>
              {(['all', 'info', 'warning', 'danger'] as const).map((f) => (
                <TouchableOpacity
                  key={f}
                  style={[styles.filterChip, notifFilter === f && styles.filterChipActive]}
                  onPress={() => setNotifFilter(f)}
                >
                  <Text style={[styles.filterChipText, notifFilter === f && styles.filterChipTextActive]}>
                    {f}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <ScrollView style={{ maxHeight: 360 }}>
              {filteredNotifications.length === 0 ? (
                <Text style={styles.empty}>No notifications</Text>
              ) : (
                filteredNotifications.map((n: DashboardNotification, i: number) => (
                  <View key={`modal-${n.title}-${i}`} style={[styles.notifCard, notifSeverityStyle(n.severity)]}>
                    <Text style={styles.notifTitle}>{n.title}</Text>
                    <Text style={styles.notifMsg}>{n.message}</Text>
                    <Text style={styles.notifTime}>{n.timestamp}</Text>
                  </View>
                ))
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    backgroundColor: 'rgba(11, 18, 32, 0.95)',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.75)',
    borderWidth: 1,
    borderColor: C.border,
  },
  iconBtnText: { fontSize: 18 },
  brandCenter: { flex: 1, alignItems: 'center' },
  brandLogo: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLogoText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontWeight: '800' },
  searchBar: { paddingHorizontal: 16, paddingBottom: 8 },
  searchInput: {
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: C.text,
    fontSize: 14,
  },
  scroll: { padding: 16, paddingBottom: 100 },
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 18,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: C.title,
    letterSpacing: -0.3,
  },
  pageSubtitle: { color: C.muted, fontSize: 13, marginTop: 4 },
  headerRight: { alignItems: 'flex-end', gap: 8 },
  liveBadge: { color: C.success, fontWeight: '700', fontSize: 11 },
  adminPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: 'rgba(59, 130, 246, 0.14)',
  },
  adminPillText: {
    color: '#bfdbfe',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  statCard: {
    width: (SW - 44) / 2,
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
  },
  statIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statIcon: { fontSize: 20 },
  statLabel: {
    color: C.muted,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statValue: { color: C.title, fontSize: 22, fontWeight: '800', marginTop: 6 },
  trendPill: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  trendPositive: { backgroundColor: C.successBg },
  trendWarning: { backgroundColor: C.warningBg },
  trendNeutral: { backgroundColor: 'rgba(148, 163, 184, 0.15)' },
  trendText: { fontSize: 11, fontWeight: '600', color: C.text },
  sectionCard: {
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 18,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: C.border,
  },
  sectionCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionHint: { color: C.muted, fontSize: 12 },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 100,
    marginBottom: 16,
    paddingTop: 8,
  },
  chartBarWrap: { alignItems: 'center' },
  chartBar: {
    width: '80%',
    borderRadius: 6,
    backgroundColor: C.purple,
    opacity: 0.85,
  },
  chartLabel: { color: C.muted, fontSize: 10, marginTop: 4 },
  analyticsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  analyticsMini: {
    width: (SW - 72) / 2,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  analyticsMiniIcon: { fontSize: 16, marginBottom: 4 },
  analyticsMiniLabel: { color: C.muted, fontSize: 11 },
  analyticsMiniValue: { color: C.title, fontWeight: '700', fontSize: 15, marginTop: 2 },
  sectionTitle: {
    color: C.title,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 8,
    marginBottom: 10,
  },
  scheduleCard: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: C.border,
  },
  scheduleHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  scheduleId: { color: C.title, fontWeight: '800', fontSize: 16 },
  scheduleStatus: { fontWeight: '700', fontSize: 13 },
  scheduleMeta: { color: C.muted, fontSize: 12, marginTop: 4 },
  scheduleItem: { color: C.text, fontSize: 12, marginTop: 2 },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  actionBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  actionProcess: { backgroundColor: 'rgba(59, 130, 246, 0.35)' },
  actionDone: { backgroundColor: 'rgba(34, 197, 94, 0.35)' },
  actionCancel: { backgroundColor: 'rgba(239, 68, 68, 0.25)' },
  actionBtnText: { color: '#fff', fontWeight: '600', fontSize: 12 },
  rowCard: {
    backgroundColor: C.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: C.border,
  },
  rowTitle: { color: C.title, fontWeight: '600' },
  rowMeta: { color: C.muted, fontSize: 12, marginTop: 4 },
  notifCard: {
    backgroundColor: C.card,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
  },
  notifTitle: { color: C.title, fontWeight: '700', fontSize: 13 },
  notifMsg: { color: C.text, fontSize: 12, marginTop: 4 },
  notifTime: { color: C.muted, fontSize: 11, marginTop: 4 },
  empty: { color: C.muted, marginBottom: 12 },
  errorText: { color: C.danger, textAlign: 'center', marginTop: 24 },
  logoutBtn: {
    marginTop: 8,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  logoutBtnText: { color: C.danger, fontWeight: '600' },
  bottomBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: C.border,
    backgroundColor: C.bg2,
    paddingBottom: 8,
    paddingTop: 8,
  },
  bottomTab: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  bottomIcon: { fontSize: 18, opacity: 0.65 },
  bottomIconActive: { opacity: 1 },
  bottomLabel: { fontSize: 10, color: C.muted, marginTop: 2 },
  bottomLabelActive: { color: C.purple, fontWeight: '700' },
  notifOverlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.75)',
    justifyContent: 'flex-start',
    paddingTop: 80,
    paddingHorizontal: 16,
  },
  notifPanel: {
    backgroundColor: C.bg2,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    maxHeight: '70%',
  },
  notifPanelTitle: { color: C.title, fontSize: 18, fontWeight: '800', marginBottom: 12 },
  notifFilters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
  },
  filterChipActive: { backgroundColor: C.purple, borderColor: C.purple },
  filterChipText: { color: C.muted, fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  filterChipTextActive: { color: '#fff' },
});

export default AdminDashboardScreen;
