const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Database file path
const DB_PATH = path.join(__dirname, 'service_marketplace.db');

// Initialize database
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    initializeTables();
  }
});

// Initialize database tables
function initializeTables() {
  // Users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      firstName TEXT NOT NULL,
      lastName TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      userType TEXT NOT NULL,
      phone TEXT,
      verified BOOLEAN DEFAULT 0,
      verifiedAt DATETIME,
      status TEXT DEFAULT 'pending',
      suspended BOOLEAN DEFAULT 0,
      suspendedAt DATETIME,
      suspensionReason TEXT,
      activatedAt DATETIME,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating users table:', err.message);
    } else {
      console.log('Users table ready');
      
      // Add missing columns to existing users table
      const alterTableQueries = [
        'ALTER TABLE users ADD COLUMN phone TEXT',
        'ALTER TABLE users ADD COLUMN verifiedAt DATETIME',
        'ALTER TABLE users ADD COLUMN status TEXT DEFAULT "pending"',
        'ALTER TABLE users ADD COLUMN suspendedAt DATETIME',
        'ALTER TABLE users ADD COLUMN suspensionReason TEXT',
        'ALTER TABLE users ADD COLUMN activatedAt DATETIME'
      ];
      
      alterTableQueries.forEach((query, index) => {
        db.run(query, (err) => {
          if (err && !err.message.includes('duplicate column name')) {
            console.log(`Column ${index + 1} already exists or error:`, err.message);
          } else if (!err) {
            console.log(`Added missing column ${index + 1} to users table`);
          }
        });
      });
    }
  });

  // Jobs table
  db.run(`
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT,
      location TEXT,
      budget REAL,
      urgency TEXT,
      requesterId TEXT NOT NULL,
      providerId TEXT,
      status TEXT DEFAULT 'open',
      moderationStatus TEXT DEFAULT 'pending',
      moderationNotes TEXT,
      suspensionReason TEXT,
      rejectionReason TEXT,
      applications TEXT DEFAULT '[]',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      approvedAt DATETIME,
      rejectedAt DATETIME,
      suspendedAt DATETIME,
      reopenedAt DATETIME,
      FOREIGN KEY (requesterId) REFERENCES users (id)
    )
  `, (err) => {
    if (err) {
      console.error('Error creating jobs table:', err.message);
    } else {
      console.log('Jobs table ready');
    }
  });

  // Conversations table
  db.run(`
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      jobId TEXT NOT NULL,
      participants TEXT NOT NULL,
      messages TEXT DEFAULT '[]',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (jobId) REFERENCES jobs (id)
    )
  `, (err) => {
    if (err) {
      console.error('Error creating conversations table:', err.message);
    } else {
      console.log('Conversations table ready');
    }
  });
}

// Database helper functions
const dbHelpers = {
  // User operations
  createUser: (user) => {
    return new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        INSERT INTO users (id, firstName, lastName, email, password, userType, verified, suspended)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      stmt.run([
        user.id,
        user.firstName,
        user.lastName,
        user.email,
        user.password,
        user.userType,
        user.verified || false,
        user.suspended || false
      ], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: user.id });
        }
      });
      
      stmt.finalize();
    });
  },

  getUserByEmail: (email) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  },

  getUserById: (id) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM users WHERE id = ?', [id], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  },

  getAllUsers: () => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM users ORDER BY createdAt DESC', (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  },

  updateUser: (id, updates) => {
    return new Promise((resolve, reject) => {
      const fields = Object.keys(updates).map(key => `${key} = ?`).join(', ');
      const values = Object.values(updates);
      values.push(id);
      
      db.run(`UPDATE users SET ${fields}, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`, values, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ changes: this.changes });
        }
      });
    });
  },

  deleteUser: (id) => {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM users WHERE id = ?', [id], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ changes: this.changes });
        }
      });
    });
  },

  // Job operations
  createJob: (job) => {
    return new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        INSERT INTO jobs (id, title, description, category, location, budget, urgency, requesterId, status, moderationStatus, applications)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      stmt.run([
        job.id,
        job.title,
        job.description,
        job.category,
        job.location,
        job.budget,
        job.urgency,
        job.requesterId,
        job.status || 'open',
        job.moderationStatus || 'pending',
        JSON.stringify(job.applications || [])
      ], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: job.id });
        }
      });
      
      stmt.finalize();
    });
  },

  getJobById: (id) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM jobs WHERE id = ?', [id], (err, row) => {
        if (err) {
          reject(err);
        } else {
          if (row) {
            // Parse JSON fields
            row.applications = JSON.parse(row.applications || '[]');
          }
          resolve(row);
        }
      });
    });
  },

  getAllJobs: () => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM jobs ORDER BY createdAt DESC', (err, rows) => {
        if (err) {
          reject(err);
        } else {
          // Parse JSON fields for all jobs
          const jobs = rows.map(row => ({
            ...row,
            applications: JSON.parse(row.applications || '[]')
          }));
          resolve(jobs);
        }
      });
    });
  },

  updateJob: (id, updates) => {
    return new Promise((resolve, reject) => {
      // Handle JSON fields
      if (updates.applications) {
        updates.applications = JSON.stringify(updates.applications);
      }
      
      const fields = Object.keys(updates).map(key => `${key} = ?`).join(', ');
      const values = Object.values(updates);
      values.push(id);
      
      db.run(`UPDATE jobs SET ${fields}, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`, values, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ changes: this.changes });
        }
      });
    });
  },

  deleteJob: (id) => {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM jobs WHERE id = ?', [id], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ changes: this.changes });
        }
      });
    });
  }
};

module.exports = { db, dbHelpers };
