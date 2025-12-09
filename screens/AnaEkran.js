import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  AppState,
  Animated,
  Alert,
  ScrollView,
  Vibration,
  Platform
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveSession as saveSessionToDb, getSettings } from '../services/database';

const AnaEkran = () => {
  // Timer states
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes in seconds
  const [sessionType, setSessionType] = useState('focus'); // focus, shortBreak, longBreak
  const [pomodoroCount, setPomodoroCount] = useState(0);
  
  // Session tracking
  const [category, setCategory] = useState('Ders Çalışma');
  const [distractionCount, setDistractionCount] = useState(0);
  const [showSummary, setShowSummary] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState(null);
  
  // Settings
  const [focusDuration, setFocusDuration] = useState(25);
  const [shortBreakDuration, setShortBreakDuration] = useState(5);
  const [longBreakDuration, setLongBreakDuration] = useState(15);
  
  // Animations
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  
  // AppState
  const appState = useRef(AppState.currentState);
  const backgroundTime = useRef(null);

  // Categories with colors
  const categories = [
    { label: 'Ders Çalışma', value: 'Ders Çalışma', color: '#667eea' },
    { label: 'Kodlama', value: 'Kodlama', color: '#f093fb' },
    { label: 'Proje', value: 'Proje', color: '#4facfe' },
    { label: 'Kitap Okuma', value: 'Kitap Okuma', color: '#43e97b' },
    { label: 'Tasarım', value: 'Tasarım', color: '#fa709a' },
    { label: 'Yazma', value: 'Yazma', color: '#feca57' }
  ];

  const getCategoryColor = () => {
    const cat = categories.find(c => c.value === category);
    return cat ? cat.color : '#667eea';
  };

  // Load settings on mount and when screen gains focus
  useEffect(() => {
    loadSettings();
    
    // Listen for focus events to reload settings when returning from Settings screen
    const interval = setInterval(loadSettings, 1000);
    return () => clearInterval(interval);
  }, []);

  // Update timeLeft when settings change and timer is not active
  useEffect(() => {
    if (!isActive) {
      const duration = sessionType === 'focus' ? focusDuration :
                       sessionType === 'shortBreak' ? shortBreakDuration :
                       longBreakDuration;
      setTimeLeft(duration * 60);
    }
  }, [focusDuration, shortBreakDuration, longBreakDuration, sessionType, isActive]);

  const loadSettings = useCallback(async () => {
    try {
      const dbSettings = await getSettings();
      if (dbSettings) {
        setFocusDuration(dbSettings.focusDuration || 25);
        setShortBreakDuration(dbSettings.shortBreakDuration || 5);
        setLongBreakDuration(dbSettings.longBreakDuration || 15);
      }
    } catch (error) {
      console.error('Ayarlar yüklenemedi:', error);
    }
  }, [isActive, sessionType]);

  // AppState listener for auto-pause
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (isActive && !isPaused && sessionType === 'focus') {
        // User switched away from app
        if (appState.current === 'active' && nextAppState.match(/inactive|background/)) {
          backgroundTime.current = Date.now();
          setDistractionCount(prev => prev + 1);
          setIsPaused(true);
          Vibration.vibrate(200);
          
          // Show alert when user returns
          setTimeout(() => {
            if (AppState.currentState === 'active') {
              Alert.alert(
                'Dikkat Dağınıklığı!',
                'Uygulamadan ayrıldınız. Odaklanmaya devam edin!',
                [{ text: 'Devam Et', onPress: () => setIsPaused(false) }]
              );
            }
          }, 500);
        }
        // User returned to app
        if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
          if (backgroundTime.current) {
            const timeAway = Math.floor((Date.now() - backgroundTime.current) / 1000);
            if (timeAway > 3) {
              // Deduct time if away for more than 3 seconds
              setTimeLeft(prev => Math.max(0, prev - timeAway));
            }
          }
        }
      }
      appState.current = nextAppState;
    });

    return () => subscription.remove();
  }, [isActive, isPaused, sessionType]);

  // Timer countdown
  useEffect(() => {
    let interval = null;
    
    if (isActive && !isPaused && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, isPaused, timeLeft]);

  // Pulse animation when active
  useEffect(() => {
    if (isActive && !isPaused) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 1000,
            useNativeDriver: true
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true
          })
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isActive, isPaused]);

  // Progress animation
  useEffect(() => {
    const maxTime = sessionType === 'focus' ? focusDuration * 60 :
                    sessionType === 'shortBreak' ? shortBreakDuration * 60 :
                    longBreakDuration * 60;
    const progress = 1 - (timeLeft / maxTime);
    
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 300,
      useNativeDriver: false
    }).start();
  }, [timeLeft, sessionType]);

  const handleTimerComplete = () => {
    Vibration.vibrate([0, 200, 100, 200]);
    
    if (sessionType === 'focus') {
      const newCount = pomodoroCount + 1;
      setPomodoroCount(newCount);
      saveSession();
      
      // Suggest break
      Alert.alert(
        'Harika İş!',
        `Pomodoro tamamlandı! ${newCount % 4 === 0 ? 'Uzun' : 'Kısa'} mola zamanı.`,
        [
          { text: 'Yeni Seans', onPress: () => resetTimer('focus') },
          { 
            text: newCount % 4 === 0 ? 'Uzun Mola' : 'Kısa Mola', 
            onPress: () => startBreak(newCount % 4 === 0 ? 'longBreak' : 'shortBreak')
          }
        ]
      );
    } else {
      Alert.alert(
        'Mola Bitti',
        'Odaklanma zamanı!',
        [{ text: 'Başlat', onPress: () => resetTimer('focus') }]
      );
    }
    
    setIsActive(false);
    setShowSummary(true);
  };

  const startTimer = () => {
    if (sessionType === 'focus') {
      setSessionStartTime(Date.now());
      setDistractionCount(0);
    }
    setIsActive(true);
    setIsPaused(false);
    setShowSummary(false);
  };

  const startBreak = (type) => {
    setSessionType(type);
    setTimeLeft(type === 'shortBreak' ? shortBreakDuration * 60 : longBreakDuration * 60);
    setIsActive(true);
    setIsPaused(false);
  };

  const pauseTimer = () => {
    setIsPaused(!isPaused);
  };

  const resetTimer = (type = 'focus') => {
    setIsActive(false);
    setIsPaused(false);
    setSessionType(type);
    const duration = type === 'focus' ? focusDuration :
                     type === 'shortBreak' ? shortBreakDuration :
                     longBreakDuration;
    setTimeLeft(duration * 60);
  };

  const saveSession = async () => {
    if (sessionType !== 'focus') return;
    
    const session = {
      duration: focusDuration * 60,
      category,
      distractionCount,
      date: new Date().toISOString(),
      timestamp: sessionStartTime
    };

    try {
      await saveSessionToDb(session);
    } catch (error) {
      console.error('Seans kaydedilemedi:', error);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const getSessionTitle = () => {
    if (sessionType === 'focus') return 'Odaklanma Zamanı';
    if (sessionType === 'shortBreak') return 'Kısa Mola';
    return 'Uzun Mola';
  };

  const getBackgroundColor = () => {
    if (sessionType === 'focus') return getCategoryColor();
    if (sessionType === 'shortBreak') return '#43e97b';
    return '#fa709a';
  };

  return (
    <View style={[styles.container, { backgroundColor: getBackgroundColor() }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.sessionTitle}>{getSessionTitle()}</Text>
          <View style={styles.pomodoroCounter}>
            <Text style={styles.pomodoroText}>Pomodoro: {pomodoroCount}</Text>
          </View>
        </View>

        {/* Category Selection */}
        {!isActive && sessionType === 'focus' && (
          <View style={styles.categoryContainer}>
            <Text style={styles.categoryLabel}>Kategori Seçin</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat.value}
                  style={[
                    styles.categoryChip,
                    category === cat.value && styles.categoryChipActive,
                    { borderColor: category === cat.value ? 'black' : 'transparent'}
                  ]}
                  onPress={() => setCategory(cat.value)}
                >
                  <Text style={[
                    styles.categoryChipText,
                    category === cat.value && styles.categoryChipTextActive
                  ]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Timer Display */}
        <Animated.View 
          style={[
            styles.timerCircle,
            { transform: [{ scale: pulseAnim }] }
          ]}
        >
          <View style={styles.timerInner}>
            <Text style={styles.timerText}>{formatTime(timeLeft)}</Text>
            <Text style={styles.timerLabel}>
              {sessionType === 'focus' ? category : 'Mola'}
            </Text>
          </View>
        </Animated.View>

        {/* Progress Bar */}
        <View style={styles.progressBarContainer}>
          <Animated.View 
            style={[
              styles.progressBar,
              {
                width: progressAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%']
                })
              }
            ]} 
          />
        </View>

        {/* Distraction Counter */}
        {isActive && sessionType === 'focus' && (
          <View style={styles.distractionBadge}>
            <Text style={styles.distractionText}>
              Dikkat Dağınıklığı: {distractionCount}
            </Text>
          </View>
        )}

        {/* Control Buttons */}
        <View style={styles.controlsContainer}>
          {!isActive ? (
            <TouchableOpacity 
              style={[styles.mainButton, styles.startButton]} 
              onPress={startTimer}
            >
              <Text style={styles.mainButtonText}>Başlat</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.activeControls}>
              <TouchableOpacity 
                style={[styles.controlButton, styles.pauseButton]} 
                onPress={pauseTimer}
              >
                <Text style={styles.controlButtonText}>
                  {isPaused ? 'Devam' : 'Duraklat'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.controlButton, styles.resetButton]} 
                onPress={() => {
                  Alert.alert(
                    'Seansı Sıfırla?',
                    'İlerlemeniz kaybolacak.',
                    [
                      { text: 'İptal', style: 'cancel' },
                      { text: 'Sıfırla', onPress: () => resetTimer(sessionType) }
                    ]
                  );
                }}
              >
                <Text style={styles.controlButtonText}>Sıfırla</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Quick Break Buttons */}
        {!isActive && sessionType === 'focus' && pomodoroCount > 0 && (
          <View style={styles.breakButtons}>
            <TouchableOpacity 
              style={styles.breakButton}
              onPress={() => startBreak('shortBreak')}
            >
              <Text style={styles.breakButtonText}>Kısa Mola</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.breakButton}
              onPress={() => startBreak('longBreak')}
            >
              <Text style={styles.breakButtonText}>Uzun Mola</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Return to Focus Button - shown during break mode */}
        {!isActive && (sessionType === 'shortBreak' || sessionType === 'longBreak') && (
          <TouchableOpacity 
            style={[styles.mainButton, styles.returnToFocusButton]}
            onPress={() => resetTimer('focus')}
          >
            <Text style={[styles.mainButtonText, { color: '#fff' }]}>Odaklanmaya Dön</Text>
          </TouchableOpacity>
        )}

        {/* Session Summary */}
        {showSummary && sessionType === 'focus' && (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Seans Tamamlandı!</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Süre:</Text>
              <Text style={styles.summaryValue}>{focusDuration} dakika</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Kategori:</Text>
              <Text style={styles.summaryValue}>{category}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Dikkat Dağınıklığı:</Text>
              <Text style={styles.summaryValue}>{distractionCount}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Toplam Pomodoro:</Text>
              <Text style={styles.summaryValue}>{pomodoroCount}</Text>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
    width: '100%'
  },
  sessionTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    marginBottom: 10
  },
  pomodoroCounter: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20
  },
  pomodoroText: {
    fontSize: 18,
    color: '#fff',
    fontWeight: '600'
  },
  categoryContainer: {
    marginBottom: 30,
    width: '100%'
  },
  categoryLabel: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center'
  },
  categoryScroll: {
    flexGrow: 0
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    marginHorizontal: 6,
    borderWidth: 2,
    borderColor: 'transparent'
  },
  categoryChipActive: {
    backgroundColor: '#fff',
    borderWidth: 2
  },
  categoryChipText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500'
  },
  categoryChipTextActive: {
    color: '#333',
    fontWeight: 'bold'
  },
  timerCircle: {
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12
  },
  timerInner: {
    alignItems: 'center'
  },
  timerText: {
    fontSize: 72,
    fontWeight: 'bold',
    color: '#333',
    fontVariant: ['tabular-nums']
  },
  timerLabel: {
    fontSize: 18,
    color: '#666',
    marginTop: 8,
    fontWeight: '500'
  },
  progressBarContainer: {
    width: '90%',
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 20
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#fff',
    borderRadius: 4
  },
  distractionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4
  },
  distractionIcon: {
    fontSize: 20,
    marginRight: 8
  },
  distractionText: {
    fontSize: 16,
    color: '#F44336',
    fontWeight: '600'
  },
  controlsContainer: {
    width: '100%',
    alignItems: 'center',
    marginTop: 10
  },
  mainButton: {
    paddingHorizontal: 60,
    paddingVertical: 18,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8
  },
  startButton: {
    backgroundColor: '#fff'
  },
  returnToFocusButton: {
    backgroundColor: '#667eea',
    marginTop: 20
  },
  mainButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333'
  },
  activeControls: {
    flexDirection: 'row',
    gap: 15
  },
  controlButton: {
    paddingHorizontal: 30,
    paddingVertical: 16,
    borderRadius: 25,
    minWidth: 140,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4
  },
  pauseButton: {
    backgroundColor: 'rgba(255, 152, 0, 0.95)'
  },
  resetButton: {
    backgroundColor: 'rgba(244, 67, 54, 0.95)'
  },
  controlButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff'
  },
  breakButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20
  },
  breakButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#fff'
  },
  breakButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600'
  },
  summaryCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    padding: 24,
    marginTop: 30,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6
  },
  summaryTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center'
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  summaryLabel: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500'
  },
  summaryValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: 'bold'
  }
});

export default AnaEkran;