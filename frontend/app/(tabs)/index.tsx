import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image, ActivityIndicator, Alert, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons'; 
import { initDB, saveMood } from '../../database'; 
import HistoryGraph from '../../HistoryGraph';
import InsightCard from '../../InsightCard';

// ---------------------------------------------------------
// ⚠️ IMPORTANT: REPLACE THIS WITH YOUR CURRENT LAPTOP IP
// Run 'ipconfig' in terminal to find it.
// ---------------------------------------------------------
const API_URL = 'http://10.85.12.204:8000/analyze'; 

// MOOD CONFIGURATION
const MOOD_GRID = [
  { label: 'Happy', icon: 'emoticon-happy-outline', color: '#FFC107' },
  { label: 'Sad', icon: 'emoticon-sad-outline', color: '#2196F3' },
  { label: 'Excited', icon: 'emoticon-excited-outline', color: '#FF9800' },
  { label: 'Grateful', icon: 'hand-heart-outline', color: '#E91E63' },
  { label: 'Anxious', icon: 'weather-windy', color: '#9C27B0' },
  { label: 'Irritable', icon: 'emoticon-angry-outline', color: '#F44336' },
  { label: 'Fine', icon: 'check-circle-outline', color: '#4CAF50' },
  { label: 'Insecure', icon: 'shield-alert-outline', color: '#607D8B' },
];

export default function HomeScreen() {
  const [mode, setMode] = useState<'scan' | 'manual'>('manual');
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Initialize Database on App Start
  useEffect(() => {
    initDB();
  }, []);

  // --- CAMERA LOGIC ---
  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.5,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const uri = result.assets[0].uri;
      setImage(uri);
      uploadImage(uri);
    }
  };

  // FIXED UPLOAD LOGIC (Uses 'fetch' for better Android support)
  // --- TRANSLATION LOGIC ---
  const mapAiToAppMood = (aiMood: string) => {
    // AI says (lowercase) -> We convert to App Mood (Capitalized)
    switch (aiMood.toLowerCase()) {
      case 'happy': return 'Happy';
      case 'sad': return 'Sad';
      case 'neutral': return 'Fine';      // Neutral -> Fine
      case 'fear': return 'Anxious';      // Fear -> Anxious
      case 'angry': return 'Irritable';   // Angry -> Irritable
      case 'surprise': return 'Excited';  // Surprise -> Excited
      case 'disgust': return 'Insecure';  // Disgust -> Insecure (closest match)
      default: return 'Fine';             // Fallback
    }
  };

  const uploadImage = async (uri: string) => {
    setLoading(true);

    let formData = new FormData();
    formData.append('file', {
      uri: uri,
      name: 'photo.jpg',
      type: 'image/jpeg',
    } as any);

    try {
      console.log("Starting upload to:", API_URL);
      
      let response = await fetch(API_URL, {
        method: 'POST',
        body: formData,
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      let json = await response.json();
      console.log("Server Response:", json);

      if (json.emotion) {
        // 1. Get the raw AI emotion (e.g., "fear")
        const rawMood = json.emotion;
        
        // 2. Translate it to your App's language (e.g., "Anxious")
        const translatedMood = mapAiToAppMood(rawMood);

        // 3. Save the TRANSLATED mood
        saveMood(translatedMood, 'AI');
        Alert.alert("Success", `AI Detected: ${translatedMood} (Raw: ${rawMood})`);
      } else {
        Alert.alert("Error", "Server could not detect emotion.");
      }

    } catch (error) {
      console.error("Upload Error:", error);
      Alert.alert("Connection Failed", "Check your Laptop IP and Firewall.");
    } finally {
      setLoading(false);
    }
  };

  // --- MANUAL SAVING LOGIC ---
  const handleManualSelect = (moodLabel: string) => {
    saveMood(moodLabel, 'Manual');
    Alert.alert("Saved", `You logged: ${moodLabel}`);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>How do you feel today?</Text>

      {/* 1. INSIGHT CARD (Top Section) */}
      <View style={{ width: '100%', marginBottom: 20 }}>
        <InsightCard />
      </View>

      {/* 2. TOGGLE TABS (Manual vs AI) */}
      <View style={styles.toggleContainer}>
        <TouchableOpacity 
          style={[styles.tab, mode === 'manual' && styles.activeTab]} 
          onPress={() => setMode('manual')}>
          <Text style={[styles.tabText, mode === 'manual' && styles.activeTabText]}>Manual</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, mode === 'scan' && styles.activeTab]} 
          onPress={() => setMode('scan')}>
          <Text style={[styles.tabText, mode === 'scan' && styles.activeTabText]}>AI Scan</Text>
        </TouchableOpacity>
      </View>

      {/* 3. MODE: MANUAL GRID */}
      {mode === 'manual' && (
        <View style={styles.gridContainer}>
          {MOOD_GRID.map((mood, index) => (
            <TouchableOpacity 
              key={index} 
              style={[styles.gridItem, { borderColor: mood.color }]} 
              onPress={() => handleManualSelect(mood.label)}>
              <MaterialCommunityIcons name={mood.icon as any} size={40} color={mood.color} />
              <Text style={styles.gridLabel}>{mood.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* 4. MODE: AI SCANNER */}
      {mode === 'scan' && (
        <View style={styles.scanSection}>
          <TouchableOpacity style={styles.uploadBtn} onPress={pickImage}>
            {image ? (
              <Image source={{ uri: image }} style={styles.image} />
            ) : (
              <View style={styles.placeholder}>
                <MaterialCommunityIcons name="camera-plus" size={50} color="#555" />
                <Text style={styles.hintText}>Tap to Scan Face</Text>
              </View>
            )}
          </TouchableOpacity>
          {loading && <ActivityIndicator size="large" color="#FF9800" style={{marginTop: 20}} />}
        </View>
      )}

      {/* 5. HISTORY GRAPH (Bottom Section) */}
      <View style={styles.graphSection}>
        <HistoryGraph />
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#121212', padding: 20, paddingTop: 60, alignItems: 'center' },
  header: { fontSize: 24, fontWeight: 'bold', color: '#FFF', marginBottom: 10, alignSelf: 'flex-start' },
  
  toggleContainer: { flexDirection: 'row', backgroundColor: '#333', borderRadius: 25, padding: 4, marginBottom: 30, width: '100%' },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 20 },
  activeTab: { backgroundColor: '#FF9800' },
  tabText: { color: '#AAA', fontWeight: '600' },
  activeTabText: { color: '#FFF', fontWeight: 'bold' },

  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', width: '100%' },
  gridItem: { width: '30%', aspectRatio: 1, backgroundColor: '#1E1E1E', borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginBottom: 15, borderWidth: 1 },
  gridLabel: { color: '#FFF', marginTop: 8, fontSize: 12 },

  scanSection: { alignItems: 'center', width: '100%' },
  uploadBtn: { width: 250, height: 250, backgroundColor: '#1E1E1E', borderRadius: 20, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#333', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  placeholder: { alignItems: 'center' },
  hintText: { color: '#666', marginTop: 10 },

  graphSection: { width: '100%', borderTopWidth: 1, borderColor: '#333', marginTop: 30, paddingTop: 20 }
});