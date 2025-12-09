import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { initDatabase } from './services/database';

import AnaEkran from './screens/AnaEkran';
import RaporlarEkrani from './screens/RaporlarEkrani';
import AyarlarEkrani from './screens/AyarlarEkrani';

const Tab = createBottomTabNavigator();

export default function App() {
  const [isDbReady, setIsDbReady] = useState(false);

  useEffect(() => {
    // Initialize database on app start
    initDatabase()
      .then(() => setIsDbReady(true))
      .catch(error => {
        console.error('Failed to initialize database:', error);
      });
  }, []);

  if (!isDbReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#667eea" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName;
            if (route.name === 'Ana Sayfa') {
              iconName = focused ? 'timer' : 'timer-outline';
            } else if (route.name === 'Raporlar') {
              iconName = focused ? 'stats-chart' : 'stats-chart-outline';
            } else if (route.name === 'Ayarlar') {
              iconName = focused ? 'settings' : 'settings-outline';
            }
            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: '#667eea',
          tabBarInactiveTintColor: 'gray',
        })}
      >
        <Tab.Screen name="Ana Sayfa" component={AnaEkran} options={{ headerShown: false }} />
        <Tab.Screen name="Raporlar" component={RaporlarEkrani} options={{ headerShown: false }} />
        <Tab.Screen name="Ayarlar" component={AyarlarEkrani} options={{ headerShown: false }} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}