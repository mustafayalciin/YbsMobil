//screens/ReportsScreen.js
import React, { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, ScrollView, TouchableOpacity,
  Modal, ActivityIndicator, Alert, TextInput, Platform
} from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { BACKEND_URL } from '../config';

const THEME = {
  card: 'rgba(255, 255, 255, 0.05)',
  border: 'rgba(255, 255, 255, 0.1)',
  accent: '#a29bfe',
  inputBg: 'rgba(0,0,0,0.3)',
  buttonGrad: ['#6366f1', '#a855f7'],
  dangerGrad: ['#e74c3c', '#c0392b'],
};

// Ayları listele (son 12 ay)
function getLast12Months() {
  const months = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('tr-TR', { month: 'long', year: 'numeric' });
    months.push({ value, label });
  }
  return months;
}

const MONTHS = getLast12Months();

// --- Performans Skoru Rengi ---
function scoreColor(score) {
  if (score >= 4) return '#2ecc71';
  if (score >= 2.5) return '#f39c12';
  return '#e74c3c';
}

// --- Rapor Kartı ---
function ReportCard({ report, isManager, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const d = report.data || {};
  const resolutionRate = d.totalTickets > 0
    ? Math.round((d.resolvedTickets / d.totalTickets) * 100)
    : 0;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => setExpanded(!expanded)}
      activeOpacity={0.85}
    >
      {/* Kart Başlığı */}
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <View style={styles.reportIconBg}>
            <MaterialCommunityIcons name="chart-line" size={20} color="#a29bfe" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.reportTitle} numberOfLines={2}>{report.title}</Text>
            <Text style={styles.reportMeta}>
              {report.period} • {report.createdBy?.name || 'Yönetici'}
            </Text>
          </View>
        </View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color="rgba(255,255,255,0.3)"
        />
      </View>

      {/* Özet İstatistikler */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statNum}>{d.totalTickets ?? 0}</Text>
          <Text style={styles.statLabel}>Toplam Talep</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statNum, { color: '#2ecc71' }]}>{d.resolvedTickets ?? 0}</Text>
          <Text style={styles.statLabel}>Çözülen</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statNum, { color: scoreColor(d.satisfactionScore) }]}>
            {(d.satisfactionScore ?? 0).toFixed(1)}/5
          </Text>
          <Text style={styles.statLabel}>Puan</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statNum, { color: '#f39c12' }]}>{resolutionRate}%</Text>
          <Text style={styles.statLabel}>Çözüm Oranı</Text>
        </View>
      </View>

      {/* Genişletilmiş Detay */}
      {expanded && (
        <View style={styles.expandedSection}>
          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="clock-outline" size={15} color={THEME.accent} />
            <Text style={styles.detailText}>
              Ort. Çözüm Süresi: <Text style={{ color: '#fff' }}>{d.avgResolutionTime ?? 0} saat</Text>
            </Text>
          </View>

          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="account-tie" size={15} color={THEME.accent} />
            <Text style={styles.detailText}>
              Hedef: <Text style={{ color: '#fff' }}>{report.targetAdmin?.name || '—'}</Text>
            </Text>
          </View>

          {d.notes ? (
            <View style={styles.notesBox}>
              <Text style={styles.notesText}>{d.notes}</Text>
            </View>
          ) : null}

          {/* Performans Bar */}
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, {
              width: `${resolutionRate}%`,
              backgroundColor: scoreColor(d.satisfactionScore)
            }]} />
          </View>
          <Text style={styles.progressLabel}>Çözüm Oranı: %{resolutionRate}</Text>

          {/* Sil Butonu — sadece MANAGER */}
          {isManager && (
            <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete(report)}>
              <Ionicons name="trash-outline" size={15} color="#e74c3c" />
              <Text style={styles.deleteBtnText}>Raporu Sil</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

// --- Ana Ekran ---
export default function ReportsScreen() {
  const [currentUser, setCurrentUser] = useState(null);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);

  // Rapor oluşturma formu (MANAGER)
  const [admins, setAdmins] = useState([]);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState(MONTHS[0].value);
  const [creating, setCreating] = useState(false);
  const [adminPickerOpen, setAdminPickerOpen] = useState(false);
  const [periodPickerOpen, setPeriodPickerOpen] = useState(false);

  const isManager = currentUser?.role === 'MANAGER';
  const isAdmin = currentUser?.role === 'ADMIN';

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const str = await AsyncStorage.getItem('userInfo');
      if (str) {
        const user = JSON.parse(str);
        setCurrentUser(user);
        fetchReports(user);
      }
    } catch (e) {
      console.log('Kullanıcı yüklenemedi:', e);
    }
  };

  const getToken = async () => {
    return await AsyncStorage.getItem('token');
  };

  const fetchReports = async (user) => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');
      const res = await axios.get(`${BACKEND_URL}/api/reports`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setReports(res.data);
    } catch (error) {
      if (error.response?.status === 403) {
        setReports([]);
      } else {
        console.log('Raporlar çekilemedi:', error);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchAdmins = async () => {
    try {
      const token = await getToken();
      const res = await axios.get(`${BACKEND_URL}/api/reports/admins`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAdmins(res.data);
      if (res.data.length > 0) setSelectedAdmin(res.data[0]);
    } catch (e) {
      console.log('Admin listesi alınamadı:', e);
    }
  };

  const openCreateModal = async () => {
    await fetchAdmins();
    setSelectedPeriod(MONTHS[0].value);
    setModalVisible(true);
  };

  const handleAutoGenerate = async () => {
    if (!selectedAdmin) {
      Alert.alert('Uyarı', 'Lütfen bir admin seçin.');
      return;
    }
    try {
      setCreating(true);
      const token = await getToken();
      await axios.post(
        `${BACKEND_URL}/api/reports/auto-generate`,
        { targetAdminId: selectedAdmin._id, period: selectedPeriod },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setModalVisible(false);
      fetchReports(currentUser);
      Alert.alert('✅ Başarılı', `${selectedAdmin.name} için performans raporu oluşturuldu.`);
    } catch (error) {
      Alert.alert('Hata', error.response?.data?.message || 'Rapor oluşturulamadı.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = (report) => {
    Alert.alert(
      'Raporu Sil',
      `"${report.title}" silinsin mi?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil', style: 'destructive',
          onPress: async () => {
            try {
              const token = await getToken();
              await axios.delete(`${BACKEND_URL}/api/reports/${report._id}`, {
                headers: { Authorization: `Bearer ${token}` }
              });
              fetchReports(currentUser);
            } catch {
              Alert.alert('Hata', 'Silme işlemi başarısız.');
            }
          }
        }
      ]
    );
  };

  // USER rolü bu sayfaya erişemez
  if (currentUser && !isManager && !isAdmin) {
    return (
      <View style={styles.center}>
        <MaterialCommunityIcons name="lock-outline" size={60} color="rgba(255,255,255,0.2)" />
        <Text style={styles.emptyText}>Bu sayfaya erişim yetkiniz yok.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Raporlar</Text>
          <Text style={styles.subTitle}>
            {isManager ? `${reports.length} Rapor` : 'Performans Raporlarım'}
          </Text>
        </View>
        {isManager && (
          <TouchableOpacity style={styles.addBtn} onPress={openCreateModal}>
            <LinearGradient colors={THEME.buttonGrad} style={styles.addBtnGradient}>
              <Ionicons name="add" size={20} color="#fff" />
              <Text style={styles.addBtnText}>Rapor Oluştur</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>

      {/* Admin bilgi bandı */}
      {isAdmin && (
        <View style={styles.infoBanner}>
          <Ionicons name="information-circle-outline" size={16} color="#a29bfe" />
          <Text style={styles.infoBannerText}>Sadece size ait performans raporları gösteriliyor</Text>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.accent} />
          <Text style={styles.emptyText}>Raporlar yükleniyor...</Text>
        </View>
      ) : reports.length === 0 ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="chart-box-outline" size={70} color="rgba(255,255,255,0.15)" />
          <Text style={styles.emptyText}>
            {isManager ? 'Henüz rapor oluşturulmamış' : 'Size ait rapor bulunmuyor'}
          </Text>
          {isManager && (
            <TouchableOpacity style={styles.emptyBtn} onPress={openCreateModal}>
              <Text style={styles.emptyBtnText}>İlk Raporu Oluştur</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {reports.map((r) => (
            <ReportCard
              key={r._id}
              report={r}
              isManager={isManager}
              onDelete={handleDelete}
            />
          ))}
        </ScrollView>
      )}

      {/* RAPOR OLUŞTURMA MODAL (sadece MANAGER) */}
      {isManager && (
        <Modal animationType="slide" transparent visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>📊  Performans Raporu Oluştur</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close-circle" size={28} color="rgba(255,255,255,0.2)" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Admin Seç */}
                <Text style={styles.formLabel}>Hedef Admin / Yönetici</Text>
                <TouchableOpacity
                  style={styles.pickerBtn}
                  onPress={() => { setAdminPickerOpen(!adminPickerOpen); setPeriodPickerOpen(false); }}
                >
                  <MaterialCommunityIcons name="account-tie" size={16} color={THEME.accent} />
                  <Text style={styles.pickerBtnText}>
                    {selectedAdmin ? selectedAdmin.name : 'Admin seçin...'}
                  </Text>
                  <Ionicons name={adminPickerOpen ? 'chevron-up' : 'chevron-down'} size={16} color="rgba(255,255,255,0.4)" />
                </TouchableOpacity>

                {adminPickerOpen && (
                  <View style={styles.dropdownBox}>
                    {admins.length === 0 ? (
                      <Text style={styles.dropdownEmpty}>Admin bulunamadı</Text>
                    ) : admins.map((a) => (
                      <TouchableOpacity
                        key={a._id}
                        style={[styles.dropdownItem, selectedAdmin?._id === a._id && styles.dropdownItemActive]}
                        onPress={() => { setSelectedAdmin(a); setAdminPickerOpen(false); }}
                      >
                        <Text style={[styles.dropdownItemText, selectedAdmin?._id === a._id && { color: THEME.accent }]}>
                          {a.name}
                        </Text>
                        <Text style={styles.dropdownItemRole}>{a.role}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* Dönem Seç */}
                <Text style={[styles.formLabel, { marginTop: 16 }]}>Dönem (Ay)</Text>
                <TouchableOpacity
                  style={styles.pickerBtn}
                  onPress={() => { setPeriodPickerOpen(!periodPickerOpen); setAdminPickerOpen(false); }}
                >
                  <MaterialCommunityIcons name="calendar-month" size={16} color={THEME.accent} />
                  <Text style={styles.pickerBtnText}>
                    {MONTHS.find(m => m.value === selectedPeriod)?.label || selectedPeriod}
                  </Text>
                  <Ionicons name={periodPickerOpen ? 'chevron-up' : 'chevron-down'} size={16} color="rgba(255,255,255,0.4)" />
                </TouchableOpacity>

                {periodPickerOpen && (
                  <View style={styles.dropdownBox}>
                    {MONTHS.map((m) => (
                      <TouchableOpacity
                        key={m.value}
                        style={[styles.dropdownItem, selectedPeriod === m.value && styles.dropdownItemActive]}
                        onPress={() => { setSelectedPeriod(m.value); setPeriodPickerOpen(false); }}
                      >
                        <Text style={[styles.dropdownItemText, selectedPeriod === m.value && { color: THEME.accent }]}>
                          {m.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* Bilgi kutusu */}
                <View style={styles.infoBox}>
                  <MaterialCommunityIcons name="information-outline" size={15} color="#a29bfe" />
                  <Text style={styles.infoBoxText}>
                    Rapor, seçilen admin'e atanmış ticket verilerinden otomatik olarak hesaplanır.
                  </Text>
                </View>

                {/* Oluştur Butonu */}
                <TouchableOpacity
                  style={[styles.createBtn, creating && { opacity: 0.7 }]}
                  onPress={handleAutoGenerate}
                  disabled={creating}
                >
                  <LinearGradient colors={THEME.buttonGrad} style={styles.createBtnGrad}>
                    {creating
                      ? <ActivityIndicator color="#fff" size="small" />
                      : <>
                          <MaterialCommunityIcons name="chart-line-variant" size={20} color="#fff" />
                          <Text style={styles.createBtnText}>Raporu Oluştur</Text>
                        </>
                    }
                  </LinearGradient>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  emptyText: { color: 'rgba(255,255,255,0.4)', marginTop: 15, fontSize: 15, textAlign: 'center' },
  emptyBtn: { marginTop: 20, paddingVertical: 12, paddingHorizontal: 24, backgroundColor: 'rgba(99,102,241,0.2)', borderRadius: 12, borderWidth: 1, borderColor: '#6366f1' },
  emptyBtnText: { color: '#a29bfe', fontWeight: 'bold' },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 30 },
  title: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  subTitle: { color: 'rgba(255,255,255,0.5)', fontSize: 13 },
  addBtn: { borderRadius: 12, overflow: 'hidden' },
  addBtnGradient: { flexDirection: 'row', paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center', gap: 5 },
  addBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },

  infoBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: 20, marginBottom: 10, backgroundColor: 'rgba(162,155,254,0.08)', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(162,155,254,0.2)' },
  infoBannerText: { color: 'rgba(255,255,255,0.6)', fontSize: 12, flex: 1 },

  list: { padding: 20, paddingBottom: 120 },

  // Rapor Kartı
  card: { backgroundColor: THEME.card, borderRadius: 20, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: THEME.border },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 },
  cardHeaderLeft: { flexDirection: 'row', gap: 12, flex: 1 },
  reportIconBg: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(162,155,254,0.12)', justifyContent: 'center', alignItems: 'center' },
  reportTitle: { color: '#fff', fontWeight: 'bold', fontSize: 14, lineHeight: 20 },
  reportMeta: { color: 'rgba(255,255,255,0.4)', fontSize: 11, marginTop: 3 },

  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statBox: { flex: 1, alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 10, padding: 10, marginHorizontal: 2 },
  statNum: { color: '#a29bfe', fontWeight: 'bold', fontSize: 16 },
  statLabel: { color: 'rgba(255,255,255,0.35)', fontSize: 9, marginTop: 2, textAlign: 'center' },

  expandedSection: { marginTop: 14 },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginBottom: 14 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  detailText: { color: 'rgba(255,255,255,0.5)', fontSize: 13 },
  notesBox: { backgroundColor: 'rgba(162,155,254,0.06)', borderRadius: 10, padding: 12, marginVertical: 8, borderWidth: 1, borderColor: 'rgba(162,155,254,0.15)' },
  notesText: { color: 'rgba(255,255,255,0.5)', fontSize: 12, lineHeight: 18 },
  progressBg: { height: 6, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 3, marginVertical: 10, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  progressLabel: { color: 'rgba(255,255,255,0.35)', fontSize: 10, textAlign: 'right' },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: 'rgba(231,76,60,0.1)', borderWidth: 1, borderColor: 'rgba(231,76,60,0.2)' },
  deleteBtnText: { color: '#e74c3c', fontSize: 13, fontWeight: '600' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#1a1a2e', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, paddingBottom: 40, borderWidth: 1, borderColor: THEME.border, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { color: '#fff', fontSize: 17, fontWeight: 'bold' },

  formLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  pickerBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: THEME.inputBg, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: THEME.border },
  pickerBtnText: { flex: 1, color: '#fff', fontSize: 14 },

  dropdownBox: { backgroundColor: '#0f0f1e', borderRadius: 12, borderWidth: 1, borderColor: THEME.border, marginTop: 4, overflow: 'hidden', maxHeight: 200 },
  dropdownEmpty: { color: 'rgba(255,255,255,0.4)', textAlign: 'center', padding: 16, fontSize: 13 },
  dropdownItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  dropdownItemActive: { backgroundColor: 'rgba(162,155,254,0.08)' },
  dropdownItemText: { color: 'rgba(255,255,255,0.7)', fontSize: 14 },
  dropdownItemRole: { color: 'rgba(255,255,255,0.3)', fontSize: 11 },

  infoBox: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: 'rgba(162,155,254,0.06)', borderRadius: 10, padding: 12, marginTop: 16, borderWidth: 1, borderColor: 'rgba(162,155,254,0.15)' },
  infoBoxText: { color: 'rgba(255,255,255,0.4)', fontSize: 12, flex: 1, lineHeight: 18 },

  createBtn: { marginTop: 20, borderRadius: 15, overflow: 'hidden', height: 52 },
  createBtnGrad: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  createBtnText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
});