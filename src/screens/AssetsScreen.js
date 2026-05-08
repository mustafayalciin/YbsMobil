import React, { useState } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity, 
  Dimensions, TextInput, Platform, Modal, KeyboardAvoidingView 
} from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

const THEME = {
  bg: '#0f0c29',
  card: 'rgba(255, 255, 255, 0.05)',
  border: 'rgba(255, 255, 255, 0.1)',
  accent: '#a29bfe',
  inputBg: 'rgba(0,0,0,0.3)',
  buttonGrad: ['#6366f1', '#a855f7']
};

export default function AssetsScreen() {
  const [search, setSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  
  const [assets, setAssets] = useState([
    { id: 1, tur: 'Laptop', marka: 'MacBook Pro M2', seri: 'SN-998234', kisi: 'Mustafa Yalçın', durum: 'Kullanımda' },
    { id: 2, tur: 'Monitör', marka: 'Dell UltraSharp', seri: 'DELL-0012', kisi: 'Alsu Serkan', durum: 'Kullanımda' },
  ]);

  const [newAsset, setNewAsset] = useState({ tur: '', marka: '', seri: '', kisi: '' });

  const handleAddAsset = () => {
    if (newAsset.marka && newAsset.seri) {
      setAssets([...assets, { ...newAsset, id: Date.now(), durum: 'Stokta' }]);
      setModalVisible(false);
      setNewAsset({ tur: '', marka: '', seri: '', kisi: '' });
    }
  };

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Varlık Yönetimi</Text>
          <Text style={styles.subTitle}>{assets.length} Kayıtlı Varlık</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
          <LinearGradient colors={THEME.buttonGrad} style={styles.addBtnGradient}>
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addBtnText}>Yeni Ekle</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* ARAMA */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color="rgba(255,255,255,0.3)" />
        <TextInput
          style={styles.searchInput}
          placeholder="Cihaz veya Kullanıcı ara..."
          placeholderTextColor="rgba(255,255,255,0.3)"
          value={search}
          onChangeText={setSearch}
          {...Platform.select({ web: { outlineStyle: 'none' } })}
        />
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {assets.filter(item => 
          item.marka.toLowerCase().includes(search.toLowerCase()) || 
          item.kisi.toLowerCase().includes(search.toLowerCase())
        ).map((item) => (
          <View key={item.id} style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.typeText}>{item.tur || 'Envanter'}</Text>
              <View style={[styles.statusBadge, { backgroundColor: item.durum === 'Stokta' ? '#2ecc7120' : '#a29bfe20' }]}>
                <Text style={[styles.statusText, { color: item.durum === 'Stokta' ? '#2ecc71' : '#a29bfe' }]}>{item.durum}</Text>
              </View>
            </View>
            <Text style={styles.modelText}>{item.marka}</Text>
            <View style={styles.infoRow}>
              <View style={styles.infoCol}>
                 <Text style={styles.infoLabel}>Seri No</Text>
                 <Text style={styles.infoValue}>{item.seri}</Text>
              </View>
              <View style={styles.infoCol}>
                 <Text style={styles.infoLabel}>Kullanıcı</Text> 
                 <Text style={styles.infoValue}>{item.kisi || 'Depoda'}</Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* YENİ VARLIK EKLEME MODAL */}
      <Modal animationType="fade" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Varlık Kaydı</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close-circle" size={28} color="rgba(255,255,255,0.2)" />
              </TouchableOpacity>
            </View>

            <View style={styles.form}>
              <TextInput 
                style={styles.input} 
                placeholder="Cihaz Türü" 
                placeholderTextColor="#666" 
                value={newAsset.tur}
                onChangeText={(text) => setNewAsset({...newAsset, tur: text})}
              />

              <TextInput 
                style={styles.input} 
                placeholder="Marka / Model" 
                placeholderTextColor="#666" 
                value={newAsset.marka}
                onChangeText={(text) => setNewAsset({...newAsset, marka: text})}
              />

              <TextInput 
                style={styles.input} 
                placeholder="Seri Numarası" 
                placeholderTextColor="#666" 
                value={newAsset.seri}
                onChangeText={(text) => setNewAsset({...newAsset, seri: text})}
              />

              <TextInput 
                style={styles.input} 
                placeholder="Kullanıcı Adı" 
                placeholderTextColor="#666" 
                value={newAsset.kisi}
                onChangeText={(text) => setNewAsset({...newAsset, kisi: text})}
              />

              <TouchableOpacity style={styles.saveBtn} onPress={handleAddAsset}>
                <LinearGradient colors={THEME.buttonGrad} style={styles.saveBtnGradient}>
                  <Text style={styles.saveBtnText}>Kaydet</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 30 },
  title: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  subTitle: { color: 'rgba(255,255,255,0.5)', fontSize: 13 },
  addBtn: { borderRadius: 12, overflow: 'hidden' },
  addBtnGradient: { flexDirection: 'row', paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center', gap: 5 },
  addBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  searchContainer: { flexDirection: 'row', backgroundColor: THEME.card, marginHorizontal: 20, padding: 12, borderRadius: 15, alignItems: 'center', borderWidth: 1, borderColor: THEME.border },
  searchInput: { flex: 1, color: '#fff', marginLeft: 10, fontSize: 15 },
  list: { padding: 20, paddingBottom: 120 },
  card: { backgroundColor: THEME.card, borderRadius: 20, padding: 18, marginBottom: 15, borderWidth: 1, borderColor: THEME.border },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  typeText: { color: THEME.accent, fontWeight: 'bold', fontSize: 12, textTransform: 'uppercase' },
  statusBadge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 8 },
  statusText: { fontSize: 10, fontWeight: 'bold' },
  modelText: { color: '#fff', fontSize: 17, fontWeight: 'bold', marginBottom: 15 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between' },
  infoCol: { flex: 1 },
  infoLabel: { color: 'rgba(255,255,255,0.4)', fontSize: 10, marginBottom: 4 },
  infoValue: { color: '#fff', fontWeight: '600', fontSize: 13 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#1a1a2e', borderRadius: 25, padding: 25, borderWidth: 1, borderColor: THEME.border },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  modalTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  form: { gap: 12 },
  input: { backgroundColor: THEME.inputBg, borderRadius: 12, padding: 15, color: '#fff', borderWidth: 1, borderColor: THEME.border, fontSize: 15 },
  saveBtn: { marginTop: 15, borderRadius: 15, overflow: 'hidden', height: 50 },
  saveBtnGradient: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});