import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Location } from '@paketjet/mobile-client';
import { api } from './api';
import { Input } from './ui';
import { useColors } from './theme';

export function AddressInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string, location?: Location) => void }) {
  const c = useColors(); const [items, setItems] = useState<Location[]>([]); const [message, setMessage] = useState(''); const selected = useRef('');
  useEffect(() => { if (value.trim().length < 3 || selected.current === value) { setItems([]); return; } let active = true; const timer = setTimeout(() => { void api.locations(value.trim()).then(result => { if (active) { setItems(result.data); setMessage(result.data.length ? '' : 'Adres bulunamadı; yazarak devam edebilirsin.'); } }).catch(() => { if (active) { setItems([]); setMessage('Öneriler alınamadı; yazarak devam edebilirsin.'); } }); }, 500); return () => { active = false; clearTimeout(timer); }; }, [value]);
  return <View style={{ gap: 7 }}><Input label={label} value={value} onChangeText={text => { selected.current = ''; onChange(text); }} placeholder="Köy, mahalle veya adres" />{items.map(item => <Pressable key={item.id || item.label} accessibilityRole="button" onPress={() => { selected.current = item.label; onChange(item.label, item); setItems([]); setMessage(''); }} style={{ backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: 10, padding: 12 }}><Text style={{ color: c.foreground }}>{item.label}</Text></Pressable>)}{message && value.length >= 3 ? <Text style={{ color: c.muted, fontSize: 12 }}>{message}</Text> : null}</View>;
}
