import { Stack } from 'expo-router';
import { useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../src/auth';
import { useColors } from '../src/theme';

 function Navigation() { const c = useColors(); return <Stack screenOptions={{ headerStyle: { backgroundColor: c.background }, headerTintColor: c.foreground, contentStyle: { backgroundColor: c.background }, headerBackTitle: 'Geri' }}><Stack.Screen name="(tabs)" options={{ headerShown: false }} /><Stack.Screen name="ilan/[id]" options={{ title: 'İlan detayı' }} /><Stack.Screen name="ilan/yeni" options={{ title: 'İlan ver' }} /><Stack.Screen name="ilan/yonet/[id]" options={{ title: 'İlan yönetimi' }} /><Stack.Screen name="bildirimler" options={{ title: 'Bildirimler' }} /><Stack.Screen name="degerlendirmelerim" options={{ title: 'Değerlendirmelerim' }} /><Stack.Screen name="profil" options={{ title: 'Profilim' }} /><Stack.Screen name="kimlik" options={{ title: 'Kimlik belgeleri' }} /><Stack.Screen name="hesap-silme" options={{ title: 'Hesap silme' }} /><Stack.Screen name="hak-paketleri" options={{ title: 'İlan alma hakkı' }} /><Stack.Screen name="odeme-sonuc" options={{ title: 'Ödeme durumu' }} /><Stack.Screen name="giris" options={{ title: 'Giriş / Üyelik' }} /></Stack>; }
export default function Root() { const scheme = useColorScheme(); return <AuthProvider><StatusBar style={scheme === 'dark' ? 'light' : 'dark'} /><Navigation /></AuthProvider>; }
