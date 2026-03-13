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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import api from '../../utils/api';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';

interface StatCard {
  label: string;
  value: number;
  color: string;
  status: string;
}

export default function TeamLeadDashboard() {
  const router = useRouter();
  const { user } = useAuth();
  const [stats, setStats] = useState({ new: 0, ongoing: 0, closed_won: 0, closed_lost: 0, follow_up: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [selectedMember, setSelectedMember] = useState('');
  const [showMemberPicker, setShowMemberPicker] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');

  const loadData = async () => {
    try {
      const params: any = {};
      if (selectedMember) params.exceed_poc_user_id = selectedMember;
      const [statsRes, membersRes] = await Promise.all([
        api.get('/queries/stats', { params }),
        api.get('/users'),
      ]);
      setStats(statsRes.data);
      setTeamMembers(membersRes.data);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadData(); }, [selectedMember]);

  const onRefresh = () => { setRefreshing(true); loadData(); };

  const filteredMembers = useMemo(() => {
    if (!memberSearch.trim()) return teamMembers;
    const s = memberSearch.toLowerCase();
    return teamMembers.filter(m => m.name.toLowerCase().includes(s));
  }, [teamMembers, memberSearch]);

  const total = stats.new + stats.ongoing + stats.closed_won + stats.closed_lost + stats.follow_up;

  const statCards: StatCard[] = [
    { label: 'New', value: stats.new, color: '#2196F3', status: 'new' },
    { label: 'Ongoing', value: stats.ongoing, color: '#FF9800', status: 'ongoing' },
    { label: 'Closed Won', value: stats.closed_won, color: '#4CAF50', status: 'closed_won' },
    { label: 'Closed Lost', value: stats.closed_lost, color: '#F44336', status: 'closed_lost' },
    { label: 'Follow Up', value: stats.follow_up, color: '#9C27B0', status: 'follow_up' },
  ];

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#FF9800" style={{ marginTop: 50 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text style={styles.greeting}>Hi, {user?.name}</Text>
        <Text style={styles.teamName}>{user?.team_name || 'Your Team'}</Text>

        {/* Member Filter */}
        <View style={styles.filterCard}>
          <Text style={styles.filterLabel}>Filter by Team Member</Text>
          <TouchableOpacity
            style={styles.selector}
            onPress={() => { setShowMemberPicker(!showMemberPicker); setMemberSearch(''); }}
          >
            <Text style={styles.selectorText}>
              {selectedMember
                ? teamMembers.find(m => m.id === selectedMember)?.name || 'All Members'
                : 'All Members'}
            </Text>
            <Ionicons name={showMemberPicker ? 'chevron-up' : 'chevron-down'} size={20} color="#666" />
          </TouchableOpacity>
          {showMemberPicker && (
            <View style={styles.pickerList}>
              <View style={styles.searchContainer}>
                <Ionicons name="search" size={18} color="#999" />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search member..."
                  placeholderTextColor="#999"
                  value={memberSearch}
                  onChangeText={setMemberSearch}
                />
                {memberSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setMemberSearch('')}>
                    <Ionicons name="close-circle" size={18} color="#999" />
                  </TouchableOpacity>
                )}
              </View>
              <ScrollView style={styles.pickerScroll} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                <TouchableOpacity
                  style={[styles.pickerItem, !selectedMember && styles.pickerItemSelected]}
                  onPress={() => { setSelectedMember(''); setShowMemberPicker(false); }}
                >
                  <Text style={[styles.pickerItemText, !selectedMember && styles.pickerItemTextSelected]}>All Members</Text>
                </TouchableOpacity>
                {filteredMembers.map(m => (
                  <TouchableOpacity
                    key={m.id}
                    style={[styles.pickerItem, selectedMember === m.id && styles.pickerItemSelected]}
                    onPress={() => { setSelectedMember(m.id); setShowMemberPicker(false); }}
                  >
                    <Text style={[styles.pickerItemText, selectedMember === m.id && styles.pickerItemTextSelected]}>{m.name}</Text>
                    <Text style={styles.pickerItemRole}>{m.role === 'team_lead' ? 'Team Lead' : 'Sales'}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        {/* Total */}
        <TouchableOpacity
          style={[styles.totalCard, { backgroundColor: '#FF9800' }]}
          onPress={() => router.push('/(team_lead)/queries')}
        >
          <Text style={styles.totalLabel}>Total Team Queries</Text>
          <Text style={styles.totalValue}>{total}</Text>
        </TouchableOpacity>

        {/* Stat Cards */}
        <View style={styles.statsGrid}>
          {statCards.map(card => (
            <TouchableOpacity
              key={card.status}
              style={[styles.statCard, { borderLeftColor: card.color }]}
              onPress={() => router.push(`/(team_lead)/queries?status=${card.status}`)}
            >
              <Text style={styles.statValue}>{card.value}</Text>
              <Text style={styles.statLabel}>{card.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollContent: { padding: 16 },
  greeting: { fontSize: 24, fontWeight: 'bold', color: '#1a1a1a' },
  teamName: { fontSize: 16, color: '#FF9800', fontWeight: '600', marginTop: 4, marginBottom: 16 },
  filterCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16 },
  filterLabel: { fontSize: 14, color: '#666', marginBottom: 8, fontWeight: '500' },
  selector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, backgroundColor: '#f5f5f5', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0' },
  selectorText: { fontSize: 16, color: '#1a1a1a' },
  pickerList: { marginTop: 8, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', overflow: 'hidden' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#e0e0e0', backgroundColor: '#f9f9f9', gap: 8 },
  searchInput: { flex: 1, fontSize: 14, color: '#1a1a1a', padding: 0 },
  pickerScroll: { maxHeight: 250 },
  pickerItem: { padding: 14, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  pickerItemSelected: { backgroundColor: '#FFF3E0' },
  pickerItemText: { fontSize: 16, color: '#1a1a1a' },
  pickerItemTextSelected: { color: '#FF9800', fontWeight: '600' },
  pickerItemRole: { fontSize: 12, color: '#999', marginTop: 2 },
  totalCard: { borderRadius: 12, padding: 24, alignItems: 'center', marginBottom: 16 },
  totalLabel: { fontSize: 14, color: '#fff', fontWeight: '500' },
  totalValue: { fontSize: 36, fontWeight: 'bold', color: '#fff' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  statCard: { width: '48%', backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, borderLeftWidth: 4, alignItems: 'center' },
  statValue: { fontSize: 28, fontWeight: 'bold', color: '#1a1a1a' },
  statLabel: { fontSize: 14, color: '#666', fontWeight: '500' },
});
