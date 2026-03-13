import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';

export default function TeamLeadProfile() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.avatarContainer}>
          <Ionicons name="person-circle" size={80} color="#FF9800" />
        </View>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>TEAM LEAD</Text>
        </View>
        {user?.team_name && <Text style={styles.teamText}>{user.team_name}</Text>}

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out" size={20} color="#fff" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 24, alignItems: 'center' },
  avatarContainer: { marginBottom: 16 },
  name: { fontSize: 24, fontWeight: 'bold', color: '#1a1a1a' },
  email: { fontSize: 16, color: '#666', marginTop: 4 },
  badge: { backgroundColor: '#FF9800', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 16, marginTop: 12 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  teamText: { fontSize: 16, color: '#FF9800', fontWeight: '500', marginTop: 8 },
  logoutButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F44336', paddingHorizontal: 32, paddingVertical: 14, borderRadius: 12, marginTop: 40, gap: 8 },
  logoutText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
