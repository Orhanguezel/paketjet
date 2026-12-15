import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Listing } from '@paketjet/mobile-client';
import { useColors } from './theme';
import { vehicleNames } from './listingLabels';

export function ListingCard({ listing }: { listing: Listing }) { const c = useColors(); const date = new Date(listing.departure_date); return <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/ilan/[id]', params: { id: listing.slug || listing.id } })} style={{ padding: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, gap: 9 }}><Text style={{ color: c.brand, fontWeight: '800', fontSize: 17 }}>{listing.from_city} → {listing.to_city}</Text><Text style={{ color: c.foreground, fontWeight: '600', fontSize: 15 }}>{listing.title || 'Taşıyıcı ilanı'}</Text><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.muted }}>{Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('tr-TR')}</Text><Text style={{ color: c.muted }}>{vehicleNames[listing.vehicle_type] || listing.vehicle_type}</Text></View><Text style={{ color: c.brand, fontWeight: '700' }}>İlanı incele →</Text></Pressable>; }
