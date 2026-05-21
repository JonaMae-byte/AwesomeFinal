
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';

import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';

import { ROUTES } from '../utils';
import { resetLogin } from '../app/reducers/auth';
import { RootState, AppDispatch } from '../store';

interface HeaderProps {
  username?: string;
}

interface DashboardCardProps {
  title?: string;
  onProfilePress: () => void;
}

interface DashboardButtonProps {
  title: string;
  onPress: () => void;
}

interface LogoutButtonProps {
  onPress: () => void;
}

const Header: React.FC<HeaderProps> = ({ username }) => (
  <View style={styles.headerBackground}>
    <Text style={styles.welcomeText}>Welcome back,</Text>
    <Text style={styles.username}>{username}</Text>
  </View>
);

const DashboardCard: React.FC<DashboardCardProps> = ({ title = 'Dashboard', onProfilePress }) => (
  <View style={styles.card}>
    <Text style={styles.cardTitle}>{title}</Text>
    <Text style={styles.cardSubtitle}>You're successfully logged in.</Text>
    <TouchableOpacity style={styles.profileButton} onPress={onProfilePress}>
      <Text style={styles.profileText}>Go to Profile</Text>
    </TouchableOpacity>
  </View>
);

const DashboardButton: React.FC<DashboardButtonProps> = ({ title, onPress }) => (
  <TouchableOpacity style={styles.dashboardButton} onPress={onPress}>
    <Text style={styles.dashboardButtonText}>{title}</Text>
  </TouchableOpacity>
);

// Logout Button
const LogoutButton: React.FC<LogoutButtonProps> = ({ onPress }) => (
  <TouchableOpacity style={styles.logoutButton} onPress={onPress}>
    <Text style={styles.logoutText}>Logout</Text>
  </TouchableOpacity>
);

/* 🔹 MAIN COMPONENT */

const HomeScreen: React.FC = () => {
  const navigation = useNavigation();
  const dispatch: AppDispatch = useDispatch();
  const { data } = useSelector((state: RootState) => state.auth);
  const displayName = data?.user?.username ?? data?.username;
  const redirectLabel =
    data?.redirect === 'dashboard'
      ? 'Admin dashboard'
      : data?.redirect === 'staff'
        ? 'Staff dashboard'
        : 'Dashboard';

  const handleLogout = () => {
    dispatch(resetLogin());
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header username={displayName} />

      <DashboardCard
        title={redirectLabel}
        onProfilePress={() => navigation.navigate(ROUTES.PROFILE as never)}
      />

      {/* Extra dashboard button */}
      <DashboardButton
        title="View Stats"
        onPress={() => alert('Stats feature coming soon!')}
      />

      <LogoutButton onPress={handleLogout} />
    </SafeAreaView>
  );
};

/* 🔹 STYLES */

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EEF2F7',
  },

  // Header
  headerBackground: {
    backgroundColor: '#2B6BE6',
    paddingHorizontal: 28,
    paddingTop: 50,
    paddingBottom: 60,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  welcomeText: { fontSize: 16, color: '#C5D8FF', fontWeight: '500', marginBottom: 4 },
  username: { fontSize: 32, fontWeight: '800', color: '#fff' },

  // Dashboard Card
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: -30,
    borderRadius: 24,
    padding: 28,
    elevation: 8,
  },
  cardTitle: { fontSize: 22, fontWeight: '700', color: '#1A1A2E', marginBottom: 6 },
  cardSubtitle: { fontSize: 13, color: '#8A93A8', marginBottom: 24 },
  profileButton: {
    backgroundColor: '#2B6BE6',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  profileText: { color: '#fff', fontWeight: '700', fontSize: 16 },

  // Extra Dashboard Button
  dashboardButton: {
    backgroundColor: '#F97316',
    paddingVertical: 16,
    marginHorizontal: 20,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  dashboardButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },

  // Logout Button
  logoutButton: {
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: '#fff',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#ef4444',
  },
  logoutText: { color: '#ef4444', fontWeight: '700', fontSize: 16 },
});

export default HomeScreen;