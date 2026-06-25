//screens/AssetsScreen.js
import React, { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, ScrollView, TouchableOpacity,
  TextInput, Platform, Modal, KeyboardAvoidingView,
  ActivityIndicator, Alert
} from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { BACKEND_URL } from '../config';

const THEME = {
  bg: '#0f0c29',
  card: 'rgba(255, 255, 255, 0.05)',
  border: 'rgba(255, 255, 255, 0.1)',
  accent: '#a29bfe',
  inputBg: 'rgba(0,0,0,0.3)',
  buttonGrad: ['#6366f1', '#a855f7']
};

const STATUS_OPTIONS = [
  { label: 'Zimmetli', value: 'Zimmetli', color: '#a29bfe', bg: 'rgba(162,155,254,0.15)', icon: 'account-check' },
  { label: 'Depoda',   value: 'Depoda',   color: '#2ecc71', bg: 'rgba(46,204,113,0.15)',  icon: 'warehouse'     },
  { label: 'Arızalı', value: 'Arızalı',  color: '#e74c3c', bg: 'rgba(231,76,60,0.15)',   icon: 'wrench'        },
];

const EMPTY_FORM = { tur: '', marka: '', seri: '', kisi: '', durum: 'Depoda' };

// --- Durum Seçici ---
function StatusPicker({ value, onChange }) {
  return (
    <View style={pickerStyles.row}>
      {STATUS_OPTIONS.map((opt) => {
        const active = value === opt.value;
        return (
          <TouchableOpacity
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[pickerStyles.pill, {
              borderColor: active ? opt.color : 'rgba(255,255,255,0.15)',
              backgroundColor: active ? opt.bg : 'rgba(0,0,0,0.2)'
            }]}
          >
            <MaterialCommunityIcons name={opt.icon} size={14} color={active ? opt.color : 'rgba(255,255,255,0.4)'} />
            <Text style={[pickerStyles.pillText, { color: active ? opt.color : 'rgba(255,255,255,0.4)' }]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const pickerStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  pill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5 },
  pillText: { fontSize: 12, fontWeight: '700' },
});

// --- Varlık Kartı ---
function AssetCard({ item, isAdmin, onEdit, onDelete }) {
  const statusOpt = STATUS_OPTIONS.find(s => s.value === item.status) || STATUS_OPTIONS[1];
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Text style={styles.typeText}>{item.type || 'Envanter'}</Text>
        <View style={[styles.statusBadge, { backgroundColor: statusOpt.bg }]}>
          <MaterialCommunityIcons name={statusOpt.icon} size={11} color={statusOpt.color} />
          <Text style={[styles.statusText, { color: statusOpt.color }]}>{item.status}</Text>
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
          <Text style={styles.infoValue}>{item.assignedUser || '—'}</Text>
        </View>
      </View>

      {/* Aksiyon butonları sadece ADMIN/MANAGER'a */}
      {isAdmin && (
        <View style={styles.cardActions}>
          <TouchableOpacity style={styles.editBtn} onPress={() => onEdit(item)}>
            <Ionicons name="create-outline" size={15} color="#a29bfe" />
            <Text style={styles.editBtnText}>Düzenle</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete(item)}>
            <Ionicons name="trash-outline" size={15} color="#e74c3c" />
            <Text style={styles.deleteBtnText}>Sil</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

export default function AssetsScreen() {
  const [search, setSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [kisiPickerOpen, setKisiPickerOpen] = useState(false);

  const isAdmin = currentUser?.role === 'ADMIN' || currentUser?.role === 'MANAGER';

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const userStr = await AsyncStorage.getItem('userInfo');
      if (userStr) {
        const user = JSON.parse(userStr);
        setCurrentUser(user);
        fetchAssets(user);
        if (user.role === 'ADMIN' || user.role === 'MANAGER') {
          fetchUsers();
        }
      }
    } catch (e) {
      console.log('Kullanıcı bilgisi alınamadı:', e);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/auth/users`);
      setUsers(response.data);
    } catch (e) {
      console.log('Kullanıcılar alınamadı', e);
    }
  };

  const fetchAssets = async (user) => {
    try {
      setLoading(true);
      const response = await axios.get(`${BACKEND_URL}/api/assets`);
      const all = response.data;

      // USER rolü → sadece kendi varlıkları
      if (user?.role === 'USER') {
        setAssets(all.filter(a =>
          (a.assignedUser || '').toLowerCase() === (user.name || '').toLowerCase()
        ));
      } else {
        // ADMIN / MANAGER → tüm varlıklar
        setAssets(all);
      }
    } catch (error) {
      console.log('Varlıklar çekilemedi:', error);
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setKisiPickerOpen(false);
    setModalVisible(true);
  };

  const openEditModal = (item) => {
    setEditingId(item._id);
    setForm({
      tur: item.type || '',
      marka: item.modelName || '',
      seri: item.serialNumber || '',
      kisi: item.assignedUser || '',
      durum: item.status || 'Depoda',
    });
    setKisiPickerOpen(false);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!form.marka || !form.seri || !form.tur) {
      Alert.alert('Uyarı', 'Lütfen Tür, Marka ve Seri No alanlarını doldurun.');
      return;
    }
    const payload = {
      type: form.tur.toUpperCase(),
      modelName: form.marka,
      serialNumber: form.seri,
      assignedUser: form.kisi || '',
      status: form.durum,
    };
    try {
      if (editingId) {
        await axios.put(`${BACKEND_URL}/api/assets/${editingId}`, payload);
      } else {
        await axios.post(`${BACKEND_URL}/api/assets`, payload);
      }
      setModalVisible(false);
      setForm(EMPTY_FORM);
      setEditingId(null);
      fetchAssets(currentUser);
    } catch (error) {
      Alert.alert('Hata', error.response?.data?.message || 'İşlem başarısız.');
    }
  };

  const handleDelete = (item) => {
    Alert.alert(
      'Varlığı Sil',
      `"${item.modelName}" silinsin mi?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil', style: 'destructive',
          onPress: async () => {
            try {
              await axios.delete(`${BACKEND_URL}/api/assets/${item._id}`);
              fetchAssets(currentUser);
            } catch {
              Alert.alert('Hata', 'Silme işlemi başarısız.');
            }
          }
        }
      ]
    );
  };

  const filteredAssets = assets.filter(item => {
    const q = search.toLowerCase();
    return (
      (item.modelName || '').toLowerCase().includes(q) ||
      (item.assignedUser || '').toLowerCase().includes(q) ||
      (item.serialNumber || '').toLowerCase().includes(q)
    );
  });

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Varlık Yönetimi</Text>
          <Text style={styles.subTitle}>
            {isAdmin ? `${assets.length} Kayıtlı Varlık` : `${assets.length} Zimmetli Varlığım`}
          </Text>
        </View>

        {/* Yeni Ekle sadece ADMIN/MANAGER'a görünür */}
        {isAdmin && (
          <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
            <LinearGradient colors={THEME.buttonGrad} style={styles.addBtnGradient}>
              <Ionicons name="add" size={20} color="#fff" />
              <Text style={styles.addBtnText}>Yeni Ekle</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>

      {/* Kullanıcı bilgi bandı */}
      {!isAdmin && currentUser && (
        <View style={styles.userBanner}>
          <Ionicons name="person-circle-outline" size={16} color="#a29bfe" />
          <Text style={styles.userBannerText}>
            Sadece <Text style={{ color: '#a29bfe', fontWeight: 'bold' }}>{currentUser.name}</Text> adına zimmetli varlıklar gösteriliyor
          </Text>
        </View>
      )}

      {/* ARAMA */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color="rgba(255,255,255,0.3)" />
        <TextInput
          style={styles.searchInput}
          placeholder="Cihaz veya Seri No ara..."
          placeholderTextColor="rgba(255,255,255,0.3)"
          value={search}
          onChangeText={setSearch}
          {...Platform.select({ web: { outlineStyle: 'none' } })}
        />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.accent} />
          <Text style={styles.emptyText}>Yükleniyor...</Text>
        </View>
      ) : filteredAssets.length === 0 ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="database-outline" size={60} color="rgba(255,255,255,0.2)" />
          <Text style={styles.emptyText}>
            {search
              ? 'Eşleşen varlık bulunamadı'
              : isAdmin
                ? 'Henüz varlık bulunmuyor'
                : 'Adınıza zimmetli varlık bulunmuyor'}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {filteredAssets.map((item) => (
            <AssetCard
              key={item._id}
              item={item}
              isAdmin={isAdmin}
              onEdit={openEditModal}
              onDelete={handleDelete}
            />
          ))}
        </ScrollView>
      )}

      {/* EKLE / DÜZENLE MODAL — sadece ADMIN/MANAGER erişebilir */}
      {isAdmin && (
        <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{editingId ? '✏️  Varlığı Düzenle' : '📦  Yeni Varlık Ekle'}</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close-circle" size={28} color="rgba(255,255,255,0.2)" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.form}>
                  <Text style={styles.formLabel}>Cihaz Türü *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="LAPTOP, MONİTÖR, TELEFON, DİĞER..."
                    placeholderTextColor="#555"
                    value={form.tur}
                    onChangeText={(t) => setForm({ ...form, tur: t.toUpperCase() })}
                  />

                  <Text style={styles.formLabel}>Marka / Model *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Örn: Dell Latitude 5520"
                    placeholderTextColor="#555"
                    value={form.marka}
                    onChangeText={(t) => setForm({ ...form, marka: t })}
                  />

                  <Text style={styles.formLabel}>Seri Numarası *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Örn: SN-12345"
                    placeholderTextColor="#555"
                    value={form.seri}
                    onChangeText={(t) => setForm({ ...form, seri: t })}
                  />

                  <Text style={styles.formLabel}>Zimmetli Kullanıcı</Text>
                  <TouchableOpacity
                    style={styles.pickerBtn}
                    onPress={() => setKisiPickerOpen(!kisiPickerOpen)}
                  >
                    <Text style={[styles.pickerBtnText, !form.kisi && { color: '#555' }]}>
                      {form.kisi || 'Kullanıcı seçin (opsiyonel)'}
                    </Text>
                    <Ionicons name={kisiPickerOpen ? 'chevron-up' : 'chevron-down'} size={18} color="rgba(255,255,255,0.4)" />
                  </TouchableOpacity>

                  {kisiPickerOpen && (
                    <View style={styles.dropdownBox}>
                      <ScrollView nestedScrollEnabled style={{ maxHeight: 150 }}>
                        <TouchableOpacity
                          style={styles.dropdownItem}
                          onPress={() => { setForm({ ...form, kisi: '' }); setKisiPickerOpen(false); }}
                        >
                          <Text style={styles.dropdownItemText}>Kimseye Zimmetli Değil</Text>
                        </TouchableOpacity>
                        {users.map(u => (
                          <TouchableOpacity
                            key={u._id}
                            style={[styles.dropdownItem, form.kisi === u.name && styles.dropdownItemActive]}
                            onPress={() => { setForm({ ...form, kisi: u.name }); setKisiPickerOpen(false); }}
                          >
                            <Text style={[styles.dropdownItemText, form.kisi === u.name && { color: THEME.accent }]}>
                              {u.name}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  )}

                  <Text style={styles.formLabel}>Durum *</Text>
                  <StatusPicker value={form.durum} onChange={(v) => setForm({ ...form, durum: v })} />

                  <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                    <LinearGradient colors={THEME.buttonGrad} style={styles.saveBtnGradient}>
                      <Ionicons name={editingId ? 'checkmark-circle' : 'add-circle'} size={20} color="#fff" />
                      <Text style={styles.saveBtnText}>{editingId ? 'Güncelle' : 'Kaydet'}</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </KeyboardAvoidingView>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: 'rgba(255,255,255,0.4)', marginTop: 15, fontSize: 15, textAlign: 'center', paddingHorizontal: 30 },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 30 },
  title: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  subTitle: { color: 'rgba(255,255,255,0.5)', fontSize: 13 },

  addBtn: { borderRadius: 12, overflow: 'hidden' },
  addBtnGradient: { flexDirection: 'row', paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center', gap: 5 },
  addBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  userBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: 20, marginBottom: 8, backgroundColor: 'rgba(162,155,254,0.08)', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(162,155,254,0.2)' },
  userBannerText: { color: 'rgba(255,255,255,0.6)', fontSize: 12, flex: 1 },

  searchContainer: { flexDirection: 'row', backgroundColor: THEME.card, marginHorizontal: 20, padding: 12, borderRadius: 15, alignItems: 'center', borderWidth: 1, borderColor: THEME.border, marginBottom: 10 },
  searchInput: { flex: 1, color: '#fff', marginLeft: 10, fontSize: 15 },

  list: { padding: 20, paddingBottom: 120 },
  card: { backgroundColor: THEME.card, borderRadius: 20, padding: 18, marginBottom: 15, borderWidth: 1, borderColor: THEME.border },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  typeText: { color: THEME.accent, fontWeight: 'bold', fontSize: 12, textTransform: 'uppercase' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 8 },
  statusText: { fontSize: 10, fontWeight: 'bold' },
  modelText: { color: '#fff', fontSize: 17, fontWeight: 'bold', marginBottom: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  infoCol: { flex: 1 },
  infoLabel: { color: 'rgba(255,255,255,0.4)', fontSize: 10, marginBottom: 3 },
  infoValue: { color: '#fff', fontWeight: '600', fontSize: 13 },

  cardActions: { flexDirection: 'row', gap: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)', paddingTop: 12, marginTop: 10 },
  editBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 8, borderRadius: 10, backgroundColor: 'rgba(162,155,254,0.1)', borderWidth: 1, borderColor: 'rgba(162,155,254,0.2)' },
  editBtnText: { color: '#a29bfe', fontSize: 13, fontWeight: '600' },
  deleteBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 8, borderRadius: 10, backgroundColor: 'rgba(231,76,60,0.1)', borderWidth: 1, borderColor: 'rgba(231,76,60,0.2)' },
  deleteBtnText: { color: '#e74c3c', fontSize: 13, fontWeight: '600' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#1a1a2e', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, paddingBottom: 40, borderWidth: 1, borderColor: THEME.border, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  form: { gap: 8, paddingBottom: 20 },
  formLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: '700', marginBottom: 4, marginLeft: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { backgroundColor: THEME.inputBg, borderRadius: 12, padding: 15, color: '#fff', borderWidth: 1, borderColor: THEME.border, fontSize: 15, marginBottom: 8 },
  saveBtn: { marginTop: 18, borderRadius: 15, overflow: 'hidden', height: 52 },
  saveBtnGradient: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },

  pickerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: THEME.inputBg, borderRadius: 12, padding: 15, borderWidth: 1, borderColor: THEME.border, marginBottom: 8 },
  pickerBtnText: { color: '#fff', fontSize: 15 },
  dropdownBox: { backgroundColor: '#1a1a2e', borderRadius: 12, borderWidth: 1, borderColor: THEME.border, marginBottom: 12, maxHeight: 150 },
  dropdownItem: { padding: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  dropdownItemActive: { backgroundColor: 'rgba(162,155,254,0.08)' },
  dropdownItemText: { color: 'rgba(255,255,255,0.7)', fontSize: 14 },
});