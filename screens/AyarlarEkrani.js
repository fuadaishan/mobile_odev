import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert
} from 'react-native';
import { getSettings, updateSettings } from '../services/database';

const AyarlarEkrani = ({ navigation }) => {
  const [focusDuration, setFocusDuration] = useState(25);
  const [shortBreakDuration, setShortBreakDuration] = useState(5);
  const [longBreakDuration, setLongBreakDuration] = useState(15);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const settings = await getSettings();
      if (settings) {
        setFocusDuration(settings.focusDuration || 25);
        setShortBreakDuration(settings.shortBreakDuration || 5);
        setLongBreakDuration(settings.longBreakDuration || 15);
      }
    } catch (error) {
      console.error('Ayarlar yüklenemedi:', error);
    }
  };

  const saveSettings = async () => {
    try {
      const settings = {
        focusDuration,
        shortBreakDuration,
        longBreakDuration
      };
      await updateSettings(settings);
      Alert.alert('Başarılı', 'Ayarlar kaydedildi!');
    } catch (error) {
      console.error('Ayarlar kaydedilemedi:', error);
      Alert.alert('Hata', 'Ayarlar kaydedilemedi.');
    }
  };

  const resetToDefaults = () => {
    Alert.alert(
      'Varsayılana Sıfırla',
      'Tüm ayarları varsayılan değerlere döndürmek istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sıfırla',
          onPress: () => {
            setFocusDuration(25);
            setShortBreakDuration(5);
            setLongBreakDuration(15);
          }
        }
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Ayarlar</Text>
        <Text style={styles.subtitle}>Pomodoro sürelerini özelleştirin</Text>
      </View>

      <View style={styles.settingsCard}>
        <View style={styles.settingItem}>
          <View style={styles.settingHeader}>
            <Text style={styles.settingTitle}>Odaklanma Süresi</Text>
            <Text style={styles.settingDescription}>Çalışma seansı süresi</Text>
          </View>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={String(focusDuration)}
              onChangeText={(text) => {
                const num = parseInt(text) || 1;
                setFocusDuration(Math.max(1, Math.min(120, num)));
              }}
              keyboardType="number-pad"
              maxLength={3}
            />
            <Text style={styles.unit}>dakika</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.settingItem}>
          <View style={styles.settingHeader}>
            <Text style={styles.settingTitle}>Kısa Mola</Text>
            <Text style={styles.settingDescription}>Pomodoro sonrası kısa ara</Text>
          </View>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={String(shortBreakDuration)}
              onChangeText={(text) => {
                const num = parseInt(text) || 1;
                setShortBreakDuration(Math.max(1, Math.min(30, num)));
              }}
              keyboardType="number-pad"
              maxLength={2}
            />
            <Text style={styles.unit}>dakika</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.settingItem}>
          <View style={styles.settingHeader}>
            <Text style={styles.settingTitle}>Uzun Mola</Text>
            <Text style={styles.settingDescription}>4 Pomodoro sonrası uzun ara</Text>
          </View>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={String(longBreakDuration)}
              onChangeText={(text) => {
                const num = parseInt(text) || 1;
                setLongBreakDuration(Math.max(1, Math.min(60, num)));
              }}
              keyboardType="number-pad"
              maxLength={2}
            />
            <Text style={styles.unit}>dakika</Text>
          </View>
        </View>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Pomodoro Tekniği</Text>
        <Text style={styles.infoText}>
          • 25 dakika odaklanma{'\n'}
          • 5 dakika kısa mola{'\n'}
          • 4 Pomodoro sonrası 15 dakika uzun mola{'\n'}
          • Molalarda telefondan uzak durun
        </Text>
      </View>

      <TouchableOpacity 
        style={styles.saveButton}
        onPress={saveSettings}
      >
        <Text style={styles.saveButtonText}>Kaydet</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.resetButton}
        onPress={resetToDefaults}
      >
        <Text style={styles.resetButtonText}>Varsayılana Sıfırla</Text>
      </TouchableOpacity>

      <View style={styles.spacer} />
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
  settingsCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15
  },
  settingHeader: {
    flex: 1
  },
  settingTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4
  },
  settingDescription: {
    fontSize: 14,
    color: '#999'
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  input: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    fontSize: 20,
    fontWeight: 'bold',
    color: '#667eea',
    borderWidth: 2,
    borderColor: '#e0e0e0',
    textAlign: 'center',
    minWidth: 70
  },
  unit: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500'
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginVertical: 5
  },
  infoCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#667eea',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22
  },
  saveButton: {
    backgroundColor: '#667eea',
    marginHorizontal: 20,
    marginTop: 30,
    paddingVertical: 16,
    borderRadius: 15,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center'
  },
  resetButton: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 15,
    paddingVertical: 16,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#e0e0e0'
  },
  resetButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center'
  },
  spacer: {
    height: 40
  }
});

export default AyarlarEkrani;
