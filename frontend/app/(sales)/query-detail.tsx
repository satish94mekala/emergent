import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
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
  client_phone: string;
  client_email: string;
  talent_requested: string;
  status: string;
  budget?: string;
  deal_type?: string;
  deliverables?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export default function QueryDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [query, setQuery] = useState<Query | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (id) {
      loadQuery();
    }
  }, [id]);

  const loadQuery = async () => {
    try {
      const response = await api.get(`/queries/${id}`);
      setQuery(response.data);
    } catch (error) {
      Alert.alert('Error', 'Failed to load query details');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (newStatus: string) => {
    setUpdating(true);
    try {
      const response = await api.put(`/queries/${id}`, { status: newStatus });
      setQuery(response.data);
      Alert.alert('Success', `Status updated to ${newStatus.replace('_', ' ').toUpperCase()}`);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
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

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
      </SafeAreaView>
    );
  }

  if (!query) return null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#007AFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Query Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.statusContainer}>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(query.status) },
            ]}
          >
            <Text style={styles.statusText}>
              {query.status.replace('_', ' ').toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          {query.client_brand_name && (
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Client/Brand Name</Text>
              <Text style={styles.fieldValue}>{query.client_brand_name}</Text>
            </View>
          )}

          {query.category && (
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Category</Text>
              <Text style={styles.fieldValue}>{query.category}</Text>
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Talent Requested</Text>
            <Text style={styles.fieldValue}>{query.talent_requested}</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Client POC</Text>
            <Text style={styles.fieldValue}>{query.client_poc}</Text>
          </View>

          {query.client_phone && (
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Client Phone</Text>
              <Text style={styles.fieldValue}>{query.client_phone}</Text>
            </View>
          )}

          {query.client_email && (
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Client Email</Text>
              <Text style={styles.fieldValue}>{query.client_email}</Text>
            </View>
          )}

          {query.budget && (
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Budget</Text>
              <Text style={styles.fieldValue}>{query.budget}</Text>
            </View>
          )}

          {query.deal_type && (
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Deal Type</Text>
              <Text style={styles.fieldValue}>{query.deal_type}</Text>
            </View>
          )}

          {query.deliverables && (
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Deliverables</Text>
              <Text style={styles.fieldValue}>{query.deliverables}</Text>
            </View>
          )}

          {query.notes && (
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Notes</Text>
              <Text style={styles.fieldValue}>{query.notes}</Text>
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Created</Text>
            <Text style={styles.fieldValue}>
              {new Date(query.created_at).toLocaleString()}
            </Text>
          </View>
        </View>

        <View style={styles.actionsCard}>
          <Text style={styles.actionsTitle}>Update Status</Text>

          {query.status === 'new' && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: '#FF9800' }]}
              onPress={() => updateStatus('ongoing')}
              disabled={updating}
            >
              {updating ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="play" size={20} color="#fff" />
                  <Text style={styles.actionButtonText}>Move to Ongoing</Text>
                </>
              )}
            </TouchableOpacity>
          )}

          {query.status === 'ongoing' && (
            <>
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#4CAF50' }]}
                onPress={() => updateStatus('closed_won')}
                disabled={updating}
              >
                {updating ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={20} color="#fff" />
                    <Text style={styles.actionButtonText}>Mark as Closed Won</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#F44336' }]}
                onPress={() => updateStatus('closed_lost')}
                disabled={updating}
              >
                {updating ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="close-circle" size={20} color="#fff" />
                    <Text style={styles.actionButtonText}>Mark as Closed Lost</Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          )}

          {query.status === 'follow_up' && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: '#FF9800' }]}
              onPress={() => updateStatus('ongoing')}
              disabled={updating}
            >
              {updating ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="refresh" size={20} color="#fff" />
                  <Text style={styles.actionButtonText}>Move Back to Ongoing</Text>
                </>
              )}
            </TouchableOpacity>
          )}

          {(query.status === 'closed_won' || query.status === 'closed_lost') && (
            <View style={styles.closedInfo}>
              <Ionicons
                name="information-circle"
                size={20}
                color="#666"
              />
              <Text style={styles.closedInfoText}>
                This query is closed and cannot be updated
              </Text>
            </View>
          )}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  scrollContent: {
    padding: 16,
  },
  statusContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  statusBadge: {
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  field: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
    fontWeight: '500',
  },
  fieldValue: {
    fontSize: 16,
    color: '#1a1a1a',
  },
  actionsCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  actionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    gap: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  closedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
  },
  closedInfoText: {
    flex: 1,
    fontSize: 14,
    color: '#666',
  },
});