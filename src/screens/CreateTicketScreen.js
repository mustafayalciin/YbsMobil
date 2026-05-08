import React, { useState } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity, 
  Dimensions, SafeAreaView, TextInput, Platform 
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const THEME = {
  bg: ['#0f0c29', '#302b63'],
  card: 'rgba(255, 255, 255, 0.05)',
  border: 'rgba(255, 255, 255, 0.1)',
  accent: '#a29bfe',
  btnSubmit: ['#ff00cc', '#3333ff'], // Web'deki o canlı pembe/mor geçiş
  inputBg: 'rgba(0, 0, 0, 0.2)'
};

// Kategori Verileri
const CATEGORIES = [
  { id: 'donanim', label: 'Donanım Arızası', icon: 'monitor' },
  { id: 'yazilim', label: 'Yazılım Hatası', icon: 'bug' },
  { id: 'ag', label: 'Ağ/Erişim Sorunu', icon: 'wifi' },
  { id: 'sifre', label: 'Hesap/Şifre İşlemleri', icon: 'account-lock' },
  { id: 'yeni_donanim', label: 'Yeni Donanım Talebi', icon: 'cart' },
  { id: 'yeni_yazilim', label: 'Yeni Yazılım Kurulumu', icon: 'cog' },
  { id: 'telefon', label: 'Telefon/İletişim', icon: 'phone' },
  { id: 'eposta', label: 'E-posta Sorunu', icon: 'email' },
  { id: 'egitim', label: 'Eğitim Talebi', icon: 'school' },
  { id: 'diger', label: 'Diğer/Genel Destek', icon: 'help-circle' },
];

const PRIORITIES = [
  { id: 'dusuk', label: 'Düşük', color: '#2ecc71' },
  { id: 'orta', label: 'Orta', color: '#f1c40f' },
  { id: 'yuksek', label: 'Yüksek', color: '#e67e22' },
  { id: 'kritik', label: 'Kritik', color: '#e74c3c' },
];

export default function CreateTicketScreen() {
  const [selectedCat, setSelectedCat] = useState(null);
  const [selectedPri, setSelectedPri] = useState('dusuk');
  const [description, setDescription] = useState('');

  return (
    <LinearGradient colors={THEME.bg} style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          
          <Text style={styles.mainTitle}>Yeni Destek Talebi</Text>
          <Text style={styles.subTitle}>Sorununuzu en iyi anlatan kategoriyi ve aciliyetini seçin.</Text>

          {/* 1. KATEGORİ SEÇİN (Grid Yapısı) */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionNumber}>1.</Text>
            <Text style={styles.sectionTitle}>Kategori Seçin</Text>
          </View>
          
          <View style={styles.categoryGrid}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity 
                key={cat.id} 
                style={[styles.categoryCard, selectedCat === cat.id && styles.activeCard]}
                onPress={() => setSelectedCat(cat.id)}
              >
                <MaterialCommunityIcons 
                  name={cat.icon} 
                  size={24} 
                  color={selectedCat === cat.id ? THEME.accent : '#fff'} 
                />
                <Text style={[styles.categoryLabel, selectedCat === cat.id && { color: THEME.accent }]}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* 2. TALEP ACİLİYETİ (Web Görünümü Responsive) */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionNumber}>2.</Text>
            <Text style={styles.sectionTitle}>Talep Aciliyeti Seçiniz</Text>
          </View>

          <View style={styles.priorityRow}>
            {PRIORITIES.map((pri) => (
              <TouchableOpacity 
                key={pri.id} 
                style={[
                    styles.priorityBtn, 
                    selectedPri === pri.id && { backgroundColor: pri.color, borderColor: pri.color }
                ]}
                onPress={() => setSelectedPri(pri.id)}
              >
                <Ionicons 
                    name="alert-circle-outline" 
                    size={14} 
                    color={selectedPri === pri.id ? '#fff' : 'rgba(255,255,255,0.4)'} 
                />
                <Text style={[styles.priorityText, selectedPri === pri.id && { color: '#fff' }]}>
                  {pri.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* 3. AÇIKLAMA */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionNumber}>3.</Text>
            <Text style={styles.sectionTitle}>Açıklama</Text>
          </View>

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.textInput}
              placeholder="Sorununuzu buraya detaylandırın..."
              placeholderTextColor="rgba(255,255,255,0.3)"
              multiline
              numberOfLines={6}
              value={description}
              onChangeText={setDescription}
              textAlignVertical="top"
              {...Platform.select({ web: { outlineStyle: 'none' } })}
            />
          </View>

          {/* GÖNDER BUTONU (Web'deki Pembe Tasarım) */}
          <TouchableOpacity style={styles.submitBtn} activeOpacity={0.8}>
            <LinearGradient colors={THEME.btnSubmit} start={{x:0, y:0}} end={{x:1, y:0}} style={styles.gradientBtn}>
              <Text style={styles.submitText}>Talebi Gönder</Text>
            </LinearGradient>
          </TouchableOpacity>

        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 100 },
  mainTitle: { color: '#fff', fontSize: 24, fontWeight: '900', letterSpacing: 1 },
  subTitle: { color: 'rgba(255,255,255,0.5)', fontSize: 13, marginTop: 5, marginBottom: 25 },
  
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  sectionNumber: { color: THEME.accent, fontSize: 18, fontWeight: 'bold', marginRight: 8 },
  sectionTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold' },

  // KATEGORİ GRID
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  categoryCard: {
    width: (width - 60) / 3, // 3 sütunlu yapı
    height: 90,
    backgroundColor: THEME.card,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: THEME.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    padding: 5
  },
  activeCard: { borderColor: THEME.accent, backgroundColor: 'rgba(162, 155, 254, 0.1)' },
  categoryLabel: { color: '#fff', fontSize: 9, textAlign: 'center', marginTop: 8, fontWeight: '600' },

  // ACİLİYET BUTONLARI
  priorityRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
  priorityBtn: {
    flex: 1,
    flexDirection: 'row',
    height: 40,
    backgroundColor: THEME.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 3
  },
  priorityText: { color: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: 'bold', marginLeft: 5 },

  // INPUT
  inputContainer: { 
    backgroundColor: THEME.inputBg, 
    borderRadius: 15, 
    borderWidth: 1, 
    borderColor: THEME.border, 
    padding: 15, 
    marginBottom: 25 
  },
  textInput: { color: '#fff', fontSize: 14, minHeight: 100 },

  // SUBMIT BUTTON
  submitBtn: { height: 55, borderRadius: 15, overflow: 'hidden', marginTop: 10 },
  gradientBtn: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  submitText: { color: '#fff', fontSize: 16, fontWeight: 'bold', letterSpacing: 1 }
});