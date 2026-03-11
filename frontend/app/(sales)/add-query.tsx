import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import api from '../../utils/api';

export default function AddQuery() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    client_brand_name: '',
    category: '',
    client_poc: '',
    client_phone: '',
    client_email: '',
    talent_requested: '',
    budget: '',
    deal_type: '',
    deliverables: '',
    notes: '',
  });

  const handleSubmit = async () => {
    // Validate: either client_brand_name or category must be provided
    if (!formData.client_brand_name && !formData.category) {
      Alert.alert('Error', 'Please provide either Client/Brand Name or Category');
      return;
    }

    // Validate required fields
    if (
      !formData.client_poc ||
      !formData.talent_requested
    ) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    // Validate at least one contact method
    if (!formData.client_phone && !formData.client_email) {
      Alert.alert('Error', 'Please provide at least Client Phone or Client Email');
      return;
    }

    setLoading(true);
    try {
      await api.post('/queries', formData);
      Alert.alert('Success', 'Query created successfully', [
        {
          text: 'OK',
          onPress: () => {
            setFormData({
              client_brand_name: '',
              category: '',
              client_poc: '',
              client_phone: '',
              client_email: '',
              talent_requested: '',
              budget: '',
              deal_type: '',
              deliverables: '',
              notes: '',
            });
            router.push('/(sales)/queries');
          },
        },
      ]);
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Failed to create query';
      Alert.alert('Error', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Add New Query</Text>
            <Text style={styles.headerSubtitle}>Fill in the required details</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Client/Brand Name</Text>
              <TextInput
                style={styles.input}
                value={formData.client_brand_name}
                onChangeText={(text) =>
                  setFormData({ ...formData, client_brand_name: text })
                }
                placeholder="Enter client or brand name"
                editable={!loading}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Category (if no brand name)</Text>
              <TextInput
                style={styles.input}
                value={formData.category}
                onChangeText={(text) =>
                  setFormData({ ...formData, category: text })
                }
                placeholder="e.g., Entertainment, Sports, Fashion"
                editable={!loading}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>
                Client POC <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={styles.input}
                value={formData.client_poc}
                onChangeText={(text) =>
                  setFormData({ ...formData, client_poc: text })
                }
                placeholder="Point of contact name"
                editable={!loading}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Client Phone Number</Text>
              <TextInput
                style={styles.input}
                value={formData.client_phone}
                onChangeText={(text) =>
                  setFormData({ ...formData, client_phone: text })
                }
                placeholder="Phone number"
                keyboardType="phone-pad"
                editable={!loading}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Client Email</Text>
              <TextInput
                style={styles.input}
                value={formData.client_email}
                onChangeText={(text) =>
                  setFormData({ ...formData, client_email: text })
                }
                placeholder="Email address"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!loading}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>
                Talent Requested <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={styles.input}
                value={formData.talent_requested}
                onChangeText={(text) =>
                  setFormData({ ...formData, talent_requested: text })
                }
                placeholder="Celebrity/Influencer name"
                editable={!loading}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Budget (Optional)</Text>
              <TextInput
                style={styles.input}
                value={formData.budget}
                onChangeText={(text) =>
                  setFormData({ ...formData, budget: text })
                }
                placeholder="e.g., 10L - 20L"
                editable={!loading}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Deal Type (Optional)</Text>
              <TextInput
                style={styles.input}
                value={formData.deal_type}
                onChangeText={(text) =>
                  setFormData({ ...formData, deal_type: text })
                }
                placeholder="e.g., Digital Post, Campaign, Event"
                editable={!loading}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Deliverables (Optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.deliverables}
                onChangeText={(text) =>
                  setFormData({ ...formData, deliverables: text })
                }
                placeholder="What needs to be delivered?"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                editable={!loading}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Notes (Optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.notes}
                onChangeText={(text) =>
                  setFormData({ ...formData, notes: text })
                }
                placeholder="Additional notes"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                editable={!loading}
              />
            </View>

            <TouchableOpacity
              style={[styles.submitButton, loading && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitButtonText}>Create Query</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  form: {
    gap: 16,
  },
  fieldContainer: {
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  required: {
    color: '#F44336',
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  textArea: {
    minHeight: 100,
  },
  submitButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});