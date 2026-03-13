import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';

function getStatusColor(s: string) {
  const colors: any = { new: '#2196F3', ongoing: '#FF9800', closed_won: '#4CAF50', closed_lost: '#F44336', follow_up: '#9C27B0' };
  return colors[s] || '#999';
}

export default function TeamLeadQueryDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [query, setQuery] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/queries/${id}`);
        setQuery(res.data);
      } catch (error) {
        Alert.alert('Error', 'Failed to load query');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const updateStatus = async (newStatus: string) => {
    setUpdating(true);
    try {
      const res = await api.put(`/queries/${id}`, { status: newStatus });
      setQuery(res.data);
      Alert.alert('Success', `Status updated to ${newStatus.replace('_', ' ').toUpperCase()}`);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to update');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <SafeAreaView style={styles.container}><ActivityIndicator size="large" color="#FF9800" style={{ marginTop: 50 }} /></SafeAreaView>;
  if (!query) return <SafeAreaView style={styles.container}><Text style={styles.errorText}>Query not found</Text></SafeAreaView>;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Query Details</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.statusContainer}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(query.status) }]}>
            <Text style={styles.statusText}>{query.status.replace('_', ' ').toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Field label="Client/Brand Name" value={query.client_brand_name} />
          {query.category ? <Field label="Category" value={query.category} /> : null}
          <Field label="Talent Requested" value={query.talent_requested} />
          <Field label="Client POC" value={query.client_poc} />
          {query.client_phone ? <Field label="Client Phone" value={query.client_phone} /> : null}
          {query.client_email ? <Field label="Client Email" value={query.client_email} /> : null}
          <Field label="Exceed POC" value={query.exceed_poc_name} />
          {query.budget ? <Field label="Budget" value={query.budget} /> : null}
          {query.deal_type ? <Field label="Deal Type" value={query.deal_type} /> : null}
          {query.deliverables ? <Field label="Deliverables" value={query.deliverables} /> : null}
          {query.notes ? <Field label="Notes" value={query.notes} /> : null}
          <Field label="Created" value={new Date(query.created_at).toLocaleString()} />
        </View>

        <View style={styles.actionsCard}>
          <Text style={styles.actionsTitle}>Update Status</Text>
          {query.status === 'new' && (
            <StatusButton label="Move to Ongoing" color="#FF9800" icon="play" onPress={() => updateStatus('ongoing')} updating={updating} />
          )}
          {query.status === 'ongoing' && (
            <>
              <StatusButton label="Mark as Closed Won" color="#4CAF50" icon="checkmark-circle" onPress={() => updateStatus('closed_won')} updating={updating} />
              <StatusButton label="Mark as Closed Lost" color="#F44336" icon="close-circle" onPress={() => updateStatus('closed_lost')} updating={updating} />
            </>
          )}
          {query.status === 'follow_up' && (
            <StatusButton label="Move Back to Ongoing" color="#FF9800" icon="refresh" onPress={() => updateStatus('ongoing')} updating={updating} />
          )}
          {(query.status === 'closed_won' || query.status === 'closed_lost') && (
            <View style={styles.closedInfo}>
              <Ionicons name="information-circle" size={20} color="#666" />
              <Text style={styles.closedInfoText}>This query is closed.</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
  );
}

function StatusButton({ label, color, icon, onPress, updating }: any) {
  return (
    <TouchableOpacity style={[styles.actionButton, { backgroundColor: color }]} onPress={onPress} disabled={updating}>
      {updating ? <ActivityIndicator color="#fff" /> : (
        <><Ionicons name={icon} size={20} color="#fff" /><Text style={styles.actionButtonText}>{label}</Text></>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  backButton: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1a1a1a' },
  scrollContent: { padding: 16 },
  statusContainer: { alignItems: 'center', marginBottom: 16 },
  statusBadge: { paddingHorizontal: 24, paddingVertical: 8, borderRadius: 20 },
  statusText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16 },
  field: { marginBottom: 16 },
  fieldLabel: { fontSize: 12, color: '#666', marginBottom: 4, fontWeight: '500' },
  fieldValue: { fontSize: 16, color: '#1a1a1a' },
  actionsCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16 },
  actionsTitle: { fontSize: 18, fontWeight: 'bold', color: '#1a1a1a', marginBottom: 16 },
  actionButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16, borderRadius: 12, marginBottom: 12, gap: 8 },
  actionButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  closedInfo: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, backgroundColor: '#f5f5f5', borderRadius: 12 },
  closedInfoText: { flex: 1, fontSize: 14, color: '#666' },
  errorText: { textAlign: 'center', color: '#999', marginTop: 50, fontSize: 16 },
});
