import React, { useEffect, useState } from 'react';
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
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';

export default function UserForm() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const isEdit = !!id;
  
  const [loading, setLoading] = useState(false);
  const [showRolePicker, setShowRolePicker] = useState(false);
  const [showStatusPicker, setShowStatusPicker] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'sales',
    active: true,
  });

  useEffect(() => {
    if (isEdit) {
      loadUser();
    }
  }, [id]);

  const loadUser = async () => {
    try {
      const response = await api.get('/users');
      const user = response.data.find((u: any) => u.id === id);
      if (user) {
        setFormData({
          name: user.name,
          email: user.email,
          password: '',
          role: user.role,
          active: user.active,
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load user details');
      router.back();
    }
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.email) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    if (!isEdit && !formData.password) {
      Alert.alert('Error', 'Password is required for new users');
      return;
    }

    setLoading(true);
    try {
      if (isEdit) {
        await api.put(`/users/${id}`, {
          name: formData.name,
          email: formData.email,
          role: formData.role,
          active: formData.active,
        });
        Alert.alert('Success', 'User updated successfully', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      } else {
        await api.post('/users', formData);
        Alert.alert('Success', 'User created successfully', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to save user');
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
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#007AFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{isEdit ? 'Edit User' : 'New User'}</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.form}>
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>
                Name <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={styles.input}
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                placeholder="Full name"
                editable={!loading}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>
                Email <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={styles.input}
                value={formData.email}
                onChangeText={(text) => setFormData({ ...formData, email: text })}
                placeholder="email@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!loading}
              />
            </View>

            {!isEdit && (
              <View style={styles.fieldContainer}>
                <Text style={styles.label}>
                  Password <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  value={formData.password}
                  onChangeText={(text) => setFormData({ ...formData, password: text })}
                  placeholder="Minimum 6 characters"
                  secureTextEntry
                  editable={!loading}
                />
              </View>
            )}

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>
                Role <Text style={styles.required}>*</Text>
              </Text>
              <TouchableOpacity
                style={styles.selector}
                onPress={() => setShowRolePicker(!showRolePicker)}
              >
                <Text style={styles.selectorText}>
                  {formData.role === 'admin' ? 'Admin' : 'Sales'}
                </Text>
                <Ionicons
                  name={showRolePicker ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color="#666"
                />
              </TouchableOpacity>
              
              {showRolePicker && (
                <View style={styles.pickerList}>
                  <TouchableOpacity
                    style={[
                      styles.pickerItem,
                      formData.role === 'sales' && styles.pickerItemSelected,
                    ]}
                    onPress={() => {
                      setFormData({ ...formData, role: 'sales' });
                      setShowRolePicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        formData.role === 'sales' && styles.pickerItemTextSelected,
                      ]}
                    >
                      Sales
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.pickerItem,
                      formData.role === 'admin' && styles.pickerItemSelected,
                    ]}
                    onPress={() => {
                      setFormData({ ...formData, role: 'admin' });
                      setShowRolePicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        formData.role === 'admin' && styles.pickerItemTextSelected,
                      ]}
                    >
                      Admin
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Status</Text>
              <TouchableOpacity
                style={styles.selector}
                onPress={() => setShowStatusPicker(!showStatusPicker)}
              >
                <Text style={styles.selectorText}>
                  {formData.active ? 'Active' : 'Inactive'}
                </Text>
                <Ionicons
                  name={showStatusPicker ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color="#666"
                />
              </TouchableOpacity>
              
              {showStatusPicker && (
                <View style={styles.pickerList}>
                  <TouchableOpacity
                    style={[
                      styles.pickerItem,
                      formData.active === true && styles.pickerItemSelected,
                    ]}
                    onPress={() => {
                      setFormData({ ...formData, active: true });
                      setShowStatusPicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        formData.active === true && styles.pickerItemTextSelected,
                      ]}
                    >
                      Active
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.pickerItem,
                      formData.active === false && styles.pickerItemSelected,
                    ]}
                    onPress={() => {
                      setFormData({ ...formData, active: false });
                      setShowStatusPicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        formData.active === false && styles.pickerItemTextSelected,
                      ]}
                    >
                      Inactive
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <TouchableOpacity
              style={[styles.submitButton, loading && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitButtonText}>
                  {isEdit ? 'Update User' : 'Create User'}
                </Text>
              )}
            </TouchableOpacity>

            {isEdit && (
              <Text style={styles.hint}>
                To reset password, use the key icon from the users list
              </Text>
            )}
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
  selector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  selectorText: {
    fontSize: 16,
    color: '#1a1a1a',
    flex: 1,
  },
  pickerList: {
    marginTop: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    overflow: 'hidden',
  },
  pickerItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  pickerItemSelected: {
    backgroundColor: '#E3F2FD',
  },
  pickerItemText: {
    fontSize: 16,
    color: '#1a1a1a',
  },
  pickerItemTextSelected: {
    color: '#007AFF',
    fontWeight: '600',
  },
  pickerContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    overflow: 'hidden',
  },
  picker: {
    height: 50,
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
  hint: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
});
