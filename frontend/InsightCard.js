import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import * as SQLite from 'expo-sqlite';

export default function InsightCard() {
  const [insight, setInsight] = useState(null);

  // Run analysis on load
  useEffect(() => {
    analyzeHistory();
  }, []);

  const analyzeHistory = () => {
    // Open Database safely
    const db = SQLite.openDatabaseSync('mood_tracker.db');
    
    try {
      // 1. Get last 14 logs (2 weeks)
      const rows = db.getAllSync('SELECT * FROM history ORDER BY id DESC LIMIT 14');
      
      // If new user, show "Welcome" state
      if (rows.length < 3) {
        setInsight({ 
          title: "👋 Welcome to MoodScanner", 
          message: "Log a few more moods to unlock personalized AI insights.",
          color: "#757575",
          suggestion: "Try logging your mood every morning."
        });
        return;
      }

      // 2. Count "Negative" moods
      const negativeMoods = ['Sad', 'Anxious', 'Irritable', 'Insecure', 'Fear', 'Angry'];
      let negativeCount = 0;
      
      rows.forEach(row => {
        if (negativeMoods.includes(row.mood)) negativeCount++;
      });

      const ratio = negativeCount / rows.length;

      // 3. The "Depression Detection" Algorithm
      if (ratio > 0.5) {
        // RED STATE: High Negativity
        setInsight({
          title: "💛 Gentle Check-in",
          message: "You've been feeling down more often than usual lately. It might be helpful to talk to a friend or take a break.",
          suggestion: "Try a 5-minute box breathing exercise.",
          color: "#FF5252", // Red
          showHelpline: true
        });
      } else if (ratio > 0.2) {
        // ORANGE STATE: Mixed
        setInsight({
          title: "⚖️ Balanced Week",
          message: "You're having ups and downs. That is perfectly normal.",
          suggestion: "Check your sleep schedule tonight.",
          color: "#FF9800", // Orange
          showHelpline: false
        });
      } else {
        // GREEN STATE: Positive
        setInsight({
          title: "🌟 You're Glowing!",
          message: "You've been maintaining a great positive streak. Keep it up!",
          suggestion: "Share your good energy with someone today.",
          color: "#4CAF50", // Green
          showHelpline: false
        });
      }

    } catch (error) {
      console.error("Insight Error:", error);
    }
  };

  if (!insight) return null;

  return (
    <View style={[styles.card, { borderLeftColor: insight.color }]}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: insight.color }]}>{insight.title}</Text>
      </View>
      
      <Text style={styles.message}>{insight.message}</Text>
      
      <View style={styles.tipBox}>
        <Text style={styles.tipLabel}>💡 AI Suggestion:</Text>
        <Text style={styles.tipText}>{insight.suggestion}</Text>
      </View>

      {insight.showHelpline && (
        <TouchableOpacity onPress={() => Linking.openURL('tel:988')}> 
          <Text style={styles.helpline}>📞 Tap for Professional Help</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#1E1E1E', padding: 20, borderRadius: 15, marginVertical: 20, width: '100%', borderLeftWidth: 5, elevation: 5 },
  title: { fontSize: 18, fontWeight: 'bold', marginBottom: 5 },
  message: { color: '#DDD', fontSize: 14, lineHeight: 20, marginBottom: 15 },
  tipBox: { backgroundColor: '#333', padding: 12, borderRadius: 10 },
  tipLabel: { color: '#FF9800', fontWeight: 'bold', fontSize: 12, marginBottom: 4 },
  tipText: { color: 'white', fontSize: 14 },
  helpline: { color: '#FF5252', marginTop: 15, fontWeight: 'bold', textAlign: 'center', borderTopWidth: 1, borderTopColor: '#333', paddingTop: 10 }
});