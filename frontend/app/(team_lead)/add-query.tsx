import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import api from '../../utils/api';

export default function TeamLeadAddQuery() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    client_brand_name: '', client_poc: '', client_phone: '', client_email: '',
    talent_requested: '', category: '', budget: '', deal_type: '', deliverables: '', notes: '',
  });

  const handleSubmit = async () => {
    if (!form.client_brand_name.trim() || !form.client_poc.trim() || !form.talent_requested.trim()) {
      Alert.alert('Error', 'Client/Brand Name, Client POC, and Talent Requested are required');
      return;
    }
    setLoading(true);
    try {
      await api.post('/queries', form);
      Alert.alert('Success', 'Query created successfully');
      setForm({ client_brand_name: '', client_poc: '', client_phone: '', client_email: '', talent_requested: '', category: '', budget: '', deal_type: '', deliverables: '', notes: '' });
      router.push('/(team_lead)/queries');
    } catch (error: any) {
      const detail = error.response?.data?.detail || 'Failed to create query';
      Alert.alert('Error', detail);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Text style={styles.title}>New Query</Text>
          <FormField label="Client/Brand Name *" value={form.client_brand_name} onChangeText={(t: string) => setForm({ ...form, client_brand_name: t })} />
          <FormField label="Category" value={form.category} onChangeText={(t: string) => setForm({ ...form, category: t })} />
          <FormField label="Client POC *" value={form.client_poc} onChangeText={(t: string) => setForm({ ...form, client_poc: t })} />
          <FormField label="Client Phone" value={form.client_phone} onChangeText={(t: string) => setForm({ ...form, client_phone: t })} keyboardType="phone-pad" />
          <FormField label="Client Email" value={form.client_email} onChangeText={(t: string) => setForm({ ...form, client_email: t })} keyboardType="email-address" />
          <FormField label="Talent Requested *" value={form.talent_requested} onChangeText={(t: string) => setForm({ ...form, talent_requested: t })} />
          <FormField label="Budget" value={form.budget} onChangeText={(t: string) => setForm({ ...form, budget: t })} />
          <FormField label="Deal Type" value={form.deal_type} onChangeText={(t: string) => setForm({ ...form, deal_type: t })} />
          <FormField label="Deliverables" value={form.deliverables} onChangeText={(t: string) => setForm({ ...form, deliverables: t })} multiline />
          <FormField label="Notes" value={form.notes} onChangeText={(t: string) => setForm({ ...form, notes: t })} multiline />

          <TouchableOpacity style={styles.submitButton} onPress={handleSubmit} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitButtonText}>Create Query</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function FormField({ label, value, onChangeText, multiline, keyboardType }: any) {
  return (
    <View style={styles.fieldContainer}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.textArea]}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
        keyboardType={keyboardType}
        autoCapitalize="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollContent: { padding: 16 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1a1a1a', marginBottom: 24 },
  fieldContainer: { marginBottom: 16 },
  fieldLabel: { fontSize: 14, color: '#666', marginBottom: 6, fontWeight: '500' },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 14, fontSize: 16, borderWidth: 1, borderColor: '#e0e0e0' },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  submitButton: { backgroundColor: '#FF9800', borderRadius: 12, padding: 18, alignItems: 'center', marginTop: 8 },
  submitButtonText: { color: '#fff', fontSize: 18, fontWeight: '600' },
});
