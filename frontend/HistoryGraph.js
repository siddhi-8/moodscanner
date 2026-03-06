import React, { useEffect, useState } from 'react';
import { View, Text, Dimensions, StyleSheet } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import * as SQLite from 'expo-sqlite';

const screenWidth = Dimensions.get("window").width;

// 1. Define Mood Scores (Higher = Better)
const MOOD_SCORES = {
  'Happy': 10, 'Excited': 9, 'Grateful': 8, 'Fine': 7,
  'Indifferent': 5, 'Anxious': 4, 'Irritable': 3, 'Insecure': 2, 'Sad': 1
};

export default function HistoryGraph() {
  const [chartData, setChartData] = useState(null);

  useEffect(() => {
    fetchData();
  }, []); // Run once when component loads

  const fetchData = () => {
    // Open the database securely
    const db = SQLite.openDatabaseSync('mood_tracker.db');
    
    try {
      // Get the last 7 entries
      const rows = db.getAllSync('SELECT * FROM history ORDER BY id DESC LIMIT 7');
      
      if (rows.length === 0) return; // Stop if no data

      const reversedRows = rows.reverse(); // Show oldest (left) to newest (right)

      const labels = reversedRows.map((row) => {
        // Format date: "2026-02-15" -> "02/15"
        const dateParts = row.date.split('-');
        return `${dateParts[1]}/${dateParts[2]}`;
      });

      const dataPoints = reversedRows.map((row) => MOOD_SCORES[row.mood] || 5);

      setChartData({
        labels: labels,
        datasets: [{ data: dataPoints }]
      });

    } catch (error) {
      console.error("Graph Error:", error);
    }
  };

  if (!chartData) {
    return <Text style={styles.noDataText}>Log a mood to see your graph!</Text>;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Weekly Mood Flow</Text>
      <LineChart
        data={chartData}
        width={screenWidth - 40} // Width of the chart
        height={220} // Height of the chart
        yAxisLabel=""
        yAxisSuffix=""
        withInnerLines={false} // Clean look
        chartConfig={{
          backgroundColor: "#1E1E1E",
          backgroundGradientFrom: "#1E1E1E",
          backgroundGradientTo: "#1E1E1E",
          decimalPlaces: 0,
          color: (opacity = 1) => `rgba(255, 152, 0, ${opacity})`, // Orange Line
          labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
          style: { borderRadius: 16 },
          propsForDots: { r: "5", strokeWidth: "2", stroke: "#FF9800" }
        }}
        bezier // Makes the line curvy
        style={{ marginVertical: 8, borderRadius: 16 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', marginTop: 20, marginBottom: 50, width: '100%' },
  title: { color: 'white', fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  noDataText: { color: '#666', marginTop: 20, fontStyle: 'italic' }
});