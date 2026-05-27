import React from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { logoutUser } from '../../app/reducers/auth';
import { RootState, AppDispatch } from '../../store';

const StaffHomeScreen: React.FC = () => {
  const dispatch: AppDispatch = useDispatch();
  const { data } = useSelector((state: RootState) => state.auth);
  const username = data?.user?.username ?? 'Staff';

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Staff Dashboard</Text>
        <Text style={styles.subtitle}>Welcome, {username}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.body}>
          Staff order management and reports are on the Symfony web dashboard.
          Ordering shop access is reserved for customer accounts in the mobile app.
        </Text>
      </View>
      <TouchableOpacity style={styles.logout} onPress={() => dispatch(logoutUser())}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#EEF2F7' },
  header: {
    backgroundColor: '#0f766e',
    padding: 28,
    paddingTop: 48,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  title: { fontSize: 26, fontWeight: '800', color: '#fff' },
  subtitle: { fontSize: 14, color: '#ccfbf1', marginTop: 6 },
  card: {
    margin: 20,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    elevation: 4,
  },
  body: { fontSize: 15, color: '#475569', lineHeight: 22 },
  logout: {
    marginHorizontal: 20,
    borderWidth: 1.5,
    borderColor: '#ef4444',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: { color: '#ef4444', fontWeight: '700' },
});

export default StaffHomeScreen;
