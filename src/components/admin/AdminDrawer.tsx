import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ADMIN_THEME } from '../../theme/adminTheme';
import { ADMIN_MENU_ITEMS, AdminMenuId } from './adminMenuConfig';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = Math.min(
  SCREEN_WIDTH * ADMIN_THEME.drawerWidthRatio,
  ADMIN_THEME.drawerMaxWidth,
);

interface AdminDrawerProps {
  visible: boolean;
  activeMenuId: AdminMenuId;
  onClose: () => void;
  onSelect: (menuId: AdminMenuId) => void;
}

const AdminDrawer: React.FC<AdminDrawerProps> = ({ visible, activeMenuId, onClose, onSelect }) => {
  const slide = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slide, { toValue: 0, duration: 280, useNativeDriver: true }),
        Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slide, { toValue: -DRAWER_WIDTH, duration: 240, useNativeDriver: true }),
        Animated.timing(fade, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start();
    }
  }, [visible, slide, fade]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, { opacity: fade }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>

        <Animated.View style={[styles.panel, { transform: [{ translateX: slide }] }]}>
          <View style={styles.logoBlock}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoLetter}>J</Text>
            </View>
            <Text style={styles.logoTitle}>JMB Prints</Text>
            <Text style={styles.logoSub}>Admin Console</Text>
          </View>

          <View style={styles.businessRow}>
            <Text style={styles.businessIcon}>💼</Text>
            <Text style={styles.businessLabel}>Business</Text>
            <Text style={styles.businessChevron}>▾</Text>
          </View>

          <ScrollView style={styles.menuScroll} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionLabel}>Main</Text>
            {ADMIN_MENU_ITEMS.map((item) => {
              const active = item.id === activeMenuId;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.menuItem, active && styles.menuItemActive]}
                  onPress={() => onSelect(item.id)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.menuIcon}>{item.icon}</Text>
                  <Text style={[styles.menuLabel, active && styles.menuLabelActive]}>{item.label}</Text>
                  {item.webOnly ? <Text style={styles.webTag}>Web</Text> : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TouchableOpacity style={styles.settingsRow} onPress={onClose}>
            <Text style={styles.menuIcon}>⚙️</Text>
            <Text style={styles.menuLabel}>Account Settings</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
  },
  panel: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    backgroundColor: ADMIN_THEME.bg2,
    borderRightWidth: 1,
    borderRightColor: ADMIN_THEME.border,
    paddingTop: 48,
    paddingBottom: 24,
  },
  logoBlock: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: ADMIN_THEME.border,
    marginBottom: 12,
  },
  logoCircle: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: ADMIN_THEME.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  logoLetter: { color: '#fff', fontSize: 24, fontWeight: '800' },
  logoTitle: { color: ADMIN_THEME.title, fontSize: 17, fontWeight: '800' },
  logoSub: { color: ADMIN_THEME.muted, fontSize: 12, marginTop: 4 },
  businessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(30, 41, 59, 0.6)',
    borderWidth: 1,
    borderColor: ADMIN_THEME.border,
  },
  businessIcon: { fontSize: 16, marginRight: 8 },
  businessLabel: { flex: 1, color: ADMIN_THEME.text, fontWeight: '600', fontSize: 14 },
  businessChevron: { color: ADMIN_THEME.muted, fontSize: 12 },
  menuScroll: { flex: 1, paddingHorizontal: 12 },
  sectionLabel: {
    color: ADMIN_THEME.muted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginVertical: 10,
    marginLeft: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginBottom: 4,
  },
  menuItemActive: {
    backgroundColor: ADMIN_THEME.purpleSoft,
  },
  menuIcon: { fontSize: 18, width: 28 },
  menuLabel: { flex: 1, color: '#cbd5e1', fontSize: 15, fontWeight: '500' },
  menuLabelActive: { color: '#fff', fontWeight: '700' },
  webTag: {
    fontSize: 10,
    color: ADMIN_THEME.accent2,
    fontWeight: '700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(34, 211, 238, 0.15)',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 26,
    borderTopWidth: 1,
    borderTopColor: ADMIN_THEME.border,
    marginTop: 8,
  },
});

export default AdminDrawer;
