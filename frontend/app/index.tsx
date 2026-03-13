import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';

export default function Index() {
  const { isAuthenticated, user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (isAuthenticated && user) {
        if (user.role === 'admin') {
          router.replace('/(admin)/dashboard');
        } else if (user.role === 'team_lead') {
          router.replace('/(team_lead)/dashboard');
        } else {
          router.replace('/(sales)/dashboard');
        }
      } else {
        router.replace('/(auth)/login');
      }
    }
  }, [loading, isAuthenticated, user]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#007AFF" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
});
