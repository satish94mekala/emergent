import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import api from '../../utils/api';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';

interface Stats {
  new: number;
  ongoing: number;
  closed_won: number;
  closed_lost: number;
  follow_up: number;
}

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [salesUsers, setSalesUsers] = useState<User[]>([]);
  const [selectedSalesPoc, setSelectedSalesPoc] = useState<string>('');
  const [showPocPicker, setShowPocPicker] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pocSearchText, setPocSearchText] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!loading) {
      loadStats();
    }
  }, [selectedSalesPoc]);

  const loadData = async () => {
    try {
      await Promise.all([loadSalesUsers(), loadStats()]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadSalesUsers = async () => {
    try {
      const response = await api.get('/users', { params: { role: 'sales' } });
      setSalesUsers(response.data);
    } catch (error) {
      console.error('Error loading sales users:', error);
    }
  };

  const loadStats = async () => {
    try {
      const params: any = {};
      if (selectedSalesPoc) {
        params.exceed_poc_user_id = selectedSalesPoc;
      }
      const response = await api.get('/queries/stats', { params });
      setStats(response.data);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const filteredSalesUsers = useMemo(() => {
    if (!pocSearchText.trim()) return salesUsers;
    const search = pocSearchText.toLowerCase();
    return salesUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search)
    );
  }, [salesUsers, pocSearchText]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Admin Dashboard</Text>
          <Text style={styles.headerSubtitle}>Welcome, {user?.name}</Text>
        </View>

        <View style={styles.filterCard}>
          <Text style={styles.filterLabel}>Filter by Exceed POC</Text>
          <TouchableOpacity
            style={styles.pocSelector}
            onPress={() => {
              setShowPocPicker(!showPocPicker);
              setPocSearchText('');
            }}
          >
            <Text style={styles.pocSelectorText}>
              {selectedSalesPoc
                ? salesUsers.find((u) => u.id === selectedSalesPoc)?.name || 'All Exceed POCs'
                : 'All Exceed POCs'}
            </Text>
            <Ionicons
              name={showPocPicker ? 'chevron-up' : 'chevron-down'}
              size={20}
              color="#666"
            />
          </TouchableOpacity>
          
          {showPocPicker && (
            <View style={styles.pocPickerList}>
              <View style={styles.searchInputContainer}>
                <Ionicons name="search" size={18} color="#999" />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search by name or email..."
                  placeholderTextColor="#999"
                  value={pocSearchText}
                  onChangeText={setPocSearchText}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {pocSearchText.length > 0 && (
                  <TouchableOpacity onPress={() => setPocSearchText('')}>
                    <Ionicons name="close-circle" size={18} color="#999" />
                  </TouchableOpacity>
                )}
              </View>
              <ScrollView
                style={styles.pocScrollList}
                nestedScrollEnabled={true}
                keyboardShouldPersistTaps="handled"
              >
                <TouchableOpacity
                  style={[
                    styles.pocItem,
                    selectedSalesPoc === '' && styles.pocItemSelected,
                  ]}
                  onPress={() => {
                    setSelectedSalesPoc('');
                    setShowPocPicker(false);
                    setPocSearchText('');
                  }}
                >
                  <Text
                    style={[
                      styles.pocItemText,
                      selectedSalesPoc === '' && styles.pocItemTextSelected,
                    ]}
                  >
                    All Exceed POCs
                  </Text>
                </TouchableOpacity>
                {filteredSalesUsers.map((u) => (
                  <TouchableOpacity
                    key={u.id}
                    style={[
                      styles.pocItem,
                      selectedSalesPoc === u.id && styles.pocItemSelected,
                    ]}
                    onPress={() => {
                      setSelectedSalesPoc(u.id);
                      setShowPocPicker(false);
                      setPocSearchText('');
                    }}
                  >
                    <Text
                      style={[
                        styles.pocItemText,
                        selectedSalesPoc === u.id && styles.pocItemTextSelected,
                      ]}
                    >
                      {u.name}
                    </Text>
                    <Text style={styles.pocItemEmail}>{u.email}</Text>
                  </TouchableOpacity>
                ))}
                {filteredSalesUsers.length === 0 && pocSearchText.length > 0 && (
                  <View style={styles.noResultsContainer}>
                    <Text style={styles.noResultsText}>No matching POCs found</Text>
                  </View>
                )}
              </ScrollView>
            </View>
          )}
        </View>

        <View style={styles.statsContainer}>
          <TouchableOpacity
            style={[styles.statCard, { backgroundColor: '#E3F2FD' }]}
            onPress={() => router.push('/(admin)/queries?status=new')}
          >
            <Text style={styles.statNumber}>{stats?.new || 0}</Text>
            <Text style={styles.statLabel}>New</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCard, { backgroundColor: '#FFF3E0' }]}
            onPress={() => router.push('/(admin)/queries?status=ongoing')}
          >
            <Text style={styles.statNumber}>{stats?.ongoing || 0}</Text>
            <Text style={styles.statLabel}>Ongoing</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCard, { backgroundColor: '#E8F5E9' }]}
            onPress={() => router.push('/(admin)/queries?status=closed_won')}
          >
            <Text style={styles.statNumber}>{stats?.closed_won || 0}</Text>
            <Text style={styles.statLabel}>Closed Won</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCard, { backgroundColor: '#FFEBEE' }]}
            onPress={() => router.push('/(admin)/queries?status=closed_lost')}
          >
            <Text style={styles.statNumber}>{stats?.closed_lost || 0}</Text>
            <Text style={styles.statLabel}>Closed Lost</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCard, { backgroundColor: '#F3E5F5' }]}
            onPress={() => router.push('/(admin)/queries?status=follow_up')}
          >
            <Text style={styles.statNumber}>{stats?.follow_up || 0}</Text>
            <Text style={styles.statLabel}>Follow Up</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666',
  },
  filterCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  pocSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  pocSelectorText: {
    fontSize: 16,
    color: '#1a1a1a',
    flex: 1,
  },
  pocPickerList: {
    marginTop: 8,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    overflow: 'hidden',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#f9f9f9',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1a1a1a',
    padding: 0,
  },
  pocScrollList: {
    maxHeight: 250,
  },
  pocItem: {
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  pocItemSelected: {
    backgroundColor: '#E3F2FD',
  },
  pocItemText: {
    fontSize: 16,
    color: '#1a1a1a',
  },
  pocItemEmail: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  pocItemTextSelected: {
    color: '#007AFF',
    fontWeight: '600',
  },
  noResultsContainer: {
    padding: 20,
    alignItems: 'center',
  },
  noResultsText: {
    fontSize: 14,
    color: '#999',
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
});