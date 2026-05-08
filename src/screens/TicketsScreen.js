import React from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity, 
  Dimensions, SafeAreaView 
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const THEME = {
  bg: '#0f0c29',
  card: 'rgba(255, 255, 255, 0.05)',
  border: 'rgba(255, 255, 255, 0.1)',
  accent: '#a29bfe',
  statusColors: {
    'YENİ': '#6366f1',
    'ONAY BEKLİYOR': '#f1c40f',
    'ÇÖZÜLDÜ': '#2ecc71',
    'İŞLEMDE': '#e67e22'
  },
  priorityColors: {
    'Düşük': '#2ecc71',
    'Orta': '#f1c40f',
    'Yüksek': '#e67e22',
    'Kritik': '#e74c3c'
  }
};

// Webdeki görsellerinden aldığım örnek veriler
const TICKETS = [
  { id: '#443589', title: 'Yeni Donanım Talebi', date: '08.01.2026', priority: 'Kritik', creator: 'mustafa', assigned: 'Atanmadı', status: 'YENİ' },
  { id: '#451202', title: 'Eğitim Talebi', date: '09.01.2026', priority: 'Düşük', creator: 'mustafa', assigned: 'Alsu Serkan Admin', status: 'YENİ' },
  { id: '#442101', title: 'Diğer/Genel Destek', date: '09.01.2026', priority: 'Kritik', creator: 'mustafa', assigned: 'mustafa yalçın', status: 'İŞLEMDE' },
  { id: '#442301', title: 'Telefon/İletişim', date: '09.01.2026', priority: 'Düşük', creator: 'mustafa', assigned: 'Henüz Atanmadı', status: 'ONAY BEKLİYOR' },
  { id: '#452203', title: 'Hesap/Şifre İşlemleri', date: '09.01.2026', priority: 'Yüksek', creator: 'mustafa', assigned: 'Henüz Atanmadı', status: 'ONAY BEKLİYOR' },
  { id: '#460012', title: 'Ağ/Erişim Sorunu', date: '09.01.2026', priority: 'Düşük', creator: 'mustafa', assigned: 'Alsu Serkan Admin', status: 'ÇÖZÜLDÜ' },
];

const TicketCard = ({ item }) => (
  <TouchableOpacity style={styles.card} activeOpacity={0.8}>
    {/* Kart Üst Bilgisi: ID ve Durum Rozeti */}
    <View style={styles.cardHeader}>
      <Text style={styles.ticketId}>{item.id}</Text>
      <View style={[styles.statusBadge, { backgroundColor: THEME.statusColors[item.status] + '20' }]}>
        <Text style={[styles.statusText, { color: THEME.statusColors[item.status] }]}>{item.status}</Text>
      </View>
    </View>

    {/* Talep Başlığı */}
    <Text style={styles.ticketTitle} numberOfLines={2}>{item.title}</Text>

    {/* Detay Bilgileri Grid */}
    <View style={styles.detailsGrid}>
      <View style={styles.detailRow}>
        <MaterialCommunityIcons name="calendar-month-outline" size={14} color="rgba(255,255,255,0.4)" />
        <Text style={styles.detailText}>{item.date}</Text>
        <View style={[styles.priorityDot, { backgroundColor: THEME.priorityColors[item.priority] }]} />
        <Text style={styles.detailText}>{item.priority}</Text>
      </View>

      <View style={styles.detailRow}>
        <MaterialCommunityIcons name="account-outline" size={14} color="rgba(255,255,255,0.4)" />
        <Text style={styles.detailLabel}>Oluşturan:</Text>
        <Text style={styles.detailValue}>{item.creator}</Text>
      </View>

      <View style={styles.detailRow}>
        <MaterialCommunityIcons name="account-cog-outline" size={14} color="rgba(255,255,255,0.4)" />
        <Text style={styles.detailLabel}>Atanan:</Text>
        <Text style={[styles.detailValue, item.assigned === 'Atanmadı' && { color: '#e74c3c' }]}>
          {item.assigned}
        </Text>
      </View>
    </View>
  </TouchableOpacity>
);

export default function TicketsScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.headerArea}>
        <Text style={styles.headerTitle}>Talepler</Text>
        <Text style={styles.headerSub}>Sistemdeki aktif taleplerin genel görünümü</Text>
      </View>
      
      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.listContainer}
      >
        <View style={styles.ticketGrid}>
          {TICKETS.map((ticket, index) => (
            <TicketCard key={index} item={ticket} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerArea: { paddingHorizontal: 20, paddingVertical: 15 },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  headerSub: { color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: 4 },
  listContainer: { paddingHorizontal: 15, paddingBottom: 100 },
  
  ticketGrid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'space-between' 
  },
  
  card: {
    width: (width - 45) / 2, // Ekranı ikiye böler ve boşluk bırakır (Responsive)
    backgroundColor: THEME.card,
    borderRadius: 15,
    padding: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: THEME.border,
    // Hafif derinlik efekti
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3
  },
  cardHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 10 
  },
  ticketId: { color: 'rgba(255,255,255,0.3)', fontSize: 10, fontWeight: 'bold' },
  statusBadge: { 
    paddingVertical: 2, 
    paddingHorizontal: 6, 
    borderRadius: 6 
  },
  statusText: { fontSize: 8, fontWeight: '900' },
  
  ticketTitle: { 
    color: '#fff', 
    fontSize: 13, 
    fontWeight: 'bold', 
    marginBottom: 12, 
    height: 38 
  },
  
  detailsGrid: { gap: 6 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  detailText: { color: 'rgba(255,255,255,0.5)', fontSize: 10 },
  detailLabel: { color: 'rgba(255,255,255,0.3)', fontSize: 10 },
  detailValue: { color: THEME.accent, fontSize: 10, fontWeight: '600' },
  priorityDot: { width: 6, height: 6, borderRadius: 3, marginLeft: 2 },
});