import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity, 
  Dimensions, TextInput, Platform, Modal, KeyboardAvoidingView, 
  ActivityIndicator, Alert
} from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import axios from 'axios';

const { width, height } = Dimensions.get('window');

const BACKEND_URL = Platform.OS === 'web' ? 'http://localhost:5000' : 'http://172.20.10.2:5000';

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
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newAsset, setNewAsset] = useState({ tur: '', marka: '', seri: '', kisi: '' });

  const fetchAssets = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BACKEND_URL}/api/assets`);
      setAssets(response.data);
    } catch (error) {
      console.log('Varlıklar çekilemedi:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const handleAddAsset = async () => {
    if (!newAsset.marka || !newAsset.seri || !newAsset.tur) {
      Alert.alert('Uyarı', 'Lütfen tüm zorunlu alanları doldurun (Tür, Marka, Seri No).');
      return;
    }
    try {
      await axios.post(`${BACKEND_URL}/api/assets`, {
        type: newAsset.tur.toUpperCase(),
        modelName: newAsset.marka,
        serialNumber: newAsset.seri,
        assignedUser: newAsset.kisi || 'Depoda',
        status: newAsset.kisi ? 'Kullanımda' : 'Boşta'
      });
      setModalVisible(false);
      setNewAsset({ tur: '', marka: '', seri: '', kisi: '' });
      fetchAssets(); // Listeyi yenile
    } catch (error) {
      Alert.alert('Hata', error.response?.data?.message || 'Varlık eklenemedi.');
    }
  };

  // Arama filtreleme
  const filteredAssets = assets.filter(item => {
    const q = search.toLowerCase();
    const modelName = (item.modelName || '').toLowerCase();
    const assignedName = (item.assignedUser || '').toLowerCase();
    const serialNumber = (item.serialNumber || '').toLowerCase();
    return modelName.includes(q) || assignedName.includes(q) || serialNumber.includes(q);
  });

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

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={THEME.accent} />
          <Text style={{ color: 'rgba(255,255,255,0.5)', marginTop: 10 }}>Varlıklar yükleniyor...</Text>
        </View>
      ) : filteredAssets.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <MaterialCommunityIcons name="database-outline" size={60} color="rgba(255,255,255,0.2)" />
          <Text style={{ color: 'rgba(255,255,255,0.4)', marginTop: 15, fontSize: 15 }}>
            {search ? 'Aramayla eşleşen varlık bulunamadı' : 'Henüz varlık bulunmuyor'}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {filteredAssets.map((item) => (
            <View key={item._id} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.typeText}>{item.type || 'Envanter'}</Text>
                <View style={[styles.statusBadge, { backgroundColor: item.status === 'Boşta' ? '#2ecc7120' : '#a29bfe20' }]}>
                  <Text style={[styles.statusText, { color: item.status === 'Boşta' ? '#2ecc71' : '#a29bfe' }]}>{item.status}</Text>
                </View>
              </View>
              <Text style={styles.modelText}>{item.modelName}</Text>
              <View style={styles.infoRow}>
                <View style={styles.infoCol}>
                   <Text style={styles.infoLabel}>Seri No</Text>
                   <Text style={styles.infoValue}>{item.serialNumber}</Text>
                </View>
                <View style={styles.infoCol}>
                   <Text style={styles.infoLabel}>Kullanıcı</Text> 
                   <Text style={styles.infoValue}>{item.assignedUser || 'Depoda'}</Text>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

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
                placeholder="Cihaz Türü (LAPTOP, MONİTÖR, TELEFON, DİĞER)" 
                placeholderTextColor="#666" 
                value={newAsset.tur}
                onChangeText={(text) => setNewAsset({...newAsset, tur: text.toUpperCase()})}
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
                placeholder="Kullanıcı Adı (boş bırakılırsa Depoda)" 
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