import React, { useMemo } from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { UserRole } from '../app/api/auth';
import { logoutUser } from '../app/reducers/auth';
import { ADMIN_THEME } from '../theme/adminTheme';
import { RootState, AppDispatch } from '../store';

const C = ADMIN_THEME;

function roleLabel(role: UserRole | string): string {
  if (role === 'admin') return 'Administrator';
  if (role === 'staff') return 'Staff';
  return 'Customer';
}

function roleAccent(role: UserRole | string): string {
  if (role === 'admin') return C.purple;
  if (role === 'staff') return C.accent2;
  return C.accent;
}

interface InfoRowProps {
  icon: string;
  label: string;
  value: string;
  highlight?: boolean;
}

const InfoRow: React.FC<InfoRowProps> = ({ icon, label, value, highlight }) => (
  <View style={styles.infoRow}>
    <View style={styles.infoIconWrap}>
      <Text style={styles.infoIcon}>{icon}</Text>
    </View>
    <View style={styles.infoBody}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, highlight && styles.infoValueHighlight]}>{value}</Text>
    </View>
  </View>
);

const ProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const dispatch: AppDispatch = useDispatch();
  const { data } = useSelector((state: RootState) => state.auth);
  const username = data?.user?.username ?? 'User';
  const role: UserRole | string = data?.role ?? data?.user?.role ?? 'user';
  const email = data?.user?.email;
  const verified = data?.user?.verified ?? false;
  const canGoBack = navigation.canGoBack();

  const initials = useMemo(() => {
    const parts = username.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return username.slice(0, 2).toUpperCase() || 'U';
  }, [username]);

  const accent = roleAccent(role);

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => dispatch(logoutUser()) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        {canGoBack ? (
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>←</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.backPlaceholder} />
        )}
        <Text style={styles.topTitle}>Profile</Text>
        <View style={styles.backPlaceholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={[styles.avatarRing, { borderColor: accent }]}>
            <View style={[styles.avatar, { backgroundColor: accent }]}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          </View>
          <Text style={styles.heroName}>{username}</Text>
          <View style={[styles.rolePill, { backgroundColor: `${accent}33`, borderColor: accent }]}>
            <Text style={[styles.rolePillText, { color: accent }]}>{roleLabel(role)}</Text>
          </View>
          {role === 'user' ? (
            <View style={[styles.verifyPill, verified ? styles.verifyOk : styles.verifyPending]}>
              <Text style={styles.verifyText}>
                {verified ? '✓ Email verified' : '○ Email not verified'}
              </Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.sectionHeading}>Account</Text>
        <View style={styles.card}>
          <InfoRow icon="👤" label="Username" value={username} />
          <View style={styles.divider} />
          <InfoRow
            icon="✉️"
            label="Email"
            value={email ?? 'Not provided'}
            highlight={!!email}
          />
          <View style={styles.divider} />
          <InfoRow icon="🛡️" label="Access level" value={roleLabel(role)} highlight />
        </View>

        <Text style={styles.sectionHeading}>App</Text>
        <View style={styles.card}>
          <View style={styles.appRow}>
            <View style={styles.appLogo}>
              <Text style={styles.appLogoText}>J</Text>
            </View>
            <View style={styles.appInfo}>
              <Text style={styles.appName}>JMB Prints</Text>
              <Text style={styles.appTagline}>
                {role === 'admin' || role === 'staff'
                  ? 'Admin mobile console'
                  : 'Ordering & my orders'}
              </Text>
            </View>
          </View>
          <View style={styles.divider} />
          <InfoRow icon="🔄" label="Data sync" value="Connected to Symfony API" />
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.85}>
          <Text style={styles.logoutIcon}>⎋</Text>
          <Text style={styles.logoutText}>Sign out</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>AWESOME · React Native</Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.75)',
    borderWidth: 1,
    borderColor: C.border,
  },
  backBtnText: { color: C.title, fontSize: 22, fontWeight: '600' },
  backPlaceholder: { width: 40 },
  topTitle: { color: C.title, fontSize: 17, fontWeight: '700' },
  scroll: { padding: 20, paddingBottom: 40 },
  hero: {
    alignItems: 'center',
    paddingVertical: 28,
    marginBottom: 8,
  },
  avatarRing: {
    padding: 4,
    borderRadius: 56,
    borderWidth: 2,
    marginBottom: 16,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 32, fontWeight: '800' },
  heroName: {
    color: C.title,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 10,
  },
  rolePill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 8,
  },
  rolePillText: { fontSize: 13, fontWeight: '700' },
  verifyPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    marginTop: 4,
  },
  verifyOk: { backgroundColor: C.successBg },
  verifyPending: { backgroundColor: C.warningBg },
  verifyText: { color: C.text, fontSize: 12, fontWeight: '600' },
  sectionHeading: {
    color: C.muted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 10,
    marginLeft: 4,
  },
  card: {
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 4,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: C.border,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  infoIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  infoIcon: { fontSize: 18 },
  infoBody: { flex: 1 },
  infoLabel: { color: C.muted, fontSize: 12, marginBottom: 2 },
  infoValue: { color: C.title, fontSize: 16, fontWeight: '600' },
  infoValueHighlight: { color: '#bfdbfe' },
  divider: {
    height: 1,
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
    marginHorizontal: 14,
  },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  appLogo: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: C.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  appLogoText: { color: '#fff', fontSize: 20, fontWeight: '800' },
  appInfo: { flex: 1 },
  appName: { color: C.title, fontSize: 16, fontWeight: '700' },
  appTagline: { color: C.muted, fontSize: 13, marginTop: 2 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: C.dangerBg,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    borderRadius: 14,
    paddingVertical: 16,
    marginTop: 4,
  },
  logoutIcon: { color: C.danger, fontSize: 18 },
  logoutText: { color: C.danger, fontSize: 16, fontWeight: '700' },
  footer: {
    textAlign: 'center',
    color: C.muted,
    fontSize: 11,
    marginTop: 24,
    opacity: 0.7,
  },
});

export default ProfileScreen;
