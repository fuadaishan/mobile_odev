import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { BarChart, PieChart, LineChart } from 'react-native-chart-kit';

const Grafikler = ({ sessions, stats }) => {
  const screenWidth = Dimensions.get('window').width;

  const getLast7DaysData = () => {
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      last7Days.push(date.toDateString());
    }

    const dailyData = last7Days.map(day => {
      const daySessions = sessions.filter(session => 
        new Date(session.date).toDateString() === day
      );
      const totalMinutes = daySessions.reduce((sum, session) => 
        sum + Math.floor(session.duration / 60), 0
      );
      return totalMinutes || 0; // Ensure 0 for days with no data
    });

    // Ensure we always have some data for the chart
    const maxValue = Math.max(...dailyData, 1);

    return {
      labels: last7Days.map(day => {
        const date = new Date(day);
        const dayNames = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
        return dayNames[date.getDay()];
      }),
      datasets: [{ 
        data: dailyData.map(d => d || 0) // Prevent zero-only datasets
      }]
    };
  };

  const getCategoryData = () => {
    const categories = {};
    sessions.forEach(session => {
      const durationMinutes = Math.floor(session.duration / 60);
      categories[session.category] = (categories[session.category] || 0) + durationMinutes;
    });

    // Modern gradient colors matching the app theme
    const colors = [
      '#667eea', // Purple (Ders Çalışma)
      '#f093fb', // Pink (Kodlama)
      '#4facfe', // Blue (Proje)
      '#43e97b', // Green (Kitap)
      '#fa709a', // Rose (Tasarım)
      '#feca57'  // Yellow (Yazma)
    ];

    return Object.keys(categories).map((category, index) => ({
      name: category,
      population: categories[category],
      color: colors[index % colors.length],
      legendFontColor: '#666',
      legendFontSize: 13
    }));
  };

  const getDistractionData = () => {
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      last7Days.push(date.toDateString());
    }

    const distractionData = last7Days.map(day => {
      const daySessions = sessions.filter(session => 
        new Date(session.date).toDateString() === day
      );
      const totalDistractions = daySessions.reduce((sum, session) => 
        sum + (session.distractionCount || 0), 0
      );
      return totalDistractions || 0;
    });

    return {
      labels: last7Days.map(day => {
        const date = new Date(day);
        const dayNames = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
        return dayNames[date.getDay()];
      }),
      datasets: [{ 
        data: distractionData.map(d => d || 0),
        color: (opacity = 1) => `rgba(244, 67, 54, ${opacity})`,
        strokeWidth: 3
      }]
    };
  };

  const barChartData = getLast7DaysData();
  const pieChartData = getCategoryData();
  const distractionData = getDistractionData();

  const chartConfig = {
    backgroundColor: '#ffffff',
    backgroundGradientFrom: '#ffffff',
    backgroundGradientTo: '#ffffff',
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(102, 126, 234, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(51, 51, 51, ${opacity})`,
    style: { borderRadius: 16 },
    propsForBackgroundLines: {
      strokeDasharray: '', // solid lines
      stroke: '#f0f0f0',
      strokeWidth: 1
    },
    propsForLabels: {
      fontSize: 12,
      fontWeight: '600'
    }
  };

  return (
    <View>
      {/* Weekly Focus Time Chart */}
      <View style={styles.chartContainer}>
        <View style={styles.chartHeader}>
          <Text style={styles.chartTitle}>Haftalık Odaklanma</Text>
          <Text style={styles.chartSubtitle}>Son 7 günün özeti</Text>
        </View>
        <BarChart
          data={barChartData}
          width={screenWidth - 60}
          height={240}
          yAxisLabel=""
          yAxisSuffix=" dk"
          chartConfig={{
            ...chartConfig,
            barPercentage: 0.7,
            fillShadowGradient: '#667eea',
            fillShadowGradientOpacity: 1,
            fillShadowGradientTo: '#764ba2',
            fillShadowGradientToOpacity: 0.8
          }}
          style={styles.chart}
          showValuesOnTopOfBars={true}
          withInnerLines={true}
          fromZero={true}
        />
      </View>

      {/* Category Distribution Chart */}
      {pieChartData.length > 0 && (
        <View style={styles.chartContainer}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Kategori Dağılımı</Text>
            <Text style={styles.chartSubtitle}>Ne için odaklandınız?</Text>
          </View>
          <PieChart
            data={pieChartData}
            width={screenWidth - 60}
            height={240}
            chartConfig={chartConfig}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="15"
            center={[10, 0]}
            absolute={false}
            hasLegend={true}
            style={styles.chart}
          />
          <View style={styles.categoryLegend}>
            {pieChartData.map((item, index) => (
              <View key={index} style={styles.legendItem}>
                <View style={[styles.legendColor, { backgroundColor: item.color }]} />
                <Text style={styles.legendText}>
                  {item.name}: <Text style={styles.legendValue}>{item.population} dk</Text>
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Distraction Trend Chart */}
      <View style={styles.chartContainer}>
        <View style={styles.chartHeader}>
          <Text style={styles.chartTitle}>Dikkat Dağınıklığı Trendi</Text>
          <Text style={styles.chartSubtitle}>Haftalık kesinti analizi</Text>
        </View>
        <LineChart
          data={distractionData}
          width={screenWidth - 60}
          height={200}
          chartConfig={{
            ...chartConfig,
            color: (opacity = 1) => `rgba(244, 67, 54, ${opacity})`,
            propsForDots: {
              r: '6',
              strokeWidth: '2',
              stroke: '#F44336',
              fill: '#fff'
            }
          }}
          bezier
          style={styles.chart}
          withInnerLines={true}
          withOuterLines={true}
          withVerticalLines={false}
          withHorizontalLines={true}
          fromZero={true}
          segments={4}
        />
        <Text style={styles.chartNote}>
          Düşük kesinti = Daha iyi odaklanma
        </Text>
      </View>

      {/* Insights Section */}
      <View style={styles.insightsContainer}>
        <Text style={styles.insightsTitle}>Öngörüler</Text>
        
        {stats.todayTotal > 0 && (
          <View style={styles.insightItem}>
            <Text style={styles.insightText}>
              Bugün harika gidiyorsunuz! {stats.todayTotal} dakika odaklandınız.
            </Text>
          </View>
        )}
        
        {stats.bestStreak >= 3 && (
          <View style={styles.insightItem}>
            <Text style={styles.insightText}>
              {stats.bestStreak} günlük seriniz var! Devam edin!
            </Text>
          </View>
        )}
        
        {stats.totalDistractions > 0 && stats.totalPomodoros > 0 && (
          <View style={styles.insightItem}>
            <Text style={styles.insightText}>
              Pomodoro başına ortalama {(stats.totalDistractions / stats.totalPomodoros).toFixed(1)} kesinti.
              {stats.totalDistractions / stats.totalPomodoros < 2 
                ? ' Harika bir odaklanma!' 
                : ' Dikkat dağınıklıklarını azaltmaya çalışın.'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  chartContainer: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 20,
    padding: 20,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  chartHeader: {
    marginBottom: 15
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4
  },
  chartSubtitle: {
    fontSize: 13,
    color: '#999',
    fontWeight: '500'
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16
  },
  chartNote: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 10,
    fontStyle: 'italic'
  },
  categoryLegend: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0'
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 10
  },
  legendText: {
    fontSize: 14,
    color: '#666',
    flex: 1
  },
  legendValue: {
    fontWeight: 'bold',
    color: '#333'
  },
  insightsContainer: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 30,
    padding: 20,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  insightsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15
  },
  insightItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#667eea'
  },
  insightIcon: {
    fontSize: 24,
    marginRight: 12
  },
  insightText: {
    fontSize: 14,
    color: '#666',
    flex: 1,
    lineHeight: 20
  }
});

export default Grafikler;