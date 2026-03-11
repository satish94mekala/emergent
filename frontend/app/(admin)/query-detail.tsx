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
  exceed_poc_name?: string;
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
  const [showStatusPicker, setShowStatusPicker] = useState(false);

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
                <Text style={styles.fieldLabel}>Status</Text>
                <TouchableOpacity
                  style={styles.statusSelector}
                  onPress={() => setShowStatusPicker(!showStatusPicker)}
                >
                  <View style={[styles.statusDot, { backgroundColor: getStatusColor(editData.status || query.status) }]} />
                  <Text style={styles.statusSelectorText}>
                    {(editData.status || query.status).replace('_', ' ').toUpperCase()}
                  </Text>
                  <Ionicons name={showStatusPicker ? 'chevron-up' : 'chevron-down'} size={20} color="#666" />
                </TouchableOpacity>
                {showStatusPicker && (
                  <View style={styles.statusPickerList}>
                    {['new', 'ongoing', 'closed_won', 'closed_lost', 'follow_up'].map((s) => (
                      <TouchableOpacity
                        key={s}
                        style={[
                          styles.statusPickerItem,
                          (editData.status || query.status) === s && styles.statusPickerItemSelected,
                        ]}
                        onPress={() => {
                          setEditData({ ...editData, status: s });
                          setShowStatusPicker(false);
                        }}
                      >
                        <View style={[styles.statusDot, { backgroundColor: getStatusColor(s) }]} />
                        <Text style={[
                          styles.statusPickerItemText,
                          (editData.status || query.status) === s && styles.statusPickerItemTextSelected,
                        ]}>
                          {s.replace('_', ' ').toUpperCase()}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Client/Brand Name</Text>
                <TextInput
                  style={styles.input}
                  value={editData.client_brand_name}
                  onChangeText={(text) => setEditData({ ...editData, client_brand_name: text })}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Category</Text>
                <TextInput
                  style={styles.input}
                  value={editData.category || ''}
                  onChangeText={(text) => setEditData({ ...editData, category: text })}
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
                <Text style={styles.fieldLabel}>Client POC</Text>
                <TextInput
                  style={styles.input}
                  value={editData.client_poc}
                  onChangeText={(text) => setEditData({ ...editData, client_poc: text })}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Client Phone</Text>
                <TextInput
                  style={styles.input}
                  value={editData.client_phone || ''}
                  onChangeText={(text) => setEditData({ ...editData, client_phone: text })}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Client Email</Text>
                <TextInput
                  style={styles.input}
                  value={editData.client_email || ''}
                  onChangeText={(text) => setEditData({ ...editData, client_email: text })}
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
                <Text style={styles.fieldLabel}>Deal Type</Text>
                <TextInput
                  style={styles.input}
                  value={editData.deal_type || ''}
                  onChangeText={(text) => setEditData({ ...editData, deal_type: text })}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Deliverables</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={editData.deliverables || ''}
                  onChangeText={(text) => setEditData({ ...editData, deliverables: text })}
                  multiline
                  numberOfLines={3}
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
              {query.client_brand_name ? (
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Client/Brand Name</Text>
                  <Text style={styles.fieldValue}>{query.client_brand_name}</Text>
                </View>
              ) : null}
              {query.category ? (
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Category</Text>
                  <Text style={styles.fieldValue}>{query.category}</Text>
                </View>
              ) : null}
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Talent Requested</Text>
                <Text style={styles.fieldValue}>{query.talent_requested}</Text>
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Client POC</Text>
                <Text style={styles.fieldValue}>{query.client_poc}</Text>
              </View>
              {query.client_phone ? (
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Client Phone</Text>
                  <Text style={styles.fieldValue}>{query.client_phone}</Text>
                </View>
              ) : null}
              {query.client_email ? (
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Client Email</Text>
                  <Text style={styles.fieldValue}>{query.client_email}</Text>
                </View>
              ) : null}
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Exceed POC</Text>
                <Text style={styles.fieldValue}>{query.exceed_poc_name}</Text>
              </View>
              {query.budget ? (
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Budget</Text>
                  <Text style={styles.fieldValue}>{query.budget}</Text>
                </View>
              ) : null}
              {query.deal_type ? (
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Deal Type</Text>
                  <Text style={styles.fieldValue}>{query.deal_type}</Text>
                </View>
              ) : null}
              {query.deliverables ? (
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Deliverables</Text>
                  <Text style={styles.fieldValue}>{query.deliverables}</Text>
                </View>
              ) : null}
              {query.notes ? (
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Notes</Text>
                  <Text style={styles.fieldValue}>{query.notes}</Text>
                </View>
              ) : null}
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
                <Ionicons name="information-circle" size={20} color="#666" />
                <Text style={styles.closedInfoText}>
                  This query is closed. Use Edit mode to change status.
                </Text>
              </View>
            )}

            <View style={styles.divider} />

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
  statusSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusSelectorText: {
    fontSize: 14,
    color: '#1a1a1a',
    flex: 1,
    fontWeight: '500',
  },
  statusPickerList: {
    marginTop: 8,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  statusPickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  statusPickerItemSelected: {
    backgroundColor: '#E3F2FD',
  },
  statusPickerItemText: {
    fontSize: 14,
    color: '#1a1a1a',
  },
  statusPickerItemTextSelected: {
    color: '#007AFF',
    fontWeight: '600',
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
    marginBottom: 12,
  },
  closedInfoText: {
    flex: 1,
    fontSize: 14,
    color: '#666',
  },
  divider: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: 12,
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