import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  RefreshControl
} from 'react-native';
import { getSessions, getTotalPomodoros, getTotalFocusTime, getTotalDistractions } from '../services/database';

import Grafikler from '../components/Grafikler';

const RaporlarEkrani = () => {
  const [sessions, setSessions] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    todayTotal: 0,
    weekTotal: 0,
    allTimeTotal: 0,
    totalDistractions: 0,
    totalPomodoros: 0,
    avgFocusTime: 0,
    bestStreak: 0
  });

  const fadeAnim = new Animated.Value(0);

  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true
    }).start();
  }, []);

  const loadSessions = async () => {
    try {
      const sessionsData = await getSessions();
      setSessions(sessionsData);
      calculateStats(sessionsData);
    } catch (error) {
      console.error('Seanslar yüklenemedi:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSessions();
    setRefreshing(false);
  };

  const calculateStats = (sessionsData) => {
    const today = new Date().toDateString();
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    let todayTotal = 0;
    let weekTotal = 0;
    let allTimeTotal = 0;
    let totalDistractions = 0;
    let totalPomodoros = sessionsData.length;

    sessionsData.forEach(session => {
      const sessionDate = new Date(session.date);
      const durationMinutes = Math.floor(session.duration / 60);

      if (sessionDate.toDateString() === today) {
        todayTotal += durationMinutes;
      }

      if (sessionDate >= weekAgo) {
        weekTotal += durationMinutes;
      }

      allTimeTotal += durationMinutes;
      totalDistractions += session.distractionCount || 0;
    });

    const avgFocusTime = totalPomodoros > 0 ? Math.round(allTimeTotal / totalPomodoros) : 0;
    const bestStreak = calculateBestStreak(sessionsData);

    setStats({
      todayTotal,
      weekTotal,
      allTimeTotal,
      totalDistractions,
      totalPomodoros,
      avgFocusTime,
      bestStreak
    });
  };

  const calculateBestStreak = (sessionsData) => {
    if (sessionsData.length === 0) return 0;
    
    const dates = sessionsData.map(s => new Date(s.date).toDateString());
    const uniqueDates = [...new Set(dates)].sort();
    
    let currentStreak = 1;
    let bestStreak = 1;
    
    for (let i = 1; i < uniqueDates.length; i++) {
      const prevDate = new Date(uniqueDates[i - 1]);
      const currDate = new Date(uniqueDates[i]);
      const diffDays = Math.floor((currDate - prevDate) / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        currentStreak++;
        bestStreak = Math.max(bestStreak, currentStreak);
      } else {
        currentStreak = 1;
      }
    }
    
    return bestStreak;
  };

  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}s ${mins}dk`;
    }
    return `${mins}dk`;
  };

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>İstatistikler</Text>
        <Text style={styles.subtitle}>Odaklanma performansınız</Text>
      </View>

      {/* Main Stats Cards */}
      {/* <Animated.View style={{ opacity: fadeAnim }}> */}
        <View style={styles.mainStatsContainer}>
          <View style={[styles.mainStatCard, { backgroundColor: '#667eea' }]}>
            <Text style={styles.mainStatValue}>{stats.totalPomodoros}</Text>
            <Text style={styles.mainStatLabel}>Toplam Pomodoro</Text>
          </View>
          
          <View style={[styles.mainStatCard, { backgroundColor: '#f093fb' }]}>
            <Text style={styles.mainStatValue}>{formatTime(stats.allTimeTotal)}</Text>
            <Text style={styles.mainStatLabel}>Toplam Süre</Text>
          </View>
        </View>

        {/* Today & Week Stats */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, styles.statCardPrimary]}>
            <Text style={styles.statValue}>{formatTime(stats.todayTotal)}</Text>
            <Text style={styles.statLabel}>Bugün</Text>
          </View>

          <View style={[styles.statCard, styles.statCardSecondary]}>
            <Text style={styles.statValue}>{formatTime(stats.weekTotal)}</Text>
            <Text style={styles.statLabel}>Bu Hafta</Text>
          </View>
        </View>

        {/* Additional Stats */}
        <View style={styles.additionalStatsContainer}>
          <View style={styles.additionalStatItem}>
            <View style={styles.additionalStatLeft}>
              <View>
                <Text style={styles.additionalStatLabel}>Ortalama Seans</Text>
                <Text style={styles.additionalStatSubLabel}>Per Pomodoro</Text>
              </View>
            </View>
            <Text style={styles.additionalStatValue}>{stats.avgFocusTime} dk</Text>
          </View>

          <View style={styles.additionalStatItem}>
            <View style={styles.additionalStatLeft}>
              <View>
                <Text style={styles.additionalStatLabel}>En İyi Seri</Text>
                <Text style={styles.additionalStatSubLabel}>Ardışık günler</Text>
              </View>
            </View>
            <Text style={styles.additionalStatValue}>{stats.bestStreak} gün</Text>
          </View>

          <View style={styles.additionalStatItem}>
            <View style={styles.additionalStatLeft}>
              <View>
                <Text style={styles.additionalStatLabel}>Dikkat Dağınıklığı</Text>
                <Text style={styles.additionalStatSubLabel}>Toplam kesinti</Text>
              </View>
            </View>
            <Text style={[styles.additionalStatValue, { color: '#F44336' }]}>
              {stats.totalDistractions}
            </Text>
          </View>
        </View>
      {/* </Animated.View> */}

      {/* Charts Section */}
      {sessions.length > 0 ? (
        <View style={styles.chartsSection}>
          <Grafikler sessions={sessions} stats={stats} />
        </View>
      ) : (
        <View style={styles.noDataContainer}>
          <Text style={styles.noDataText}>Henüz veri yok</Text>
          <Text style={styles.noDataDescription}>
            Ana sayfadan bir odaklanma seansı başlatarak{'\n'}
            raporlarınızı oluşturun ve ilerlemenizi takip edin!
          </Text>
        </View>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Her gün düzenli çalışarak strekinizi artırın!
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa'
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500'
  },
  mainStatsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 15
  },
  mainStatCard: {
    flex: 1,
    padding: 20,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6
  },
  mainStatIcon: {
    fontSize: 40,
    marginBottom: 10
  },
  mainStatValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5
  },
  mainStatLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600'
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 15,
    gap: 15
  },
  statCard: {
    flex: 1,
    padding: 20,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  statCardPrimary: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#feca57'
  },
  statCardSecondary: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#48dbfb'
  },
  statIconContainer: {
    marginBottom: 10
  },
  statIcon: {
    fontSize: 32
  },
  statValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500'
  },
  additionalStatsContainer: {
    marginHorizontal: 20,
    marginTop: 15,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  additionalStatItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  additionalStatLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15
  },
  additionalStatIcon: {
    fontSize: 28
  },
  additionalStatLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333'
  },
  additionalStatSubLabel: {
    fontSize: 12,
    color: '#999',
    marginTop: 2
  },
  additionalStatValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#667eea'
  },
  chartsSection: {
    marginTop: 10
  },
  noDataContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
    marginHorizontal: 20,
    marginTop: 20,
    backgroundColor: '#fff',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  noDataIcon: {
    fontSize: 64,
    marginBottom: 15
  },
  noDataText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10
  },
  noDataDescription: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22
  },
  footer: {
    paddingVertical: 30,
    paddingHorizontal: 20,
    alignItems: 'center'
  },
  footerText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    fontStyle: 'italic'
  }
});

export default RaporlarEkrani;