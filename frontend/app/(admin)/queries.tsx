import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';

interface Query {
  id: string;
  client_brand_name: string;
  category: string;
  client_poc: string;
  talent_requested: string;
  exceed_poc_name: string;
  status: string;
  created_at: string;
}

interface User {
  id: string;
  name: string;
}

export default function AdminQueriesList() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [queries, setQueries] = useState<Query[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [salesPocFilter, setSalesPocFilter] = useState<string>('');
  const [teamFilter, setTeamFilter] = useState<string>('');
  const [showPocPicker, setShowPocPicker] = useState(false);
  const [showTeamPicker, setShowTeamPicker] = useState(false);
  const [pocSearchText, setPocSearchText] = useState('');

  const TEAMS = [
    "Servicing Team", "Edgar's Team", "Mansi's Team",
    "Dhruv Thakkar's Team", "Harshil's Team", "Dinesh's Team",
  ];

  const filteredPocUsers = useMemo(() => {
    let users = allUsers.filter((u: any) => u.role !== 'admin');
    if (teamFilter) {
      users = users.filter((u: any) => u.team_name === teamFilter);
    }
    if (!pocSearchText.trim()) return users;
    const search = pocSearchText.toLowerCase();
    return users.filter((u: any) => u.name.toLowerCase().includes(search));
  }, [allUsers, pocSearchText, teamFilter]);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (!loading) {
      loadQueries();
    }
  }, [statusFilter, salesPocFilter, teamFilter]);

  useEffect(() => {
    if (allUsers.length > 0) {
      loadQueries();
    }
  }, [allUsers]);

  const loadUsers = async () => {
    try {
      const response = await api.get('/users');
      setAllUsers(response.data);
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  const loadQueries = async () => {
    try {
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      if (salesPocFilter) params.exceed_poc_user_id = salesPocFilter;
      else if (teamFilter) params.team_name = teamFilter;
      
      const response = await api.get('/queries', { params });
      setQueries(response.data);
    } catch (error) {
      console.error('Error loading queries:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Set status filter from URL params
  useEffect(() => {
    if (params.status && typeof params.status === 'string') {
      setStatusFilter(params.status);
    }
  }, [params.status]);

  const onRefresh = () => {
    setRefreshing(true);
    loadQueries();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new':
        return '#2196F3';
      case 'ongoing':
        return '#FF9800';
      case 'closed_won':
        return '#4CAF50';
      case 'closed_lost':
        return '#F44336';
      case 'follow_up':
        return '#9C27B0';
      default:
        return '#666';
    }
  };

  const getStatusLabel = (status: string) => {
    return status.replace('_', ' ').toUpperCase();
  };

  const renderQuery = ({ item }: { item: Query }) => (
    <TouchableOpacity
      style={styles.queryCard}
      onPress={() => router.push(`/(admin)/query-detail?id=${item.id}`)}
    >
      <View style={styles.queryHeader}>
        <Text style={styles.brandName}>
          {item.client_brand_name || item.category || 'No Name'}
        </Text>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(item.status) },
          ]}
        >
          <Text style={styles.statusText}>{getStatusLabel(item.status)}</Text>
        </View>
      </View>
      
      <Text style={styles.talentName}>{item.talent_requested}</Text>
      <Text style={styles.pocName}>Client POC: {item.client_poc}</Text>
      <Text style={styles.salesPoc}>Exceed POC: {item.exceed_poc_name}</Text>
      <Text style={styles.date}>
        {new Date(item.created_at).toLocaleDateString()}
      </Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>All Queries</Text>
      </View>

      <View style={styles.filtersSection}>
        {/* Team Filter */}
        <View style={styles.salesPocFilterContainer}>
          <Text style={styles.filterLabel}>Team</Text>
          <TouchableOpacity
            style={styles.pocSelector}
            onPress={() => { setShowTeamPicker(!showTeamPicker); setShowPocPicker(false); }}
          >
            <Text style={styles.pocSelectorText}>{teamFilter || 'All Teams'}</Text>
            <Ionicons name={showTeamPicker ? 'chevron-up' : 'chevron-down'} size={20} color="#666" />
          </TouchableOpacity>
          {showTeamPicker && (
            <View style={styles.pocPickerList}>
              <ScrollView style={styles.pocScrollList} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                <TouchableOpacity
                  style={[styles.pocItem, !teamFilter && styles.pocItemSelected]}
                  onPress={() => { setTeamFilter(''); setShowTeamPicker(false); setSalesPocFilter(''); }}
                >
                  <Text style={[styles.pocItemText, !teamFilter && styles.pocItemTextSelected]}>All Teams</Text>
                </TouchableOpacity>
                {TEAMS.map(t => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.pocItem, teamFilter === t && styles.pocItemSelected]}
                    onPress={() => { setTeamFilter(t); setShowTeamPicker(false); setSalesPocFilter(''); }}
                  >
                    <Text style={[styles.pocItemText, teamFilter === t && styles.pocItemTextSelected]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        {/* Exceed POC Filter */}
        <View style={styles.salesPocFilterContainer}>
          <Text style={styles.filterLabel}>Exceed POC</Text>
          <TouchableOpacity
            style={styles.pocSelector}
            onPress={() => {
              setShowPocPicker(!showPocPicker);
              setPocSearchText('');
            }}
          >
            <Text style={styles.pocSelectorText}>
              {salesPocFilter
                ? allUsers.find((u: any) => u.id === salesPocFilter)?.name || 'All'
                : 'All'}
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
                  placeholder="Search by name..."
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
                    salesPocFilter === '' && styles.pocItemSelected,
                  ]}
                  onPress={() => {
                    setSalesPocFilter('');
                    setShowPocPicker(false);
                    setPocSearchText('');
                  }}
                >
                  <Text
                    style={[
                      styles.pocItemText,
                      salesPocFilter === '' && styles.pocItemTextSelected,
                    ]}
                  >
                    All
                  </Text>
                </TouchableOpacity>
                {filteredPocUsers.map((u: any) => (
                  <TouchableOpacity
                    key={u.id}
                    style={[
                      styles.pocItem,
                      salesPocFilter === u.id && styles.pocItemSelected,
                    ]}
                    onPress={() => {
                      setSalesPocFilter(u.id);
                      setShowPocPicker(false);
                      setPocSearchText('');
                    }}
                  >
                    <Text
                      style={[
                        styles.pocItemText,
                        salesPocFilter === u.id && styles.pocItemTextSelected,
                      ]}
                    >
                      {u.name}
                    </Text>
                  </TouchableOpacity>
                ))}
                {filteredPocUsers.length === 0 && pocSearchText.length > 0 && (
                  <View style={styles.noResultsContainer}>
                    <Text style={styles.noResultsText}>No matching POCs found</Text>
                  </View>
                )}
              </ScrollView>
            </View>
          )}
        </View>

        <View style={styles.statusFilterContainer}>
          <TouchableOpacity
            style={[
              styles.filterButton,
              statusFilter === null && styles.filterButtonActive,
            ]}
            onPress={() => setStatusFilter(null)}
          >
            <Text
              style={[
                styles.filterText,
                statusFilter === null && styles.filterTextActive,
              ]}
            >
              All
            </Text>
          </TouchableOpacity>
          {['new', 'ongoing', 'closed_won', 'closed_lost', 'follow_up'].map((status) => (
            <TouchableOpacity
              key={status}
              style={[
                styles.filterButton,
                statusFilter === status && styles.filterButtonActive,
              ]}
              onPress={() => setStatusFilter(status)}
            >
              <Text
                style={[
                  styles.filterText,
                  statusFilter === status && styles.filterTextActive,
                ]}
              >
                {getStatusLabel(status)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList
        data={queries}
        renderItem={renderQuery}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="folder-open-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No queries found</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  filtersSection: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    padding: 16,
  },
  salesPocFilterContainer: {
    marginBottom: 12,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  pocSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  pocSelectorText: {
    fontSize: 14,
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
    maxHeight: 220,
  },
  pocItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  pocItemSelected: {
    backgroundColor: '#E3F2FD',
  },
  pocItemText: {
    fontSize: 14,
    color: '#1a1a1a',
  },
  pocItemTextSelected: {
    color: '#007AFF',
    fontWeight: '600',
  },
  noResultsContainer: {
    padding: 16,
    alignItems: 'center',
  },
  noResultsText: {
    fontSize: 14,
    color: '#999',
  },
  statusFilterContainer: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
  },
  filterButtonActive: {
    backgroundColor: '#007AFF',
  },
  filterText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  filterTextActive: {
    color: '#fff',
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  queryCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  queryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  brandName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a1a1a',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  talentName: {
    fontSize: 16,
    color: '#007AFF',
    marginBottom: 4,
  },
  pocName: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  salesPoc: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  date: {
    fontSize: 12,
    color: '#999',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 16,
  },
});