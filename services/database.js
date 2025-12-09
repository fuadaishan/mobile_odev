import * as SQLite from 'expo-sqlite';

let db = null;

export const initDatabase = async () => {
  try {
    db = await SQLite.openDatabaseAsync('pomodoro.db');
    
    // Create sessions table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        duration INTEGER NOT NULL,
        category TEXT NOT NULL,
        distractionCount INTEGER DEFAULT 0,
        date TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create settings table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY,
        focusDuration INTEGER DEFAULT 25,
        shortBreakDuration INTEGER DEFAULT 5,
        longBreakDuration INTEGER DEFAULT 15,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Initialize settings if not exists
    const result = await db.getFirstAsync('SELECT COUNT(*) as count FROM settings');
    if (result.count === 0) {
      await db.runAsync(
        'INSERT INTO settings (focusDuration, shortBreakDuration, longBreakDuration) VALUES (?, ?, ?)',
        [25, 5, 15]
      );
    }

    console.log('Database initialized successfully');
    return db;
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
};

export const getDatabase = () => {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase first.');
  }
  return db;
};

// Session queries
export const saveSession = async (session) => {
  try {
    const db = getDatabase();
    const result = await db.runAsync(
      `INSERT INTO sessions (duration, category, distractionCount, date, timestamp) 
       VALUES (?, ?, ?, ?, ?)`,
      [
        session.duration,
        session.category,
        session.distractionCount,
        session.date,
        session.timestamp
      ]
    );
    return result.lastInsertRowId;
  } catch (error) {
    console.error('Error saving session:', error);
    throw error;
  }
};

export const getSessions = async () => {
  try {
    const db = getDatabase();
    const sessions = await db.getAllAsync(
      'SELECT * FROM sessions ORDER BY timestamp DESC'
    );
    return sessions;
  } catch (error) {
    console.error('Error fetching sessions:', error);
    throw error;
  }
};

export const getSessionsByDate = async (date) => {
  try {
    const db = getDatabase();
    const sessions = await db.getAllAsync(
      'SELECT * FROM sessions WHERE DATE(date) = ? ORDER BY timestamp DESC',
      [date]
    );
    return sessions;
  } catch (error) {
    console.error('Error fetching sessions by date:', error);
    throw error;
  }
};

export const getSessionsInRange = async (startDate, endDate) => {
  try {
    const db = getDatabase();
    const sessions = await db.getAllAsync(
      `SELECT * FROM sessions 
       WHERE DATE(date) BETWEEN ? AND ? 
       ORDER BY timestamp DESC`,
      [startDate, endDate]
    );
    return sessions;
  } catch (error) {
    console.error('Error fetching sessions in range:', error);
    throw error;
  }
};

export const deleteSession = async (id) => {
  try {
    const db = getDatabase();
    await db.runAsync('DELETE FROM sessions WHERE id = ?', [id]);
  } catch (error) {
    console.error('Error deleting session:', error);
    throw error;
  }
};

export const clearAllSessions = async () => {
  try {
    const db = getDatabase();
    await db.runAsync('DELETE FROM sessions');
  } catch (error) {
    console.error('Error clearing sessions:', error);
    throw error;
  }
};

// Settings queries
export const updateSettings = async (settings) => {
  try {
    const db = getDatabase();
    await db.runAsync(
      `UPDATE settings SET focusDuration = ?, shortBreakDuration = ?, longBreakDuration = ? WHERE id = 1`,
      [
        settings.focusDuration,
        settings.shortBreakDuration,
        settings.longBreakDuration
      ]
    );
  } catch (error) {
    console.error('Error updating settings:', error);
    throw error;
  }
};

export const getSettings = async () => {
  try {
    const db = getDatabase();
    const settings = await db.getFirstAsync('SELECT * FROM settings WHERE id = 1');
    return settings || {
      focusDuration: 25,
      shortBreakDuration: 5,
      longBreakDuration: 15
    };
  } catch (error) {
    console.error('Error fetching settings:', error);
    throw error;
  }
};

// Statistics queries
export const getTotalPomodoros = async () => {
  try {
    const db = getDatabase();
    const result = await db.getFirstAsync(
      'SELECT COUNT(*) as count FROM sessions'
    );
    return result.count || 0;
  } catch (error) {
    console.error('Error getting total pomodoros:', error);
    throw error;
  }
};

export const getTotalFocusTime = async () => {
  try {
    const db = getDatabase();
    const result = await db.getFirstAsync(
      'SELECT SUM(duration) as total FROM sessions'
    );
    return result.total || 0;
  } catch (error) {
    console.error('Error getting total focus time:', error);
    throw error;
  }
};

export const getSessionsByCategory = async () => {
  try {
    const db = getDatabase();
    const result = await db.getAllAsync(
      `SELECT category, COUNT(*) as count, SUM(duration) as totalTime 
       FROM sessions 
       GROUP BY category 
       ORDER BY count DESC`
    );
    return result;
  } catch (error) {
    console.error('Error getting sessions by category:', error);
    throw error;
  }
};

export const getSessionsCountByDay = async () => {
  try {
    const db = getDatabase();
    const result = await db.getAllAsync(
      `SELECT DATE(date) as day, COUNT(*) as count, SUM(duration) as totalTime
       FROM sessions
       GROUP BY DATE(date)
       ORDER BY day DESC`
    );
    return result;
  } catch (error) {
    console.error('Error getting sessions count by day:', error);
    throw error;
  }
};

export const getTotalDistractions = async () => {
  try {
    const db = getDatabase();
    const result = await db.getFirstAsync(
      'SELECT SUM(distractionCount) as total FROM sessions'
    );
    return result.total || 0;
  } catch (error) {
    console.error('Error getting total distractions:', error);
    throw error;
  }
};
