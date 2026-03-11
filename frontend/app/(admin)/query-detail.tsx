import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';

interface Query {
  id: string;
  brand_name: string;
  poc_name: string;
  poc_contact: string;
  talent_requested: string;
  status: string;
  budget?: string;
  deal_type?: string;
  notes?: string;
  sales_poc_name?: string;
  created_at: string;
  updated_at: string;
}

export default function AdminQueryDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [query, setQuery] = useState<Query | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState<any>({});

  useEffect(() => {
    if (id) {
      loadQuery();
    }
  }, [id]);

  const loadQuery = async () => {
    try {
      const response = await api.get(`/queries/${id}`);
      setQuery(response.data);
      setEditData(response.data);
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

  const saveChanges = async () => {
    setUpdating(true);
    try {
      const response = await api.put(`/queries/${id}`, editData);
      setQuery(response.data);
      setEditMode(false);
      Alert.alert('Success', 'Query updated successfully');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to update query');
    } finally {
      setUpdating(false);
    }
  };

  const deleteQuery = () => {
    Alert.alert(
      'Delete Query',
      'Are you sure you want to delete this query? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/queries/${id}`);
              Alert.alert('Success', 'Query deleted successfully', [
                { text: 'OK', onPress: () => router.back() },
              ]);
            } catch (error: any) {
              Alert.alert('Error', error.response?.data?.detail || 'Failed to delete query');
            }
          },
        },
      ]
    );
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
        <TouchableOpacity onPress={() => setEditMode(!editMode)} style={styles.editButton}>
          <Ionicons name={editMode ? 'close' : 'pencil'} size={24} color="#007AFF" />
        </TouchableOpacity>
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
          {editMode ? (
            <>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Brand Name</Text>
                <TextInput
                  style={styles.input}
                  value={editData.brand_name}
                  onChangeText={(text) => setEditData({ ...editData, brand_name: text })}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Talent Requested</Text>
                <TextInput
                  style={styles.input}
                  value={editData.talent_requested}
                  onChangeText={(text) => setEditData({ ...editData, talent_requested: text })}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>POC Name</Text>
                <TextInput
                  style={styles.input}
                  value={editData.poc_name}
                  onChangeText={(text) => setEditData({ ...editData, poc_name: text })}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>POC Contact</Text>
                <TextInput
                  style={styles.input}
                  value={editData.poc_contact}
                  onChangeText={(text) => setEditData({ ...editData, poc_contact: text })}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Budget</Text>
                <TextInput
                  style={styles.input}
                  value={editData.budget || ''}
                  onChangeText={(text) => setEditData({ ...editData, budget: text })}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Notes</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={editData.notes || ''}
                  onChangeText={(text) => setEditData({ ...editData, notes: text })}
                  multiline
                  numberOfLines={4}
                />
              </View>
              <TouchableOpacity style={styles.saveButton} onPress={saveChanges} disabled={updating}>
                {updating ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveButtonText}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Brand Name</Text>
                <Text style={styles.fieldValue}>{query.brand_name}</Text>
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Talent Requested</Text>
                <Text style={styles.fieldValue}>{query.talent_requested}</Text>
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>POC Name</Text>
                <Text style={styles.fieldValue}>{query.poc_name}</Text>
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>POC Contact</Text>
                <Text style={styles.fieldValue}>{query.poc_contact}</Text>
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Sales POC</Text>
                <Text style={styles.fieldValue}>{query.sales_poc_name}</Text>
              </View>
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
            </>
          )}
        </View>

        {!editMode && (
          <View style={styles.actionsCard}>
            <TouchableOpacity style={styles.deleteButton} onPress={deleteQuery}>
              <Ionicons name="trash" size={20} color="#fff" />
              <Text style={styles.deleteButtonText}>Delete Query</Text>
            </TouchableOpacity>
          </View>
        )}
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
  editButton: {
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
  input: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  actionsCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F44336',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
