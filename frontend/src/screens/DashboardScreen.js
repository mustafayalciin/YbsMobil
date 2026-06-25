//screens/DashboardScreen.js
import React, { useState, useCallback } from 'react';
import {
  StyleSheet, Text, View, ScrollView, TouchableOpacity,
  Dimensions, Platform, StatusBar, LayoutAnimation, UIManager,
  ActivityIndicator
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useFocusEffect } from '@react-navigation/native';
import { BACKEND_URL } from '../config';
import { requestNotificationPermissionsAsync, showLocalNotification } from '../utils/notifications';

import CreateTicketScreen from './CreateTicketScreen';
import TicketsScreen from './TicketsScreen';
import AssetsScreen from './AssetsScreen';
import ProfileScreen from './ProfileScreen';
import ReportsScreen from './ReportsScreen';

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
  navBg: '#1a1a2e'
};

// ============================================================
// ORTAK YARDIMCI FONKSİYONLAR
// ============================================================
const getPriorityColor = (p) => ({ Kritik: '#e74c3c', Yüksek: '#e67e22', Orta: '#f1c40f', Düşük: '#2ecc71' }[p] || '#a29bfe');
const getStatusColor = (s) => ({ 'Onay Bekliyor': '#f1c40f', 'Onaylandı': '#6366f1', 'İşlemde': '#e67e22', 'Çözüldü': '#2ecc71', 'Reddedildi': '#e74c3c' }[s] || '#a29bfe');

// ============================================================
// ORTAK BİLEŞENLER
// ============================================================
const TabItem = ({ label, icon, name, activeTab, setActiveTab }) => {
  const isActive = activeTab === name;
  return (
    <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab(name)} activeOpacity={0.7}>
      <MaterialCommunityIcons name={icon} size={22} color={isActive ? THEME.accent : 'rgba(255,255,255,0.4)'} />
      <Text style={[styles.tabLabel, { color: isActive ? THEME.accent : 'rgba(255,255,255,0.4)' }]} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const FAQItem = ({ question, answer }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <TouchableOpacity
      style={[styles.faqCard, isOpen && styles.faqCardActive]}
      onPress={() => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setIsOpen(!isOpen); }}
      activeOpacity={0.8}
    >
      <View style={styles.faqHeader}>
        <Text style={[styles.faqQuestion, isOpen && { color: '#a29bfe' }]}>{question}</Text>
        <MaterialCommunityIcons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={isOpen ? '#a29bfe' : 'rgba(255,255,255,0.4)'} />
      </View>
      {isOpen && (
        <View style={styles.faqAnswerContainer}>
          <View style={styles.faqDivider} />
          <Text style={styles.faqAnswer}>{answer}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

// ============================================================
// ADMIN / MANAGER ANASAYFA
// ============================================================
function AdminHome({ stats, loading }) {
  const maxBarValue = Math.max(...(stats.categoryStats || []).map(c => c.open + c.closed), 1);

  if (loading) return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 }}>
      <ActivityIndicator size="large" color={THEME.accent} />
    </View>
  );

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollInner}>
      <Text style={styles.sectionTitle}>HelpUP Çözüm Paneli</Text>

      {/* İstatistik Kartları */}
      <View style={styles.statGrid}>
        {[
          { title: 'Açık Talep',   value: String(stats.openTickets),        sub: 'Canlı',   icon: 'ticket-confirmation-outline', color: THEME.accent },
          { title: 'Ort. Çözüm',  value: `${stats.avgResolutionHours} Sa`, sub: 'Bugün',  icon: 'clock-check-outline',          color: THEME.success },
          { title: 'Kapatılan',   value: String(stats.closedTickets),       sub: 'Toplam', icon: 'check-circle-outline',         color: THEME.warning },
        ].map((s) => (
          <View key={s.title} style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: s.color + '20' }]}>
              <MaterialCommunityIcons name={s.icon} size={20} color={s.color} />
            </View>
            <Text style={styles.statTitle}>{s.title}</Text>
            <Text style={styles.statValue}>{s.value}</Text>
            <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: s.color }]} />
              <Text style={styles.statusText}>{s.sub}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Grafik */}
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Talep Durum Dağılımı</Text>
        <View style={styles.dummyChart}>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#a29bfe' }]} /><Text style={styles.legendText}>Açık</Text></View>
            <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#2ecc71' }]} /><Text style={styles.legendText}>Çözüldü</Text></View>
          </View>
          <View style={styles.barContainer}>
            {(stats.categoryStats || []).length > 0 ? (
              [...stats.categoryStats]
                .sort((a, b) => (a._id || '').localeCompare(b._id || ''))
                .map((cat, i) => {
                  const colors = ['#a29bfe', '#2ecc71', '#e74c3c', '#f1c40f', '#e67e22', '#9b59b6'];
                  const barHeight = Math.max(((cat.open + cat.closed) / maxBarValue) * 200, 10);
                  return (
                    <View key={i} style={{ alignItems: 'center' }}>
                      <Text style={{ color: '#fff', fontSize: 11, fontWeight: 'bold', marginBottom: 6 }}>
                        {cat.open + cat.closed}
                      </Text>
                      <View style={[styles.bar, { height: barHeight, backgroundColor: colors[i % colors.length] }]} />
                      <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 10, marginTop: 6 }} numberOfLines={1}>
                        {(cat._id || '').substring(0, 8)}
                      </Text>
                    </View>
                  );
                })
            ) : (
              <Text style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12 }}>Henüz veri yok</Text>
            )}
          </View>
        </View>
      </View>

      {/* Son Aktif Talepler */}
      <View style={styles.tableCard}>
        <Text style={styles.chartTitle}>Son Aktif Talepler</Text>
        {(stats.recentTickets || []).length > 0 ? (
          stats.recentTickets.map((ticket, i) => (
            <View key={ticket._id || i} style={styles.tableRow}>
              <Text style={[styles.rowText, { flex: 2 }]}>{ticket.category}</Text>
              <Text style={[styles.rowText, { flex: 1, color: getPriorityColor(ticket.priority) }]}>{ticket.priority}</Text>
              <View style={[styles.statusBadge, { flex: 1, backgroundColor: getStatusColor(ticket.status) + '30' }]}>
                <Text style={[styles.statusBadgeText, { color: getStatusColor(ticket.status) }]}>{ticket.status}</Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={{ color: 'rgba(255,255,255,0.3)', fontSize: 13, textAlign: 'center', paddingVertical: 20 }}>Henüz aktif talep yok</Text>
        )}
      </View>
    </ScrollView>
  );
}

// ============================================================
// USER ANASAYFA
// ============================================================
function UserHome({ userInfo, setActiveTab }) {
  const [myTickets, setMyTickets] = useState([]);
  const [myAssets, setMyAssets] = useState([]);
  const [loading, setLoading] = useState(true);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Günaydın';
    if (h < 18) return 'İyi günler';
    return 'İyi akşamlar';
  };

  useFocusEffect(useCallback(() => {
    fetchData();
  }, []));

  const fetchData = async () => {
    try {
      setLoading(true);
      const [ticketRes, assetRes] = await Promise.all([
        axios.get(`${BACKEND_URL}/api/tickets?creatorId=${userInfo._id}`),
        axios.get(`${BACKEND_URL}/api/assets`),
      ]);
      setMyTickets(ticketRes.data);
      const myName = (userInfo.name || '').toLowerCase();
      setMyAssets(assetRes.data.filter(a => (a.assignedUser || '').toLowerCase() === myName));
    } catch (e) {
      console.log('Kullanıcı dashboard hatası:', e);
    } finally {
      setLoading(false);
    }
  };

  const openCount = myTickets.filter(t => !['Çözüldü', 'Reddedildi'].includes(t.status)).length;
  const resolvedCount = myTickets.filter(t => t.status === 'Çözüldü').length;
  const pendingCount = myTickets.filter(t => t.status === 'Onay Bekliyor').length;
  const recentTickets = [...myTickets].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);

  const initials = (userInfo.name || 'U').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollInner}>

      {/* Karşılama Kartı */}
      <View style={styles.userWelcomeCard}>
        <LinearGradient colors={['rgba(99,102,241,0.3)', 'rgba(168,85,247,0.15)']} style={StyleSheet.absoluteFill} borderRadius={24} />
        <View style={styles.userWelcomeRow}>
          <View>
            <Text style={styles.userGreeting}>{greeting()} 👋</Text>
            <Text style={styles.userWelcomeName}>{userInfo.name}</Text>
            <View style={styles.userRoleBadge}>
              <MaterialCommunityIcons name="account-outline" size={11} color="#a29bfe" />
              <Text style={styles.userRoleText}>Standart Kullanıcı</Text>
            </View>
          </View>
          <View style={styles.userAvatarLarge}>
            <Text style={styles.userAvatarText}>{initials}</Text>
          </View>
        </View>
      </View>

      {/* Talep İstatistikleri */}
      <Text style={styles.sectionLabel}>TALEPLERİM</Text>
      <View style={styles.userStatRow}>
        <View style={[styles.userStatCard, { borderColor: 'rgba(162,155,254,0.3)' }]}>
          <MaterialCommunityIcons name="ticket-outline" size={22} color="#a29bfe" />
          <Text style={[styles.userStatNum, { color: '#a29bfe' }]}>{openCount}</Text>
          <Text style={styles.userStatLabel}>Açık</Text>
        </View>
        <View style={[styles.userStatCard, { borderColor: 'rgba(241,196,15,0.3)' }]}>
          <MaterialCommunityIcons name="clock-outline" size={22} color="#f1c40f" />
          <Text style={[styles.userStatNum, { color: '#f1c40f' }]}>{pendingCount}</Text>
          <Text style={styles.userStatLabel}>Onay Bekliyor</Text>
        </View>
        <View style={[styles.userStatCard, { borderColor: 'rgba(46,204,113,0.3)' }]}>
          <MaterialCommunityIcons name="check-circle-outline" size={22} color="#2ecc71" />
          <Text style={[styles.userStatNum, { color: '#2ecc71' }]}>{resolvedCount}</Text>
          <Text style={styles.userStatLabel}>Çözüldü</Text>
        </View>
      </View>

      {/* Hızlı Aksiyonlar */}
      <Text style={styles.sectionLabel}>HIZLI İŞLEMLER</Text>
      <View style={styles.quickActionsGrid}>
        <TouchableOpacity style={styles.quickActionCard} onPress={() => setActiveTab('Talep Oluştur')}>
          <LinearGradient colors={['#6366f1', '#a855f7']} style={styles.quickActionGrad}>
            <MaterialCommunityIcons name="plus-circle" size={28} color="#fff" />
            <Text style={styles.quickActionText}>Yeni Talep{'\n'}Oluştur</Text>
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickActionCard} onPress={() => setActiveTab('Taleplerim')}>
          <LinearGradient colors={['#0ea5e9', '#6366f1']} style={styles.quickActionGrad}>
            <MaterialCommunityIcons name="ticket-confirmation-outline" size={28} color="#fff" />
            <Text style={styles.quickActionText}>Taleplerim{'\n'}Görüntüle</Text>
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickActionCard} onPress={() => setActiveTab('Varlıklarım')}>
          <LinearGradient colors={['#10b981', '#0ea5e9']} style={styles.quickActionGrad}>
            <MaterialCommunityIcons name="laptop" size={28} color="#fff" />
            <Text style={styles.quickActionText}>Zimmetli{'\n'}Varlıklarım</Text>
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickActionCard} onPress={() => setActiveTab('SSS')}>
          <LinearGradient colors={['#f59e0b', '#ef4444']} style={styles.quickActionGrad}>
            <MaterialCommunityIcons name="frequently-asked-questions" size={28} color="#fff" />
            <Text style={styles.quickActionText}>Yardım{'\n'}ve SSS</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Zimmetli Varlıklar Özet */}
      {myAssets.length > 0 && (
        <>
          <Text style={styles.sectionLabel}>ZİMMETLİ VARLIKLARIM</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
            {myAssets.map((a) => (
              <View key={a._id} style={styles.assetChip}>
                <MaterialCommunityIcons name="laptop" size={16} color="#a29bfe" />
                <View style={{ marginLeft: 8 }}>
                  <Text style={styles.assetChipName}>{a.modelName}</Text>
                  <Text style={styles.assetChipType}>{a.type}</Text>
                </View>
              </View>
            ))}
          </ScrollView>
        </>
      )}

      {/* Son Talepler */}
      <Text style={styles.sectionLabel}>SON TALEPLERİM</Text>
      {loading ? (
        <ActivityIndicator color={THEME.accent} style={{ marginVertical: 20 }} />
      ) : recentTickets.length === 0 ? (
        <View style={styles.emptyTickets}>
          <MaterialCommunityIcons name="ticket-outline" size={40} color="rgba(255,255,255,0.15)" />
          <Text style={styles.emptyTicketsText}>Henüz talep oluşturmadınız</Text>
          <TouchableOpacity style={styles.emptyCreateBtn} onPress={() => setActiveTab('Talep Oluştur')}>
            <Text style={styles.emptyCreateBtnText}>İlk Talebi Oluştur →</Text>
          </TouchableOpacity>
        </View>
      ) : (
        recentTickets.map((t) => (
          <View key={t._id} style={styles.ticketRow}>
            <View style={[styles.ticketPriorityBar, { backgroundColor: getPriorityColor(t.priority) }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.ticketRowCategory}>{t.category}</Text>
              <Text style={styles.ticketRowDate} numberOfLines={1}>
                {t.description?.substring(0, 50)}{t.description?.length > 50 ? '...' : ''}
              </Text>
            </View>
            <View style={[styles.ticketStatusBadge, { backgroundColor: getStatusColor(t.status) + '25' }]}>
              <Text style={[styles.ticketStatusText, { color: getStatusColor(t.status) }]}>{t.status}</Text>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

// ============================================================
// ANA EKRAN
// ============================================================
export default function DashboardScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState('Anasayfa');
  const [userInfo, setUserInfo] = useState(null);
  const [stats, setStats] = useState({ openTickets: 0, closedTickets: 0, avgResolutionHours: 0, categoryStats: [], recentTickets: [] });
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    fetchDashboardData();
  }, [activeTab]));

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const storedUser = await AsyncStorage.getItem('userInfo');
      if (storedUser) {
        const userObj = JSON.parse(storedUser);
        setUserInfo(userObj);
        
        // Izinleri kontrol et
        requestNotificationPermissionsAsync();
      }

      if (activeTab === 'Anasayfa') {
        const response = await axios.get(`${BACKEND_URL}/api/tickets/stats`);
        setStats(response.data);
      }
    } catch (error) {
      console.log('Dashboard veri çekme hatası:', error);
    } finally {
      setLoading(false);
    }
  };

  // --- BİLDİRİM POLLING ---
  React.useEffect(() => {
    let interval;
    if (userInfo && userInfo._id) {
      interval = setInterval(async () => {
        try {
          const res = await axios.get(`${BACKEND_URL}/api/notifications/unread/${userInfo._id}`);
          const unread = res.data;
          unread.forEach(n => {
            showLocalNotification(n.title, n.body);
          });
        } catch (e) {
          // Sessiz hata (polling arka planda çalışır)
        }
      }, 10000); // Her 10 saniyede bir kontrol et
    }
    return () => clearInterval(interval);
  }, [userInfo]);

  const userName = userInfo?.name || 'Kullanıcı';
  const userRole = userInfo?.role || 'USER';
  const isAdmin = userRole === 'ADMIN' || userRole === 'MANAGER';
  const avatarLetter = userName.charAt(0).toUpperCase();

  const renderContent = () => {
    switch (activeTab) {
      case 'Anasayfa':
        return isAdmin
          ? <AdminHome stats={stats} loading={loading} />
          : <UserHome userInfo={userInfo || {}} setActiveTab={setActiveTab} />;

      case 'Taleplerim':
        return <TicketsScreen />;

      case 'Talep Oluştur':
        return <CreateTicketScreen />;

      case 'Varlık Yönetimi':
      case 'Varlıklarım':
        return <AssetsScreen />;

      case 'SSS':
        return (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollInner}>
            <View style={styles.faqTopSection}>
              <MaterialCommunityIcons name="lightbulb-on-outline" size={40} color="#f1c40f" />
              <Text style={styles.sectionTitle}>Sıkça Sorulan Sorular</Text>
              <Text style={styles.subTitle}>Karşılaştığınız sorunların %90'ı için çözümler aşağıdadır.</Text>
            </View>
            <FAQItem question="Bilgisayarım çok yavaş çalışıyor, ne yapmalıyım?" answer="Öncelikle Görev Yöneticisi'ni (Ctrl+Shift+Esc) açarak işlemciyi en çok yoran uygulamaları kontrol edin. Arka planda çalışan gereksiz programları sonlandırın." />
            <FAQItem question="Wi-Fi ağına bağlanamıyorum veya sürekli kopuyor" answer="Cihazınızın Wi-Fi özelliğini kapatıp 10 saniye bekledikten sonra tekrar açın. Sorun devam ediyorsa kayıtlı ağı 'Unut' diyerek şifreyi tekrar girerek bağlanmayı deneyin." />
            <FAQItem question="Outlook e-postalarım gelmiyor / gitmiyor" answer="Outlook'un alt barında 'Çevrimdışı Çalışıyor' ibaresi olup olmadığını kontrol edin. İnternet bağlantınızın aktif olduğunu teyit edin." />
            <FAQItem question="Yazıcıdan çıktı alamıyorum" answer="Yazıcının açık olduğundan ve kağıt tepsisinin dolu olduğundan emin olun. Yazıcı kuyruğunu kontrol ederek takılı kalmış belgeleri iptal edin." />
            <FAQItem question="VPN bağlantısı kuramıyorum (Evden Çalışma)" answer="VPN istemcinizin güncel olduğundan emin olun. Şirket portalından şifrenizi güncelleyerek tekrar deneyin." />
            <FAQItem question="Mavi ekran (Blue Screen) hatası aldım" answer="Bilgisayarı yeniden başlatın. Hata tekrarlarsa ekrandaki Stop Code fotoğrafını çekip IT birimine iletin." />
            <FAQItem question="Şirket hesabı şifremi unuttum / Hesabım kilitlendi" answer="Şirket self-servis portalını kullanabilir veya amirinize danışarak IT biriminin parolanızı resetlemesini talep edebilirsiniz." />
            <FAQItem question="Monitörümde görüntü yok, ekran siyah" answer="Monitörün güç ışığını ve kablo bağlantılarını (HDMI/DP) kontrol edin. Laptop kullanıyorsanız Fn + Projeksiyon tuşuna basarak ekran modunu seçin." />
          </ScrollView>
        );

      case 'Raporlar':
        return (isAdmin)
          ? <ReportsScreen />
          : <View style={styles.centered}><Text style={{ color: '#fff' }}>Bu sayfaya erişim yetkiniz yok</Text></View>;

      case 'Profil':
        return <ProfileScreen navigation={navigation} />;

      default:
        return <View style={styles.centered}><Text style={{ color: '#fff' }}>Sayfa bulunamadı</Text></View>;
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={THEME.bg} style={StyleSheet.absoluteFill} />

      {/* ÜST NAVİGASYON */}
      <View style={styles.topNavbar}>
        <View>
          <Text style={styles.welcomeText}>Hoş geldin,</Text>
          <Text style={styles.userNameText}>{userName}</Text>
        </View>
        <TouchableOpacity style={styles.avatar} onPress={() => setActiveTab('Profil')}>
          <Text style={styles.avatarText}>{avatarLetter}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.mainContent}>
        {renderContent()}
      </View>

      {/* ALT TAB BAR */}
      <View style={styles.bottomTabBar}>
        <TabItem label="Ana Sayfa" icon="home-variant" name="Anasayfa" activeTab={activeTab} setActiveTab={setActiveTab} />
        <TabItem label="Talepler" icon="ticket-confirmation" name="Taleplerim" activeTab={activeTab} setActiveTab={setActiveTab} />
        <TabItem label="Yeni" icon="plus-circle" name="Talep Oluştur" activeTab={activeTab} setActiveTab={setActiveTab} />
        {isAdmin
          ? <TabItem label="Varlıklar" icon="database" name="Varlık Yönetimi" activeTab={activeTab} setActiveTab={setActiveTab} />
          : <TabItem label="Varlıklarım" icon="laptop" name="Varlıklarım" activeTab={activeTab} setActiveTab={setActiveTab} />
        }
        {isAdmin && <TabItem label="Raporlar" icon="chart-bar" name="Raporlar" activeTab={activeTab} setActiveTab={setActiveTab} />}
        <TabItem label="SSS" icon="frequently-asked-questions" name="SSS" activeTab={activeTab} setActiveTab={setActiveTab} />
      </View>
    </View>
  );
}

// ============================================================
// STILLER
// ============================================================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0c29' },
  topNavbar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, height: Platform.OS === 'ios' ? 110 : 80,
    paddingTop: Platform.OS === 'ios' ? 50 : 30, borderBottomWidth: 1, borderBottomColor: THEME.border
  },
  welcomeText: { color: 'rgba(255,255,255,0.6)', fontSize: 12 },
  userNameText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: THEME.accent, justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: '#fff', fontWeight: 'bold' },
  mainContent: { flex: 1 },
  scrollInner: { paddingBottom: 100, paddingHorizontal: 15 },

  // ---- USER DASHBOARD ----
  userWelcomeCard: {
    borderRadius: 24, padding: 22, marginTop: 18, marginBottom: 22,
    borderWidth: 1, borderColor: 'rgba(99,102,241,0.3)', overflow: 'hidden',
  },
  userWelcomeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  userGreeting: { color: 'rgba(255,255,255,0.5)', fontSize: 14 },
  userWelcomeName: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginVertical: 4 },
  userRoleBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(162,155,254,0.15)', paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8, alignSelf: 'flex-start' },
  userRoleText: { color: '#a29bfe', fontSize: 11, fontWeight: '600' },
  userAvatarLarge: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(99,102,241,0.5)', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'rgba(162,155,254,0.5)' },
  userAvatarText: { color: '#fff', fontSize: 24, fontWeight: 'bold' },

  sectionLabel: { color: 'rgba(255,255,255,0.35)', fontSize: 11, fontWeight: '700', letterSpacing: 1, marginBottom: 10 },

  userStatRow: { flexDirection: 'row', gap: 10, marginBottom: 22 },
  userStatCard: { flex: 1, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 16, padding: 14, alignItems: 'center', borderWidth: 1 },
  userStatNum: { fontSize: 24, fontWeight: 'bold', marginVertical: 4 },
  userStatLabel: { color: 'rgba(255,255,255,0.4)', fontSize: 10, textAlign: 'center', fontWeight: '600' },

  quickActionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 22 },
  quickActionCard: { width: (width - 50) / 2, borderRadius: 18, overflow: 'hidden' },
  quickActionGrad: { padding: 20, alignItems: 'center', gap: 10 },
  quickActionText: { color: '#fff', fontWeight: 'bold', fontSize: 13, textAlign: 'center', lineHeight: 18 },

  assetChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(162,155,254,0.08)', borderRadius: 14, padding: 12, marginRight: 10, borderWidth: 1, borderColor: 'rgba(162,155,254,0.2)', minWidth: 130 },
  assetChipName: { color: '#fff', fontWeight: '600', fontSize: 13 },
  assetChipType: { color: 'rgba(255,255,255,0.4)', fontSize: 10, marginTop: 2 },

  emptyTickets: { alignItems: 'center', paddingVertical: 30, backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 16, borderWidth: 1, borderColor: THEME.border },
  emptyTicketsText: { color: 'rgba(255,255,255,0.3)', marginTop: 10, fontSize: 14 },
  emptyCreateBtn: { marginTop: 12, paddingVertical: 8, paddingHorizontal: 18, backgroundColor: 'rgba(99,102,241,0.2)', borderRadius: 12, borderWidth: 1, borderColor: '#6366f1' },
  emptyCreateBtnText: { color: '#a29bfe', fontWeight: 'bold', fontSize: 13 },

  ticketRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: THEME.border },
  ticketPriorityBar: { width: 3, height: '100%', borderRadius: 2, marginRight: 12, minHeight: 36 },
  ticketRowCategory: { color: '#fff', fontWeight: '600', fontSize: 13 },
  ticketRowDate: { color: 'rgba(255,255,255,0.35)', fontSize: 11, marginTop: 2 },
  ticketStatusBadge: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8, marginLeft: 8 },
  ticketStatusText: { fontSize: 9, fontWeight: 'bold' },

  // ---- ADMIN DASHBOARD ----
  sectionTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginVertical: 15 },
  statGrid: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 20 },
  statCard: { width: (width - 50) / 3, backgroundColor: THEME.card, borderRadius: 20, padding: 12, borderWidth: 1, borderColor: THEME.border, alignItems: 'center', justifyContent: 'center' },
  statTitle: { color: 'rgba(255,255,255,0.5)', fontSize: 10, marginBottom: 4 },
  statValue: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  statusDot: { width: 4, height: 4, borderRadius: 2, marginRight: 4 },
  statusText: { color: 'rgba(255,255,255,0.4)', fontSize: 8 },
  statIconBox: { width: 34, height: 34, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  chartContainer: { backgroundColor: THEME.card, borderRadius: 25, padding: 20, borderWidth: 1, borderColor: THEME.border, marginBottom: 20 },
  chartTitle: { color: '#fff', fontSize: 15, fontWeight: 'bold', marginBottom: 15 },
  dummyChart: { height: 260, justifyContent: 'flex-end' },
  barContainer: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', height: 200 },
  bar: { width: 35, borderRadius: 6 },
  legendRow: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 15 },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 5 },
  legendText: { color: 'rgba(255,255,255,0.5)', fontSize: 11 },
  tableCard: { backgroundColor: THEME.card, borderRadius: 25, padding: 20, borderWidth: 1, borderColor: THEME.border },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  rowText: { color: '#fff', fontSize: 13 },
  statusBadge: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8, alignItems: 'center' },
  statusBadgeText: { fontSize: 10, fontWeight: 'bold' },

  // ---- ORTAK ----
  faqTopSection: { alignItems: 'center', marginBottom: 20, marginTop: 10 },
  subTitle: { color: 'rgba(255,255,255,0.4)', fontSize: 13, textAlign: 'center', marginTop: 5 },
  faqCard: { backgroundColor: THEME.card, borderRadius: 15, marginBottom: 12, borderWidth: 1, borderColor: THEME.border, overflow: 'hidden' },
  faqCardActive: { borderColor: THEME.accent, backgroundColor: 'rgba(162, 155, 254, 0.05)' },
  faqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18 },
  faqQuestion: { color: '#fff', fontSize: 14, fontWeight: '600', flex: 1, paddingRight: 10 },
  faqAnswerContainer: { paddingHorizontal: 18, paddingBottom: 18 },
  faqDivider: { height: 1, backgroundColor: THEME.border, marginBottom: 12 },
  faqAnswer: { color: 'rgba(255,255,255,0.6)', fontSize: 13, lineHeight: 20 },

  bottomTabBar: { flexDirection: 'row', height: Platform.OS === 'ios' ? 90 : 70, backgroundColor: '#1a1a2e', borderTopWidth: 1, borderTopColor: THEME.border, justifyContent: 'space-around', alignItems: 'center', paddingBottom: Platform.OS === 'ios' ? 25 : 10 },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontSize: 9, marginTop: 4, fontWeight: '600', textAlign: 'center' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', height: 300 },
});