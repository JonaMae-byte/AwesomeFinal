import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import { ActivityLogEntry, fetchActivityLogs } from '../../app/api/admin';

const ActivityLogScreen: React.FC = () => {
  const navigation = useNavigation();
  const { data } = useSelector((state: RootState) => state.auth);
  const token = data?.token;
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (!token) {
      setError('Not signed in');
      setLoading(false);
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const data = await fetchActivityLogs(token);
      setLogs(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load logs');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const renderItem = ({ item }: { item: ActivityLogEntry }) => (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.action}>{item.action}</Text>
        <Text style={styles.date}>{item.createdAt}</Text>
      </View>
      <Text style={styles.user}>{item.user}</Text>
      <Text style={styles.role}>{item.role}</Text>
      <Text style={styles.details}>{item.details}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>Activity Log</Text>
      </View>

      {loading && !refreshing ? (
        <ActivityIndicator style={styles.centered} color="#007bff" />
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={logs}
        keyExtractor={(item, index) => `${item.createdAt}-${index}`}
        renderItem={renderItem}
        contentContainerStyle={logs.length === 0 ? styles.emptyList : styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />
        }
        ListEmptyComponent={
          !loading ? (
            <Text style={styles.empty}>No activity records found.</Text>
          ) : null
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f6fa' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#007bff',
  },
  backBtn: { marginRight: 12 },
  backText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  title: { color: '#fff', fontSize: 20, fontWeight: '700' },
  list: { padding: 12, paddingBottom: 24 },
  emptyList: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e8f1fc',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  action: { fontSize: 15, fontWeight: '700', color: '#0f172a', flex: 1 },
  date: { fontSize: 12, color: '#64748b', marginLeft: 8 },
  user: { fontSize: 14, fontWeight: '600', color: '#1e293b' },
  role: { fontSize: 12, color: '#475569', marginTop: 2, marginBottom: 4 },
  details: { fontSize: 13, color: '#334155', lineHeight: 18 },
  centered: { marginTop: 40 },
  error: { color: '#b91c1c', textAlign: 'center', margin: 16 },
  empty: { textAlign: 'center', color: '#6b7280', fontSize: 15 },
});

export default ActivityLogScreen;
