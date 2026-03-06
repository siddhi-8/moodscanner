import * as SQLite from 'expo-sqlite';

// 1. Open the database safely
const db = SQLite.openDatabaseSync('mood_tracker.db');

// 2. Create the table (Run this once)
export const initDB = () => {
  try {
    db.execSync(`
      CREATE TABLE IF NOT EXISTS history (
        id INTEGER PRIMARY KEY NOT NULL, 
        date TEXT, 
        mood TEXT, 
        source TEXT
      );
    `);
    console.log("Database initialized successfully");
  } catch (error) {
    console.error("Error creating table:", error);
  }
};

// 3. Function to SAVE a mood
export const saveMood = (mood, source) => {
  const today = new Date().toISOString().split('T')[0]; // "2024-02-13"
  
  try {
    db.runSync(
      'INSERT INTO history (date, mood, source) VALUES (?, ?, ?)',
      [today, mood, source]
    );
    console.log(`Saved mood: ${mood}`);
  } catch (error) {
    console.error("Error saving mood:", error);
  }
};

// 4. Function to GET all history (for the graph later)
export const getHistory = () => {
  try {
    const allRows = db.getAllSync('SELECT * FROM history ORDER BY id DESC');
    return allRows;
  } catch (error) {
    console.error("Error getting history:", error);
    return [];
  }
};