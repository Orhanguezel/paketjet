import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../../src/theme';

export default function Layout() { const c = useColors(); return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.brand, tabBarInactiveTintColor: c.muted, tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.border, minHeight: 62 } }}>
  <Tabs.Screen name="index" options={{ title: 'Ana sayfa', tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" color={color} size={size} /> }} />
  <Tabs.Screen name="ilanlar" options={{ title: 'İlanlar', tabBarIcon: ({ color, size }) => <Ionicons name="search-outline" color={color} size={size} /> }} />
  <Tabs.Screen name="ilanlarim" options={{ title: 'İlanlarım', tabBarIcon: ({ color, size }) => <Ionicons name="cube-outline" color={color} size={size} /> }} />
  <Tabs.Screen name="satinaldiklarim" options={{ title: 'Aldıklarım', tabBarIcon: ({ color, size }) => <Ionicons name="receipt-outline" color={color} size={size} /> }} />
  <Tabs.Screen name="hesap" options={{ title: 'Hesap', tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" color={color} size={size} /> }} />
</Tabs>; }
