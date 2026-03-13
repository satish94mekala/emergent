import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';

const ROLES = [
  { value: 'sales', label: 'Sales' },
  { value: 'team_lead', label: 'Team Lead' },
  { value: 'admin', label: 'Admin' },
];

const TEAMS = [
  "Servicing Team", "Edgar's Team", "Mansi's Team",
  "Dhruv Thakkar's Team", "Harshil's Team", "Dinesh's Team",
];

export default function UserForm() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const isEdit = !!id;

  const [loading, setLoading] = useState(false);
  const [teamLeads, setTeamLeads] = useState<any[]>([]);
  const [showRolePicker, setShowRolePicker] = useState(false);
  const [showTeamPicker, setShowTeamPicker] = useState(false);
  const [showTeamLeadPicker, setShowTeamLeadPicker] = useState(false);
  const [showStatusPicker, setShowStatusPicker] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'sales',
    active: true,
    team_name: '' as string,
    team_lead_user_id: '' as string,
  });

  useEffect(() => {
    loadTeamLeads();
    if (isEdit) loadUser();
  }, [id]);

  const loadTeamLeads = async () => {
    try {
      const res = await api.get('/team-leads');
      setTeamLeads(res.data);
    } catch (error) {
      console.error('Failed to load team leads:', error);
    }
  };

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
          team_name: user.team_name || '',
          team_lead_user_id: user.team_lead_user_id || '',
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
        const updateData: any = {
          name: formData.name,
          email: formData.email,
          role: formData.role,
          active: formData.active,
          team_name: formData.team_name || null,
          team_lead_user_id: formData.team_lead_user_id || null,
        };
        await api.put(`/users/${id}`, updateData);
        Alert.alert('Success', 'User updated successfully', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      } else {
        await api.post('/users', {
          ...formData,
          team_name: formData.team_name || null,
          team_lead_user_id: formData.team_lead_user_id || null,
        });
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

  const roleLabel = ROLES.find(r => r.value === formData.role)?.label || 'Sales';
  const teamLeadName = teamLeads.find(tl => tl.id === formData.team_lead_user_id)?.name || 'Select Team Lead';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#007AFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{isEdit ? 'Edit User' : 'New User'}</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.form}>
            {/* Name */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Name <Text style={styles.required}>*</Text></Text>
              <TextInput style={styles.input} value={formData.name} onChangeText={t => setFormData({...formData, name: t})} placeholder="Full name" editable={!loading} />
            </View>

            {/* Email */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Email <Text style={styles.required}>*</Text></Text>
              <TextInput style={styles.input} value={formData.email} onChangeText={t => setFormData({...formData, email: t})} placeholder="email@example.com" keyboardType="email-address" autoCapitalize="none" editable={!loading} />
            </View>

            {/* Password */}
            {!isEdit && (
              <View style={styles.fieldContainer}>
                <Text style={styles.label}>Password <Text style={styles.required}>*</Text></Text>
                <TextInput style={styles.input} value={formData.password} onChangeText={t => setFormData({...formData, password: t})} placeholder="Minimum 6 characters" secureTextEntry editable={!loading} />
              </View>
            )}

            {/* Role */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Role <Text style={styles.required}>*</Text></Text>
              <TouchableOpacity style={styles.selector} onPress={() => { setShowRolePicker(!showRolePicker); setShowTeamPicker(false); setShowTeamLeadPicker(false); setShowStatusPicker(false); }}>
                <Text style={styles.selectorText}>{roleLabel}</Text>
                <Ionicons name={showRolePicker ? 'chevron-up' : 'chevron-down'} size={20} color="#666" />
              </TouchableOpacity>
              {showRolePicker && (
                <View style={styles.pickerList}>
                  {ROLES.map(r => (
                    <TouchableOpacity key={r.value} style={[styles.pickerItem, formData.role === r.value && styles.pickerItemSelected]} onPress={() => { setFormData({...formData, role: r.value}); setShowRolePicker(false); }}>
                      <Text style={[styles.pickerItemText, formData.role === r.value && styles.pickerItemTextSelected]}>{r.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Team Name */}
            {formData.role !== 'admin' && (
              <View style={styles.fieldContainer}>
                <Text style={styles.label}>Team</Text>
                <TouchableOpacity style={styles.selector} onPress={() => { setShowTeamPicker(!showTeamPicker); setShowRolePicker(false); setShowTeamLeadPicker(false); setShowStatusPicker(false); }}>
                  <Text style={styles.selectorText}>{formData.team_name || 'Select Team'}</Text>
                  <Ionicons name={showTeamPicker ? 'chevron-up' : 'chevron-down'} size={20} color="#666" />
                </TouchableOpacity>
                {showTeamPicker && (
                  <View style={styles.pickerList}>
                    <TouchableOpacity style={[styles.pickerItem, !formData.team_name && styles.pickerItemSelected]} onPress={() => { setFormData({...formData, team_name: ''}); setShowTeamPicker(false); }}>
                      <Text style={[styles.pickerItemText, !formData.team_name && styles.pickerItemTextSelected]}>None</Text>
                    </TouchableOpacity>
                    {TEAMS.map(t => (
                      <TouchableOpacity key={t} style={[styles.pickerItem, formData.team_name === t && styles.pickerItemSelected]} onPress={() => { setFormData({...formData, team_name: t}); setShowTeamPicker(false); }}>
                        <Text style={[styles.pickerItemText, formData.team_name === t && styles.pickerItemTextSelected]}>{t}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* Team Lead */}
            {formData.role !== 'admin' && (
              <View style={styles.fieldContainer}>
                <Text style={styles.label}>Team Lead</Text>
                <TouchableOpacity style={styles.selector} onPress={() => { setShowTeamLeadPicker(!showTeamLeadPicker); setShowRolePicker(false); setShowTeamPicker(false); setShowStatusPicker(false); }}>
                  <Text style={styles.selectorText}>{formData.team_lead_user_id ? teamLeadName : 'Select Team Lead'}</Text>
                  <Ionicons name={showTeamLeadPicker ? 'chevron-up' : 'chevron-down'} size={20} color="#666" />
                </TouchableOpacity>
                {showTeamLeadPicker && (
                  <View style={styles.pickerList}>
                    <TouchableOpacity style={[styles.pickerItem, !formData.team_lead_user_id && styles.pickerItemSelected]} onPress={() => { setFormData({...formData, team_lead_user_id: ''}); setShowTeamLeadPicker(false); }}>
                      <Text style={[styles.pickerItemText, !formData.team_lead_user_id && styles.pickerItemTextSelected]}>None</Text>
                    </TouchableOpacity>
                    {teamLeads.map(tl => (
                      <TouchableOpacity key={tl.id} style={[styles.pickerItem, formData.team_lead_user_id === tl.id && styles.pickerItemSelected]} onPress={() => { setFormData({...formData, team_lead_user_id: tl.id}); setShowTeamLeadPicker(false); }}>
                        <Text style={[styles.pickerItemText, formData.team_lead_user_id === tl.id && styles.pickerItemTextSelected]}>{tl.name}</Text>
                        <Text style={styles.pickerSubtext}>{tl.team_name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* Status */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Status</Text>
              <TouchableOpacity style={styles.selector} onPress={() => { setShowStatusPicker(!showStatusPicker); setShowRolePicker(false); setShowTeamPicker(false); setShowTeamLeadPicker(false); }}>
                <Text style={styles.selectorText}>{formData.active ? 'Active' : 'Inactive'}</Text>
                <Ionicons name={showStatusPicker ? 'chevron-up' : 'chevron-down'} size={20} color="#666" />
              </TouchableOpacity>
              {showStatusPicker && (
                <View style={styles.pickerList}>
                  <TouchableOpacity style={[styles.pickerItem, formData.active && styles.pickerItemSelected]} onPress={() => { setFormData({...formData, active: true}); setShowStatusPicker(false); }}>
                    <Text style={[styles.pickerItemText, formData.active && styles.pickerItemTextSelected]}>Active</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.pickerItem, !formData.active && styles.pickerItemSelected]} onPress={() => { setFormData({...formData, active: false}); setShowStatusPicker(false); }}>
                    <Text style={[styles.pickerItemText, !formData.active && styles.pickerItemTextSelected]}>Inactive</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Submit */}
            <TouchableOpacity style={[styles.submitButton, loading && styles.submitButtonDisabled]} onPress={handleSubmit} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitButtonText}>{isEdit ? 'Update User' : 'Create User'}</Text>}
            </TouchableOpacity>

            {isEdit && <Text style={styles.hint}>To reset password, use the key icon from the users list</Text>}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  keyboardView: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  backButton: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1a1a1a' },
  scrollContent: { padding: 16 },
  form: { gap: 16 },
  fieldContainer: { marginBottom: 4 },
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 },
  required: { color: '#F44336' },
  input: { backgroundColor: '#fff', borderRadius: 12, padding: 16, fontSize: 16, borderWidth: 1, borderColor: '#e0e0e0' },
  selector: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#e0e0e0' },
  selectorText: { fontSize: 16, color: '#1a1a1a', flex: 1 },
  pickerList: { marginTop: 8, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#e0e0e0', overflow: 'hidden' },
  pickerItem: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  pickerItemSelected: { backgroundColor: '#E3F2FD' },
  pickerItemText: { fontSize: 16, color: '#1a1a1a' },
  pickerItemTextSelected: { color: '#007AFF', fontWeight: '600' },
  pickerSubtext: { fontSize: 12, color: '#999', marginTop: 2 },
  submitButton: { backgroundColor: '#007AFF', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 16 },
  submitButtonDisabled: { opacity: 0.6 },
  submitButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  hint: { fontSize: 12, color: '#666', textAlign: 'center', marginTop: 8 },
});
