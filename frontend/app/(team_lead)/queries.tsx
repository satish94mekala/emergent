import React, { useEffect, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl, TextInput, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';

const STATUS_OPTIONS = ['all', 'new', 'ongoing', 'closed_won', 'closed_lost', 'follow_up'];

function getStatusColor(s: string) {
  const colors: any = { new: '#2196F3', ongoing: '#FF9800', closed_won: '#4CAF50', closed_lost: '#F44336', follow_up: '#9C27B0' };
  return colors[s] || '#999';
}

export default function TeamLeadQueries() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [queries, setQueries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState(params.status as string || 'all');
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [memberFilter, setMemberFilter] = useState('');
  const [showMemberPicker, setShowMemberPicker] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');

  const loadData = async () => {
    try {
      const qParams: any = {};
      if (statusFilter !== 'all') qParams.status = statusFilter;
      if (memberFilter) qParams.exceed_poc_user_id = memberFilter;
      const [qRes, mRes] = await Promise.all([
        api.get('/queries', { params: qParams }),
        api.get('/users'),
      ]);
      setQueries(qRes.data);
      setTeamMembers(mRes.data);
    } catch (error) {
      console.error('Failed to load:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadData(); }, [statusFilter, memberFilter]);
  useEffect(() => { if (params.status) setStatusFilter(params.status as string); }, [params.status]);

  const filteredPocMembers = useMemo(() => {
    if (!memberSearch.trim()) return teamMembers;
    return teamMembers.filter(m => m.name.toLowerCase().includes(memberSearch.toLowerCase()));
  }, [teamMembers, memberSearch]);

  const renderItem = ({ item }: any) => (
    <TouchableOpacity
      style={styles.queryCard}
      onPress={() => router.push({ pathname: '/(team_lead)/query-detail', params: { id: item.id } })}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.brandName}>{item.client_brand_name}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{item.status.replace('_', ' ').toUpperCase()}</Text>
        </View>
      </View>
      <Text style={styles.talentText}>Talent: {item.talent_requested}</Text>
      <View style={styles.cardFooter}>
        <Text style={styles.pocText}>POC: {item.exceed_poc_name}</Text>
        <Text style={styles.clientText}>{item.client_poc}</Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return <SafeAreaView style={styles.container}><ActivityIndicator size="large" color="#FF9800" style={{ marginTop: 50 }} /></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Team Queries</Text>
        <Text style={styles.count}>{queries.length} queries</Text>
      </View>

      {/* Status Filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterBar} contentContainerStyle={styles.filterBarContent}>
        {STATUS_OPTIONS.map(s => (
          <TouchableOpacity
            key={s}
            style={[styles.filterChip, statusFilter === s && styles.filterChipActive]}
            onPress={() => setStatusFilter(s)}
          >
            <Text style={[styles.filterChipText, statusFilter === s && styles.filterChipTextActive]}>
              {s === 'all' ? 'ALL' : s.replace('_', ' ').toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Member Filter */}
      <View style={styles.memberFilterContainer}>
        <TouchableOpacity
          style={styles.selector}
          onPress={() => { setShowMemberPicker(!showMemberPicker); setMemberSearch(''); }}
        >
          <Text style={styles.selectorText}>
            {memberFilter ? teamMembers.find(m => m.id === memberFilter)?.name || 'All Members' : 'All Members'}
          </Text>
          <Ionicons name={showMemberPicker ? 'chevron-up' : 'chevron-down'} size={18} color="#666" />
        </TouchableOpacity>
        {showMemberPicker && (
          <View style={styles.pickerList}>
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={16} color="#999" />
              <TextInput style={styles.searchInput} placeholder="Search..." placeholderTextColor="#999" value={memberSearch} onChangeText={setMemberSearch} />
            </View>
            <ScrollView style={styles.pickerScroll} nestedScrollEnabled keyboardShouldPersistTaps="handled">
              <TouchableOpacity style={[styles.pickerItem, !memberFilter && styles.pickerItemSel]} onPress={() => { setMemberFilter(''); setShowMemberPicker(false); }}>
                <Text style={[styles.pickerItemText, !memberFilter && styles.pickerItemTextSel]}>All Members</Text>
              </TouchableOpacity>
              {filteredPocMembers.map(m => (
                <TouchableOpacity key={m.id} style={[styles.pickerItem, memberFilter === m.id && styles.pickerItemSel]} onPress={() => { setMemberFilter(m.id); setShowMemberPicker(false); }}>
                  <Text style={[styles.pickerItemText, memberFilter === m.id && styles.pickerItemTextSel]}>{m.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      <FlatList
        data={queries}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} />}
        ListEmptyComponent={<Text style={styles.emptyText}>No queries found</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#1a1a1a' },
  count: { fontSize: 14, color: '#666' },
  filterBar: { maxHeight: 52, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  filterBarContent: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#f0f0f0' },
  filterChipActive: { backgroundColor: '#FF9800' },
  filterChipText: { fontSize: 12, fontWeight: '600', color: '#666' },
  filterChipTextActive: { color: '#fff' },
  memberFilterContainer: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#fff' },
  selector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, backgroundColor: '#f5f5f5', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0' },
  selectorText: { fontSize: 14, color: '#1a1a1a' },
  pickerList: { marginTop: 8, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', overflow: 'hidden' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#e0e0e0', backgroundColor: '#f9f9f9', gap: 6 },
  searchInput: { flex: 1, fontSize: 14, color: '#1a1a1a', padding: 0 },
  pickerScroll: { maxHeight: 200 },
  pickerItem: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  pickerItemSel: { backgroundColor: '#FFF3E0' },
  pickerItemText: { fontSize: 14, color: '#1a1a1a' },
  pickerItemTextSel: { color: '#FF9800', fontWeight: '600' },
  listContent: { padding: 16 },
  queryCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  brandName: { fontSize: 18, fontWeight: 'bold', color: '#1a1a1a', flex: 1 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
  talentText: { fontSize: 14, color: '#666', marginBottom: 8 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  pocText: { fontSize: 13, color: '#FF9800', fontWeight: '500' },
  clientText: { fontSize: 13, color: '#999' },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 16 },
});
