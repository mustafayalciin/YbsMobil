import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet, Text, View, ScrollView, TouchableOpacity,
  Dimensions, Platform, Modal, TextInput, Alert, ActivityIndicator,
  LayoutAnimation, UIManager
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const { width } = Dimensions.get('window');

const THEME = {
  bg: ['#0f0c29', '#302b63'],
  card: 'rgba(255, 255, 255, 0.05)',
  border: 'rgba(255, 255, 255, 0.1)',
  accent: '#a29bfe',
  success: '#2ecc71',
  warning: '#f1c40f',
  danger: '#e74c3c',
  purple: '#6c5ce7',
  pink: '#fd79a8',
  orange: '#e17055',
  blue: '#74b9ff',
};

const BACKEND_URL = Platform.OS === 'web' ? 'http://localhost:5000' : 'http://172.20.10.2:5000';

const REPORT_TYPES = {
  performance: { label: 'Performans', icon: 'chart-line', color: THEME.accent },
  ticket_summary: { label: 'Talep Özeti', icon: 'ticket-confirmation', color: THEME.success },
  asset_report: { label: 'Varlık Raporu', icon: 'database', color: THEME.warning },
  custom: { label: 'Özel Rapor', icon: 'file-document-edit', color: THEME.pink },
};

const MONTH_NAMES = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

// ============================================
// ÖZET KART BİLEŞENİ
// ============================================
const SummaryCard = ({ title, value, icon, color }) => (
  <View style={styles.summaryCard}>
    <View style={[styles.summaryIconBox, { backgroundColor: color + '25' }]}>
      <MaterialCommunityIcons name={icon} size={22} color={color} />
    </View>
    <Text style={styles.summaryValue}>{value}</Text>
    <Text style={styles.summaryTitle}>{title}</Text>
  </View>
);

// ============================================
// YILDIZ DEĞERLENDİRME BİLEŞENİ
// ============================================
const StarRating = ({ score, size = 14 }) => {
  const stars = [];
  const fullStars = Math.floor(score);
  const hasHalf = score - fullStars >= 0.5;
  for (let i = 0; i < 5; i++) {
    if (i < fullStars) {
      stars.push(<MaterialCommunityIcons key={i} name="star" size={size} color="#f1c40f" />);
    } else if (i === fullStars && hasHalf) {
      stars.push(<MaterialCommunityIcons key={i} name="star-half-full" size={size} color="#f1c40f" />);
    } else {
      stars.push(<MaterialCommunityIcons key={i} name="star-outline" size={size} color="rgba(255,255,255,0.2)" />);
    }
  }
  return <View style={{ flexDirection: 'row', gap: 2 }}>{stars}</View>;
};

// ============================================
// RAPOR KARTI BİLEŞENİ
// ============================================
const ReportCard = ({ report, isManager, onGrantAccess, onRevokeAccess, onDelete, expanded, onToggle }) => {
  const typeInfo = REPORT_TYPES[report.type] || REPORT_TYPES.custom;
  const [year, month] = (report.period || '').split('-').map(Number);
  const periodLabel = month && year ? `${MONTH_NAMES[month - 1]} ${year}` : report.period;

  return (
    <View style={styles.reportCard}>
      <TouchableOpacity onPress={onToggle} activeOpacity={0.8}>
        {/* Kart Başlığı */}
        <View style={styles.reportHeader}>
          <View style={[styles.reportTypeIcon, { backgroundColor: typeInfo.color + '20' }]}>
            <MaterialCommunityIcons name={typeInfo.icon} size={20} color={typeInfo.color} />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.reportTitle} numberOfLines={1}>{report.title}</Text>
            <View style={styles.reportMeta}>
              <View style={[styles.typeBadge, { backgroundColor: typeInfo.color + '20' }]}>
                <Text style={[styles.typeBadgeText, { color: typeInfo.color }]}>{typeInfo.label}</Text>
              </View>
              <Text style={styles.periodText}>📅 {periodLabel}</Text>
            </View>
          </View>
          <MaterialCommunityIcons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={22}
            color="rgba(255,255,255,0.4)"
          />
        </View>
      </TouchableOpacity>

      {/* Genişletilmiş İçerik */}
      {expanded && (
        <View style={styles.reportBody}>
          <View style={styles.divider} />

          {/* Hedef Admin */}
          <View style={styles.metaRow}>
            <MaterialCommunityIcons name="account" size={16} color={THEME.accent} />
            <Text style={styles.metaLabel}>Personel:</Text>
            <Text style={styles.metaValue}>{report.targetAdmin?.name || '-'}</Text>
          </View>

          {/* Oluşturan */}
          <View style={styles.metaRow}>
            <MaterialCommunityIcons name="account-tie" size={16} color={THEME.purple} />
            <Text style={styles.metaLabel}>Oluşturan:</Text>
            <Text style={styles.metaValue}>{report.createdBy?.name || '-'}</Text>
          </View>

          {/* Performans Metrikleri */}
          {report.data && (
            <View style={styles.metricsGrid}>
              <View style={styles.metricItem}>
                <Text style={styles.metricValue}>{report.data.totalTickets || 0}</Text>
                <Text style={styles.metricLabel}>Toplam Talep</Text>
              </View>
              <View style={styles.metricItem}>
                <Text style={[styles.metricValue, { color: THEME.success }]}>{report.data.resolvedTickets || 0}</Text>
                <Text style={styles.metricLabel}>Çözülen</Text>
              </View>
              <View style={styles.metricItem}>
                <Text style={[styles.metricValue, { color: THEME.blue }]}>{report.data.avgResolutionTime || 0} Sa</Text>
                <Text style={styles.metricLabel}>Ort. Süre</Text>
              </View>
              <View style={styles.metricItem}>
                <StarRating score={report.data.satisfactionScore || 0} />
                <Text style={styles.metricLabel}>Puan</Text>
              </View>
            </View>
          )}

          {/* Performans Çubuğu */}
          {report.data && report.data.totalTickets > 0 && (
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>Çözüm Oranı</Text>
                <Text style={styles.progressPercent}>
                  %{Math.round((report.data.resolvedTickets / report.data.totalTickets) * 100)}
                </Text>
              </View>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, {
                  width: `${(report.data.resolvedTickets / report.data.totalTickets) * 100}%`,
                  backgroundColor: THEME.success
                }]} />
              </View>
            </View>
          )}

          {/* Notlar */}
          {report.data?.notes ? (
            <View style={styles.notesBox}>
              <MaterialCommunityIcons name="note-text" size={14} color={THEME.warning} />
              <Text style={styles.notesText}>{report.data.notes}</Text>
            </View>
          ) : null}

          {/* Yetki Bilgisi */}
          {isManager && report.allowedAdmins && report.allowedAdmins.length > 0 && (
            <View style={styles.accessSection}>
              <Text style={styles.accessTitle}>
                <MaterialCommunityIcons name="shield-key" size={14} color={THEME.accent} /> Erişim Yetkisi
              </Text>
              <View style={styles.accessList}>
                {report.allowedAdmins.map((admin) => (
                  <View key={admin._id} style={styles.accessChip}>
                    <Text style={styles.accessChipText}>{admin.name}</Text>
                    <TouchableOpacity onPress={() => onRevokeAccess(report._id, admin._id)}>
                      <MaterialCommunityIcons name="close-circle" size={16} color={THEME.danger} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Manager Aksiyonları */}
          {isManager && (
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: THEME.accent + '20' }]}
                onPress={() => onGrantAccess(report)}
              >
                <MaterialCommunityIcons name="account-key" size={16} color={THEME.accent} />
                <Text style={[styles.actionBtnText, { color: THEME.accent }]}>Yetki Ver</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: THEME.danger + '20' }]}
                onPress={() => onDelete(report._id)}
              >
                <MaterialCommunityIcons name="delete" size={16} color={THEME.danger} />
                <Text style={[styles.actionBtnText, { color: THEME.danger }]}>Sil</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Tarih */}
          <Text style={styles.dateText}>
            Oluşturulma: {new Date(report.createdAt).toLocaleDateString('tr-TR')}
          </Text>
        </View>
      )}
    </View>
  );
};

// ============================================
// ANA RAPORLAR EKRANI
// ============================================
export default function ReportsScreen() {
  const [userInfo, setUserInfo] = useState(null);
  const [reports, setReports] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  // Modal States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showGrantModal, setShowGrantModal] = useState(false);
  const [showAutoModal, setShowAutoModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);

  // Create Form States
  const [formTitle, setFormTitle] = useState('');
  const [formType, setFormType] = useState('performance');
  const [formPeriod, setFormPeriod] = useState('');
  const [formTargetAdmin, setFormTargetAdmin] = useState('');
  const [formTotalTickets, setFormTotalTickets] = useState('');
  const [formResolvedTickets, setFormResolvedTickets] = useState('');
  const [formAvgTime, setFormAvgTime] = useState('');
  const [formScore, setFormScore] = useState('');
  const [formNotes, setFormNotes] = useState('');

  // Auto-generate States
  const [autoTargetAdmin, setAutoTargetAdmin] = useState('');
  const [autoPeriod, setAutoPeriod] = useState('');

  // Filter State
  const [filterType, setFilterType] = useState('all');

  const isManager = userInfo?.role === 'MANAGER';

  const getAuthHeader = useCallback(async () => {
    const stored = await AsyncStorage.getItem('userInfo');
    if (stored) {
      const user = JSON.parse(stored);
      return { headers: { Authorization: `Bearer ${user.token}` } };
    }
    return {};
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const stored = await AsyncStorage.getItem('userInfo');
      if (stored) {
        const user = JSON.parse(stored);
        setUserInfo(user);
        const authHeader = { headers: { Authorization: `Bearer ${user.token}` } };

        const reportsRes = await axios.get(`${BACKEND_URL}/api/reports`, authHeader);
        setReports(reportsRes.data);

        if (user.role === 'MANAGER') {
          try {
            const adminsRes = await axios.get(`${BACKEND_URL}/api/reports/admins`, authHeader);
            setAdmins(adminsRes.data);
          } catch (e) {
            console.log('Admin listesi alınamadı:', e);
          }
        }
      }
    } catch (error) {
      console.log('Raporlar veri hatası:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Filtrele
  const filteredReports = filterType === 'all'
    ? reports
    : reports.filter(r => r.type === filterType);

  // Özet istatistikler
  const totalReports = reports.length;
  const now = new Date();
  const currentPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const thisMonthReports = reports.filter(r => r.period === currentPeriod).length;
  const draftReports = reports.filter(r => r.status === 'draft').length;

  // Toggle expand
  const toggleExpand = (id) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedId(expandedId === id ? null : id);
  };

  // ==========================================
  // RAPOR OLUŞTUR
  // ==========================================
  const handleCreateReport = async () => {
    if (!formTitle || !formPeriod || !formTargetAdmin) {
      Alert.alert('Hata', 'Lütfen zorunlu alanları doldurun');
      return;
    }
    try {
      const authHeader = await getAuthHeader();
      await axios.post(`${BACKEND_URL}/api/reports`, {
        title: formTitle,
        type: formType,
        period: formPeriod,
        targetAdmin: formTargetAdmin,
        data: {
          totalTickets: Number(formTotalTickets) || 0,
          resolvedTickets: Number(formResolvedTickets) || 0,
          avgResolutionTime: Number(formAvgTime) || 0,
          satisfactionScore: Number(formScore) || 3,
          notes: formNotes,
        }
      }, authHeader);

      setShowCreateModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      Alert.alert('Hata', error.response?.data?.message || 'Rapor oluşturulamadı');
    }
  };

  // ==========================================
  // OTOMATİK RAPOR OLUŞTUR
  // ==========================================
  const handleAutoGenerate = async () => {
    if (!autoTargetAdmin || !autoPeriod) {
      Alert.alert('Hata', 'Lütfen personel ve dönem seçin');
      return;
    }
    try {
      const authHeader = await getAuthHeader();
      await axios.post(`${BACKEND_URL}/api/reports/auto-generate`, {
        targetAdminId: autoTargetAdmin,
        period: autoPeriod,
      }, authHeader);

      setShowAutoModal(false);
      setAutoTargetAdmin('');
      setAutoPeriod('');
      fetchData();
    } catch (error) {
      Alert.alert('Hata', error.response?.data?.message || 'Otomatik rapor oluşturulamadı');
    }
  };

  // ==========================================
  // YETKİ VER
  // ==========================================
  const handleGrantAccess = (report) => {
    setSelectedReport(report);
    setShowGrantModal(true);
  };

  const grantAccessToAdmin = async (adminId) => {
    try {
      const authHeader = await getAuthHeader();
      await axios.put(`${BACKEND_URL}/api/reports/${selectedReport._id}/grant`, { adminId }, authHeader);
      setShowGrantModal(false);
      fetchData();
    } catch (error) {
      Alert.alert('Hata', 'Yetki verilemedi');
    }
  };

  // ==========================================
  // YETKİ KALDIR
  // ==========================================
  const handleRevokeAccess = async (reportId, adminId) => {
    try {
      const authHeader = await getAuthHeader();
      await axios.put(`${BACKEND_URL}/api/reports/${reportId}/revoke`, { adminId }, authHeader);
      fetchData();
    } catch (error) {
      Alert.alert('Hata', 'Yetki kaldırılamadı');
    }
  };

  // ==========================================
  // RAPOR SİL
  // ==========================================
  const handleDelete = async (reportId) => {
    try {
      const authHeader = await getAuthHeader();
      await axios.delete(`${BACKEND_URL}/api/reports/${reportId}`, authHeader);
      fetchData();
    } catch (error) {
      Alert.alert('Hata', 'Rapor silinemedi');
    }
  };

  const resetForm = () => {
    setFormTitle(''); setFormType('performance'); setFormPeriod('');
    setFormTargetAdmin(''); setFormTotalTickets(''); setFormResolvedTickets('');
    setFormAvgTime(''); setFormScore(''); setFormNotes('');
  };

  // ==========================================
  // LOADING
  // ==========================================
  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={THEME.accent} />
        <Text style={{ color: 'rgba(255,255,255,0.5)', marginTop: 12 }}>Raporlar yükleniyor...</Text>
      </View>
    );
  }

  // ==========================================
  // RENDER
  // ==========================================
  return (
    <View style={{ flex: 1 }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollInner}>

        {/* BAŞLIK */}
        <View style={styles.headerSection}>
          <View>
            <Text style={styles.pageTitle}>📊 Raporlar</Text>
            <Text style={styles.pageSubtitle}>
              {isManager ? 'Tüm personel raporlarını yönetin' : 'Performans raporlarınız'}
            </Text>
          </View>
        </View>

        {/* ÖZET KARTLARI */}
        <View style={styles.summaryGrid}>
          <SummaryCard title="Toplam Rapor" value={String(totalReports)} icon="file-chart" color={THEME.accent} />
          <SummaryCard title="Bu Ay" value={String(thisMonthReports)} icon="calendar-month" color={THEME.success} />
          <SummaryCard title="Taslak" value={String(draftReports)} icon="file-clock" color={THEME.warning} />
        </View>

        {/* MANAGER AKSİYON BUTONLARI */}
        {isManager && (
          <View style={styles.managerActions}>
            <TouchableOpacity
              style={styles.createBtn}
              onPress={() => setShowCreateModal(true)}
              activeOpacity={0.8}
            >
              <LinearGradient colors={['#6366f1', '#a855f7']} style={styles.createBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <MaterialCommunityIcons name="plus-circle" size={20} color="#fff" />
                <Text style={styles.createBtnText}>Rapor Oluştur</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.autoBtn}
              onPress={() => setShowAutoModal(true)}
              activeOpacity={0.8}
            >
              <LinearGradient colors={['#00b894', '#00cec9']} style={styles.createBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <MaterialCommunityIcons name="auto-fix" size={20} color="#fff" />
                <Text style={styles.createBtnText}>Otomatik Oluştur</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {/* FİLTRE */}
        <View style={styles.filterRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity
              style={[styles.filterChip, filterType === 'all' && styles.filterChipActive]}
              onPress={() => setFilterType('all')}
            >
              <Text style={[styles.filterChipText, filterType === 'all' && styles.filterChipTextActive]}>Tümü</Text>
            </TouchableOpacity>
            {Object.entries(REPORT_TYPES).map(([key, val]) => (
              <TouchableOpacity
                key={key}
                style={[styles.filterChip, filterType === key && styles.filterChipActive]}
                onPress={() => setFilterType(key)}
              >
                <MaterialCommunityIcons name={val.icon} size={14} color={filterType === key ? '#fff' : val.color} />
                <Text style={[styles.filterChipText, filterType === key && styles.filterChipTextActive]}>{val.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* RAPOR LİSTESİ */}
        {filteredReports.length > 0 ? (
          filteredReports.map((report) => (
            <ReportCard
              key={report._id}
              report={report}
              isManager={isManager}
              onGrantAccess={handleGrantAccess}
              onRevokeAccess={handleRevokeAccess}
              onDelete={handleDelete}
              expanded={expandedId === report._id}
              onToggle={() => toggleExpand(report._id)}
            />
          ))
        ) : (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="file-search" size={60} color="rgba(255,255,255,0.1)" />
            <Text style={styles.emptyText}>Henüz rapor bulunmuyor</Text>
            {isManager && (
              <Text style={styles.emptySubtext}>Yukarıdaki butonlarla rapor oluşturabilirsiniz</Text>
            )}
          </View>
        )}
      </ScrollView>

      {/* ==========================================
          RAPOR OLUŞTURMA MODALI
          ========================================== */}
      <Modal visible={showCreateModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>📋 Yeni Rapor Oluştur</Text>
                <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                  <MaterialCommunityIcons name="close" size={24} color="rgba(255,255,255,0.5)" />
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Rapor Başlığı *</Text>
              <TextInput
                style={styles.modalInput}
                value={formTitle}
                onChangeText={setFormTitle}
                placeholder="ör: Mayıs 2025 Performans"
                placeholderTextColor="#555"
              />

              <Text style={styles.inputLabel}>Rapor Türü *</Text>
              <View style={styles.typeSelector}>
                {Object.entries(REPORT_TYPES).map(([key, val]) => (
                  <TouchableOpacity
                    key={key}
                    style={[styles.typeOption, formType === key && { borderColor: val.color, backgroundColor: val.color + '15' }]}
                    onPress={() => setFormType(key)}
                  >
                    <MaterialCommunityIcons name={val.icon} size={18} color={formType === key ? val.color : 'rgba(255,255,255,0.3)'} />
                    <Text style={[styles.typeOptionText, formType === key && { color: val.color }]}>{val.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Dönem * (YYYY-AA)</Text>
              <TextInput
                style={styles.modalInput}
                value={formPeriod}
                onChangeText={setFormPeriod}
                placeholder="ör: 2025-05"
                placeholderTextColor="#555"
              />

              <Text style={styles.inputLabel}>Hedef Personel *</Text>
              <View style={styles.adminSelector}>
                {admins.map((admin) => (
                  <TouchableOpacity
                    key={admin._id}
                    style={[styles.adminOption, formTargetAdmin === admin._id && styles.adminOptionActive]}
                    onPress={() => setFormTargetAdmin(admin._id)}
                  >
                    <View style={styles.adminAvatar}>
                      <Text style={styles.adminAvatarText}>{admin.name.charAt(0).toUpperCase()}</Text>
                    </View>
                    <View>
                      <Text style={[styles.adminName, formTargetAdmin === admin._id && { color: '#fff' }]}>{admin.name}</Text>
                      <Text style={styles.adminRole}>{admin.role}</Text>
                    </View>
                    {formTargetAdmin === admin._id && (
                      <MaterialCommunityIcons name="check-circle" size={18} color={THEME.success} style={{ marginLeft: 'auto' }} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Performans Metrikleri</Text>
              <View style={styles.metricsForm}>
                <View style={styles.metricFormRow}>
                  <View style={styles.metricFormItem}>
                    <Text style={styles.metricFormLabel}>Toplam Talep</Text>
                    <TextInput style={styles.metricInput} value={formTotalTickets} onChangeText={setFormTotalTickets} keyboardType="numeric" placeholder="0" placeholderTextColor="#555" />
                  </View>
                  <View style={styles.metricFormItem}>
                    <Text style={styles.metricFormLabel}>Çözülen</Text>
                    <TextInput style={styles.metricInput} value={formResolvedTickets} onChangeText={setFormResolvedTickets} keyboardType="numeric" placeholder="0" placeholderTextColor="#555" />
                  </View>
                </View>
                <View style={styles.metricFormRow}>
                  <View style={styles.metricFormItem}>
                    <Text style={styles.metricFormLabel}>Ort. Süre (Sa)</Text>
                    <TextInput style={styles.metricInput} value={formAvgTime} onChangeText={setFormAvgTime} keyboardType="numeric" placeholder="0" placeholderTextColor="#555" />
                  </View>
                  <View style={styles.metricFormItem}>
                    <Text style={styles.metricFormLabel}>Puan (1-5)</Text>
                    <TextInput style={styles.metricInput} value={formScore} onChangeText={setFormScore} keyboardType="numeric" placeholder="3" placeholderTextColor="#555" />
                  </View>
                </View>
              </View>

              <Text style={styles.inputLabel}>Notlar</Text>
              <TextInput
                style={[styles.modalInput, { height: 80, textAlignVertical: 'top' }]}
                value={formNotes}
                onChangeText={setFormNotes}
                multiline
                placeholder="Rapor notları..."
                placeholderTextColor="#555"
              />

              <TouchableOpacity onPress={handleCreateReport} activeOpacity={0.8}>
                <LinearGradient colors={['#6366f1', '#a855f7']} style={styles.submitBtn}>
                  <MaterialCommunityIcons name="check" size={20} color="#fff" />
                  <Text style={styles.submitBtnText}>Raporu Oluştur</Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ==========================================
          OTOMATİK RAPOR MODALI
          ========================================== */}
      <Modal visible={showAutoModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '60%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>⚡ Otomatik Performans Raporu</Text>
              <TouchableOpacity onPress={() => setShowAutoModal(false)}>
                <MaterialCommunityIcons name="close" size={24} color="rgba(255,255,255,0.5)" />
              </TouchableOpacity>
            </View>

            <Text style={styles.autoDescription}>
              Ticket verilerine dayanarak seçilen personelin belirtilen dönemdeki performans raporunu otomatik oluşturur.
            </Text>

            <Text style={styles.inputLabel}>Personel Seçin *</Text>
            <View style={styles.adminSelector}>
              {admins.filter(a => a.role === 'ADMIN').map((admin) => (
                <TouchableOpacity
                  key={admin._id}
                  style={[styles.adminOption, autoTargetAdmin === admin._id && styles.adminOptionActive]}
                  onPress={() => setAutoTargetAdmin(admin._id)}
                >
                  <View style={styles.adminAvatar}>
                    <Text style={styles.adminAvatarText}>{admin.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <Text style={[styles.adminName, autoTargetAdmin === admin._id && { color: '#fff' }]}>{admin.name}</Text>
                  {autoTargetAdmin === admin._id && (
                    <MaterialCommunityIcons name="check-circle" size={18} color={THEME.success} style={{ marginLeft: 'auto' }} />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>Dönem * (YYYY-AA)</Text>
            <TextInput
              style={styles.modalInput}
              value={autoPeriod}
              onChangeText={setAutoPeriod}
              placeholder="ör: 2025-05"
              placeholderTextColor="#555"
            />

            <TouchableOpacity onPress={handleAutoGenerate} activeOpacity={0.8}>
              <LinearGradient colors={['#00b894', '#00cec9']} style={styles.submitBtn}>
                <MaterialCommunityIcons name="auto-fix" size={20} color="#fff" />
                <Text style={styles.submitBtnText}>Raporu Oluştur</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ==========================================
          YETKİ VERME MODALI
          ========================================== */}
      <Modal visible={showGrantModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '50%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>🔑 Erişim Yetkisi Ver</Text>
              <TouchableOpacity onPress={() => setShowGrantModal(false)}>
                <MaterialCommunityIcons name="close" size={24} color="rgba(255,255,255,0.5)" />
              </TouchableOpacity>
            </View>

            <Text style={styles.autoDescription}>
              "{selectedReport?.title}" raporuna erişim yetkisi vermek istediğiniz personeli seçin.
            </Text>

            <ScrollView>
              {admins
                .filter(a => !selectedReport?.allowedAdmins?.some(aa => aa._id === a._id))
                .map((admin) => (
                  <TouchableOpacity
                    key={admin._id}
                    style={styles.grantAdminOption}
                    onPress={() => grantAccessToAdmin(admin._id)}
                  >
                    <View style={styles.adminAvatar}>
                      <Text style={styles.adminAvatarText}>{admin.name.charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.adminName}>{admin.name}</Text>
                      <Text style={styles.adminRole}>{admin.role} • {admin.email}</Text>
                    </View>
                    <View style={styles.grantIcon}>
                      <MaterialCommunityIcons name="key-plus" size={20} color={THEME.success} />
                    </View>
                  </TouchableOpacity>
                ))}
              {admins.filter(a => !selectedReport?.allowedAdmins?.some(aa => aa._id === a._id)).length === 0 && (
                <Text style={styles.emptyText}>Tüm personele zaten yetki verilmiş</Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ============================================
// STYLES
// ============================================
const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', minHeight: 300 },
  scrollInner: { paddingBottom: 100, paddingHorizontal: 15 },

  // Header
  headerSection: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, marginTop: 10 },
  pageTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  pageSubtitle: { color: 'rgba(255,255,255,0.4)', fontSize: 13, marginTop: 4 },

  // Summary Cards
  summaryGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, gap: 10 },
  summaryCard: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 18, padding: 14,
    alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  summaryIconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  summaryValue: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  summaryTitle: { color: 'rgba(255,255,255,0.4)', fontSize: 10, marginTop: 4 },

  // Manager Actions
  managerActions: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  createBtn: { flex: 1, borderRadius: 15, overflow: 'hidden' },
  autoBtn: { flex: 1, borderRadius: 15, overflow: 'hidden' },
  createBtnGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, gap: 8 },
  createBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },

  // Filter
  filterRow: { marginBottom: 18 },
  filterChip: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)', marginRight: 8, gap: 6,
  },
  filterChipActive: { backgroundColor: THEME.accent + '30', borderColor: THEME.accent },
  filterChipText: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: '600' },
  filterChipTextActive: { color: '#fff' },

  // Report Card
  reportCard: {
    backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 20, marginBottom: 14,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', overflow: 'hidden',
  },
  reportHeader: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  reportTypeIcon: { width: 42, height: 42, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  reportTitle: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  reportMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 8 },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  typeBadgeText: { fontSize: 10, fontWeight: 'bold' },
  periodText: { color: 'rgba(255,255,255,0.4)', fontSize: 11 },

  // Report Body
  reportBody: { paddingHorizontal: 16, paddingBottom: 16 },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginBottom: 14 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  metaLabel: { color: 'rgba(255,255,255,0.4)', fontSize: 12 },
  metaValue: { color: '#fff', fontSize: 12, fontWeight: '600' },

  // Metrics Grid
  metricsGrid: {
    flexDirection: 'row', justifyContent: 'space-between', marginTop: 12,
    backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 14, padding: 14,
  },
  metricItem: { alignItems: 'center', flex: 1 },
  metricValue: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  metricLabel: { color: 'rgba(255,255,255,0.35)', fontSize: 9, marginTop: 4 },

  // Progress Bar
  progressSection: { marginTop: 14 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 11 },
  progressPercent: { color: THEME.success, fontSize: 12, fontWeight: 'bold' },
  progressBar: { height: 6, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 3 },
  progressFill: { height: '100%', borderRadius: 3 },

  // Notes
  notesBox: {
    flexDirection: 'row', alignItems: 'flex-start', marginTop: 12, gap: 8,
    backgroundColor: 'rgba(241,196,15,0.08)', borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: 'rgba(241,196,15,0.15)',
  },
  notesText: { color: 'rgba(255,255,255,0.6)', fontSize: 12, flex: 1, lineHeight: 18 },

  // Access Section
  accessSection: { marginTop: 14 },
  accessTitle: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: '600', marginBottom: 8 },
  accessList: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  accessChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(162,155,254,0.1)', paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 8, borderWidth: 1, borderColor: 'rgba(162,155,254,0.2)',
  },
  accessChipText: { color: THEME.accent, fontSize: 11, fontWeight: '600' },

  // Action Row
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 12, gap: 6 },
  actionBtnText: { fontSize: 12, fontWeight: 'bold' },

  // Date
  dateText: { color: 'rgba(255,255,255,0.2)', fontSize: 10, marginTop: 12, textAlign: 'right' },

  // Empty State
  emptyState: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { color: 'rgba(255,255,255,0.3)', fontSize: 15, marginTop: 16 },
  emptySubtext: { color: 'rgba(255,255,255,0.2)', fontSize: 12, marginTop: 6 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: '#1a1a2e', borderTopLeftRadius: 30, borderTopRightRadius: 30,
    padding: 24, maxHeight: '85%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },

  inputLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 12, marginBottom: 8, marginTop: 14, marginLeft: 4 },
  modalInput: {
    backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 12, padding: 14, color: '#fff',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', fontSize: 14,
  },

  // Type Selector
  typeSelector: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeOption: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 12, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  typeOptionText: { color: 'rgba(255,255,255,0.4)', fontSize: 12, fontWeight: '600' },

  // Admin Selector
  adminSelector: { gap: 6 },
  adminOption: {
    flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12,
    borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  adminOptionActive: { borderColor: THEME.accent, backgroundColor: THEME.accent + '10' },
  adminAvatar: {
    width: 32, height: 32, borderRadius: 10, backgroundColor: THEME.purple + '30',
    justifyContent: 'center', alignItems: 'center',
  },
  adminAvatarText: { color: THEME.purple, fontWeight: 'bold', fontSize: 14 },
  adminName: { color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: '600' },
  adminRole: { color: 'rgba(255,255,255,0.3)', fontSize: 10 },

  // Metrics Form
  metricsForm: { gap: 10 },
  metricFormRow: { flexDirection: 'row', gap: 10 },
  metricFormItem: { flex: 1 },
  metricFormLabel: { color: 'rgba(255,255,255,0.4)', fontSize: 10, marginBottom: 4 },
  metricInput: {
    backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 10, padding: 10, color: '#fff',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', textAlign: 'center',
  },

  // Submit Button
  submitBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 16, borderRadius: 15, marginTop: 20, gap: 8,
  },
  submitBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },

  // Auto Description
  autoDescription: { color: 'rgba(255,255,255,0.4)', fontSize: 13, lineHeight: 20, marginBottom: 10 },

  // Grant Modal
  grantAdminOption: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
    borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(0,0,0,0.2)', marginBottom: 8,
  },
  grantIcon: {
    width: 36, height: 36, borderRadius: 12, backgroundColor: 'rgba(46,204,113,0.15)',
    justifyContent: 'center', alignItems: 'center',
  },
});
