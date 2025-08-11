const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const { db, dbHelpers } = require('./database');
const multer = require('multer');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// File upload configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/')
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname))
  }
});
const upload = multer({ storage: storage });

// Persistent database storage (SQLite)
// Legacy in-memory storage for verification codes (temporary)
const verificationCodes = new Map();
const conversations = new Map();

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/requester', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'requester.html'));
});

app.get('/provider', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'provider.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.sendStatus(401);
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// API Routes
app.post('/api/register', async (req, res) => {
  try {
    const { email, password, userType, firstName, lastName, phone } = req.body;
    
    // Check if user already exists using database
    const existingUser = await dbHelpers.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = uuidv4();
    
    const user = {
      id: userId,
      email,
      password: hashedPassword,
      userType,
      firstName,
      lastName,
      phone,
      verified: false,
      profile: {},
      createdAt: new Date()
    };

    // Save user to database
    await dbHelpers.createUser(user);

    // Generate verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    verificationCodes.set(email, verificationCode);

    console.log(`Verification code for ${email}: ${verificationCode}`);

    // Generate JWT token for immediate login
    const token = jwt.sign(
      { userId: user.id, email: user.email, userType: user.userType },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({ 
      message: 'User registered successfully. Check console for verification code.',
      token,
      user: {
        id: user.id,
        email: user.email,
        userType: user.userType,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        verified: user.verified
      },
      userId 
    });
  } catch (error) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/verify', (req, res) => {
  const { email, code } = req.body;
  
  if (verificationCodes.get(email) === code) {
    const user = users.get(email);
    user.verified = true;
    users.set(email, user);
    verificationCodes.delete(email);
    
    const token = jwt.sign({ userId: user.id, email: user.email, userType: user.userType }, JWT_SECRET);
    res.json({ token, user: { id: user.id, email: user.email, userType: user.userType, firstName: user.firstName } });
  } else {
    res.status(400).json({ error: 'Invalid verification code' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Get user from database
    const user = await dbHelpers.getUserByEmail(email);

    if (!user || !await bcrypt.compare(password, user.password)) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Temporarily disable verification for development
    // if (!user.verified) {
    //   return res.status(400).json({ error: 'Please verify your account first' });
    // }

    const token = jwt.sign({ userId: user.id, email: user.email, userType: user.userType }, JWT_SECRET);
    res.json({ token, user: { id: user.id, email: user.email, userType: user.userType, firstName: user.firstName } });
  } catch (error) {
    res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/profile', authenticateToken, upload.single('photo'), (req, res) => {
  try {
    const user = Array.from(users.values()).find(u => u.id === req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const profileData = JSON.parse(req.body.profileData || '{}');
    if (req.file) {
      profileData.photo = req.file.filename;
    }

    user.profile = { ...user.profile, ...profileData };
    users.set(user.email, user);

    res.json({ message: 'Profile updated successfully', profile: user.profile });
  } catch (error) {
    res.status(500).json({ error: 'Profile update failed' });
  }
});

app.post('/api/jobs', authenticateToken, async (req, res) => {
  try {
    const jobId = uuidv4();
    const job = {
      id: jobId,
      ...req.body,
      requesterId: req.user.userId,
      status: 'open',
      applications: [],
      createdAt: new Date()
    };

    // Save job to database
    await dbHelpers.createJob(job);
    
    // Notify all providers via socket
    io.emit('newJob', job);

    res.json({ message: 'Job posted successfully', jobId });
  } catch (error) {
    res.status(500).json({ error: 'Job posting failed' });
  }
});

app.get('/api/jobs', authenticateToken, async (req, res) => {
  try {
    // Get all jobs from database
    const jobsArray = await dbHelpers.getAllJobs();
    
    if (req.user.userType === 'requester') {
      // Return jobs created by this requester
      const userJobs = jobsArray.filter(job => job.requesterId === req.user.userId);
      res.json(userJobs);
    } else {
      // Return all open jobs for providers
      const openJobs = jobsArray.filter(job => job.status === 'open');
      res.json(openJobs);
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

app.post('/api/jobs/:jobId/apply', authenticateToken, (req, res) => {
  try {
    const job = jobs.get(req.params.jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const provider = Array.from(users.values()).find(u => u.id === req.user.userId);
    if (!provider) {
      return res.status(404).json({ error: 'Provider not found' });
    }

    if (!job.applicants.find(a => a.providerId === req.user.userId)) {
      job.applicants.push({
        providerId: req.user.userId,
        providerName: `${provider.firstName} ${provider.lastName}`,
        appliedAt: new Date()
      });
      jobs.set(req.params.jobId, job);

      // Notify requester
      io.to(`user_${job.requesterId}`).emit('newApplication', {
        jobId: job.id,
        provider: {
          id: provider.id,
          name: `${provider.firstName} ${provider.lastName}`,
          profile: provider.profile
        }
      });
    }

    res.json({ message: 'Application submitted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Application failed' });
  }
});

app.get('/api/providers', authenticateToken, (req, res) => {
  try {
    const providers = Array.from(users.values())
      .filter(user => user.userType === 'provider' && user.verified)
      .map(user => ({
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        profile: user.profile,
        email: user.email
      }));
    
    res.json(providers);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch providers' });
  }
});

// CMS API Endpoints
app.get('/api/admin/users', async (req, res) => {
  try {
    console.log('Admin: Fetching all users');
    const userList = await dbHelpers.getAllUsers();
    const formattedUsers = userList.map(user => ({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      userType: user.userType,
      phone: user.phone,
      verified: user.verified,
      createdAt: user.createdAt
    }));
    console.log(`Admin: Found ${userList.length} users`);
    res.json({ users: formattedUsers });
  } catch (error) {
    console.error('Admin: Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.get('/api/admin/users/:id', async (req, res) => {
  try {
    const userId = req.params.id;
    console.log('=== USER DETAILS DEBUG ===');
    console.log('Admin: Fetching user details for ID:', userId);
    console.log('dbHelpers available:', typeof dbHelpers);
    console.log('getUserById function:', typeof dbHelpers.getUserById);
    
    const user = await dbHelpers.getUserById(userId);
    console.log('Database query result:', user);
    
    if (!user) {
      console.log('Admin: User not found:', userId);
      return res.status(404).json({ error: 'User not found' });
    }
    
    console.log('Admin: User details found:', user.email);
    res.json({ user });
  } catch (error) {
    console.error('=== USER DETAILS ERROR ===');
    console.error('Admin: Error fetching user details:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: 'Failed to fetch user details' });
  }
});

// Duplicate endpoint removed - using database version above

app.put('/api/admin/users/:id', async (req, res) => {
  try {
    const userId = req.params.id;
    const updates = req.body;
    
    console.log('Admin: Updating user:', userId, 'with updates:', updates);
    
    // Get user from database
    const user = await dbHelpers.getUserById(userId);
    if (!user) {
      console.log('Admin: User not found for update:', userId);
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Prepare update object
    const updateData = {};
    if (updates.firstName !== undefined) updateData.firstName = updates.firstName;
    if (updates.lastName !== undefined) updateData.lastName = updates.lastName;
    if (updates.phone !== undefined) updateData.phone = updates.phone;
    if (updates.verified !== undefined) updateData.verified = updates.verified ? 1 : 0;
    if (updates.status !== undefined) updateData.status = updates.status;
    
    console.log('Admin: Applying updates:', updateData);
    
    // Update user in database
    await dbHelpers.updateUser(userId, updateData);
    
    // Get updated user
    const updatedUser = await dbHelpers.getUserById(userId);
    
    console.log('Admin: User updated successfully:', userId);
    res.json({ 
      message: 'User updated successfully', 
      user: updatedUser
    });
  } catch (error) {
    console.error('Admin: Error updating user:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

app.delete('/api/admin/users/:id', async (req, res) => {
  try {
    const userId = req.params.id;
    
    console.log('Admin: Deleting user:', userId);
    
    // Check if user exists in database
    const user = await dbHelpers.getUserById(userId);
    if (!user) {
      console.log('Admin: User not found for deletion:', userId);
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Delete user from database
    await dbHelpers.deleteUser(userId);
    
    console.log('Admin: User deleted successfully:', userId);
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

app.post('/api/admin/users/:id/verify', async (req, res) => {
  try {
    const userId = req.params.id;
    
    console.log('Admin: Verifying user:', userId);
    
    // Check if user exists in database
    const user = await dbHelpers.getUserById(userId);
    if (!user) {
      console.log('Admin: User not found for verification:', userId);
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Update user verification status in database
    await dbHelpers.updateUser(userId, { 
      verified: 1,
      verifiedAt: new Date().toISOString()
    });
    
    console.log('Admin: User verified successfully:', userId);
    res.json({ message: 'User verified successfully' });
  } catch (error) {
    console.error('Admin: Error verifying user:', error);
    res.status(500).json({ error: 'Failed to verify user' });
  }
});

app.post('/api/admin/users/:id/suspend', async (req, res) => {
  try {
    const userId = req.params.id;
    const { reason } = req.body;
    
    console.log('Admin: Suspending user:', userId, 'with reason:', reason);
    
    // Check if user exists in database
    const user = await dbHelpers.getUserById(userId);
    if (!user) {
      console.log('Admin: User not found for suspension:', userId);
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Update user suspension status in database
    await dbHelpers.updateUser(userId, {
      status: 'suspended',
      suspendedAt: new Date().toISOString(),
      suspensionReason: reason || 'No reason provided'
    });
    
    console.log('Admin: User suspended successfully:', userId);
    res.json({ message: 'User suspended successfully' });
  } catch (error) {
    console.error('Admin: Error suspending user:', error);
    res.status(500).json({ error: 'Failed to suspend user' });
  }
});

app.post('/api/admin/users/:id/activate', async (req, res) => {
  try {
    const userId = req.params.id;
    
    console.log('Admin: Activating user:', userId);
    
    // Check if user exists in database
    const user = await dbHelpers.getUserById(userId);
    if (!user) {
      console.log('Admin: User not found for activation:', userId);
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Update user activation status in database
    await dbHelpers.updateUser(userId, {
      status: 'active',
      activatedAt: new Date().toISOString(),
      suspensionReason: null
    });
    
    console.log('Admin: User activated successfully:', userId);
    res.json({ message: 'User activated successfully' });
  } catch (error) {
    console.error('Admin: Error activating user:', error);
    res.status(500).json({ error: 'Failed to activate user' });
  }
});

// Enhanced Job Management APIs
// Get all jobs for admin dashboard
app.get('/api/admin/jobs', async (req, res) => {
  try {
    console.log('Admin: Fetching all jobs');
    
    // Get all jobs from database
    const jobs = await dbHelpers.getAllJobs();
    
    console.log('Admin: Found', jobs.length, 'jobs');
    res.json({ jobs });
  } catch (error) {
    console.error('Admin: Error fetching jobs:', error);
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

app.get('/api/admin/jobs/:id', async (req, res) => {
  try {
    const jobId = req.params.id;
    console.log('Getting job details for ID:', jobId);
    
    // Get job from database
    const job = await dbHelpers.getJobById(jobId);
    
    if (!job) {
      console.log('Job not found:', jobId);
      return res.status(404).json({ error: 'Job not found' });
    }
    
    console.log('Found job:', job);
    
    // Get requester details safely from database
    let requester = null;
    let provider = null;
    
    try {
      if (job.requesterId) {
        requester = await dbHelpers.getUserById(job.requesterId);
      }
      if (job.providerId) {
        provider = await dbHelpers.getUserById(job.providerId);
      }
    } catch (userError) {
      console.error('Error finding users:', userError);
    }
    
    // Return complete job details with safe property access
    const jobDetails = {
      ...job,
      requesterName: requester ? `${requester.firstName || ''} ${requester.lastName || ''}`.trim() || 'Unknown' : 'Unknown',
      requesterEmail: requester ? requester.email || 'Unknown' : 'Unknown',
      providerName: provider ? `${provider.firstName || ''} ${provider.lastName || ''}`.trim() || null : null,
      providerEmail: provider ? provider.email || null : null,
      applicationsCount: job.applications ? job.applications.length : 0,
      messagesCount: conversations && conversations.has(jobId) ? conversations.get(jobId).messages.length : 0
    };
    
    console.log('Returning job details:', jobDetails);
    res.json({ job: jobDetails });
  } catch (error) {
    console.error('Error in job details endpoint:', error);
    res.status(500).json({ error: 'Failed to fetch job details' });
  }
});

app.put('/api/admin/jobs/:id', async (req, res) => {
  try {
    const jobId = req.params.id;
    const updates = req.body;
    
    // Check if job exists in database
    const job = await dbHelpers.getJobById(jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    // Prepare updates object
    const updateFields = {};
    if (updates.title) updateFields.title = updates.title;
    if (updates.description) updateFields.description = updates.description;
    if (updates.budget) updateFields.budget = updates.budget;
    if (updates.location) updateFields.location = updates.location;
    if (updates.category) updateFields.category = updates.category;
    if (updates.status) updateFields.status = updates.status;
    if (updates.priority) updateFields.priority = updates.priority;
    if (updates.moderationStatus) updateFields.moderationStatus = updates.moderationStatus;
    if (updates.moderationNotes) updateFields.moderationNotes = updates.moderationNotes;
    
    updateFields.updatedAt = new Date();
    
    // Update job in database
    await dbHelpers.updateJob(jobId, updateFields);
    
    res.json({ message: 'Job updated successfully', job });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update job' });
  }
});

app.delete('/api/admin/jobs/:id', async (req, res) => {
  try {
    const jobId = req.params.id;
    
    // Check if job exists in database
    const job = await dbHelpers.getJobById(jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    // Delete job from database
    await dbHelpers.deleteJob(jobId);
    
    // Also clean up related data
    if (conversations.has(jobId)) {
      conversations.delete(jobId);
    }
    
    res.json({ message: 'Job deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete job' });
  }
});

app.post('/api/admin/jobs/:id/approve', async (req, res) => {
  try {
    const jobId = req.params.id;
    const { notes } = req.body;
    
    // Check if job exists in database
    const job = await dbHelpers.getJobById(jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    // Update job in database
    await dbHelpers.updateJob(jobId, {
      moderationStatus: 'approved',
      status: 'open',
      approvedAt: new Date(),
      moderationNotes: notes || 'Job approved by admin'
    });
    
    res.json({ message: 'Job approved successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to approve job' });
  }
});

app.post('/api/admin/jobs/:id/reject', (req, res) => {
  try {
    const jobId = req.params.id;
    const { reason } = req.body;
    
    if (!jobs.has(jobId)) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    const job = jobs.get(jobId);
    job.moderationStatus = 'rejected';
    job.status = 'rejected';
    job.rejectedAt = new Date();
    job.rejectionReason = reason || 'No reason provided';
    job.moderationNotes = `Rejected: ${reason || 'No reason provided'}`;
    jobs.set(jobId, job);
    
    res.json({ message: 'Job rejected successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reject job' });
  }
});

app.post('/api/admin/jobs/:id/suspend', async (req, res) => {
  try {
    const jobId = req.params.id;
    const { reason } = req.body;
    
    // Check if job exists in database
    const job = await dbHelpers.getJobById(jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    // Update job in database
    await dbHelpers.updateJob(jobId, {
      status: 'suspended',
      suspendedAt: new Date(),
      suspensionReason: reason || 'No reason provided',
      moderationNotes: `Suspended: ${reason || 'No reason provided'}`
    });
    
    res.json({ message: 'Job suspended successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to suspend job' });
  }
});

app.post('/api/admin/jobs/:id/reopen', async (req, res) => {
  try {
    const jobId = req.params.id;
    
    // Check if job exists in database
    const job = await dbHelpers.getJobById(jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    // Update job in database
    await dbHelpers.updateJob(jobId, {
      status: 'open',
      reopenedAt: new Date(),
      moderationNotes: 'Job reopened by admin',
      suspensionReason: null
    });
    
    res.json({ message: 'Job reopened successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reopen job' });
  }
});

app.get('/api/admin/stats', (req, res) => {
  try {
    const jobsArray = Array.from(jobs.values());
    const stats = {
      totalUsers: users.size,
      totalJobs: jobs.size,
      requesters: Array.from(users.values()).filter(u => u.userType === 'requester').length,
      providers: Array.from(users.values()).filter(u => u.userType === 'provider').length,
      verifiedUsers: Array.from(users.values()).filter(u => u.verified).length,
      openJobs: jobsArray.filter(j => j.status === 'open').length,
      completedJobs: jobsArray.filter(j => j.status === 'completed').length,
      suspendedJobs: jobsArray.filter(j => j.status === 'suspended').length,
      pendingJobs: jobsArray.filter(j => j.moderationStatus === 'pending').length
    };
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('joinRoom', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`User ${userId} joined their room`);
  });

  socket.on('trackingUpdate', (data) => {
    // Broadcast location update to relevant users
    socket.to(`job_${data.jobId}`).emit('locationUpdate', data);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Health check endpoint for production deployment
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0'
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Visit http://localhost:${PORT} to access the application`);
  console.log(`Health check available at http://localhost:${PORT}/health`);
});
