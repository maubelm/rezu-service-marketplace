// Global variables
let socket;
let currentUser = null;
let authToken = null;

// Initialize socket connection
function initSocket() {
    socket = io();
    
    socket.on('connect', () => {
        console.log('Connected to server');
        if (currentUser) {
            socket.emit('joinRoom', currentUser.id);
        }
    });

    socket.on('newJob', (job) => {
        showNotification(`New service request available: ${job.title}`, 'info');
        if (document.getElementById('availableJobsSection').style.display !== 'none') {
            loadAvailableJobs();
        }
    });

    socket.on('jobUpdate', (data) => {
        console.log('Job update:', data);
        showNotification(`Job update: ${data.message}`, 'info');
    });
}

// Check if user is already logged in
function checkAuth() {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('currentUser');
    
    if (token && user) {
        authToken = token;
        currentUser = JSON.parse(user);
        if (currentUser.userType === 'provider') {
            showDashboard();
        }
    }
}

// Show/hide sections
function showLogin() {
    document.getElementById('loginForm').classList.remove('hidden');
    document.getElementById('registerForm').classList.add('hidden');
    document.getElementById('verificationForm').classList.add('hidden');
}

function showRegister() {
    document.getElementById('registerForm').classList.remove('hidden');
    document.getElementById('loginForm').classList.add('hidden');
    document.getElementById('verificationForm').classList.add('hidden');
}

function showDashboard() {
    document.getElementById('authSection').classList.add('hidden');
    document.getElementById('dashboardSection').classList.remove('hidden');
    document.getElementById('userName').textContent = currentUser.firstName;
    
    // Hide all dashboard sections initially
    hideAllDashboardSections();
    
    // Show profile section by default for new users
    showProfile();
    
    if (socket) {
        socket.emit('joinRoom', currentUser.id);
    }
}

function hideAllDashboardSections() {
    document.getElementById('profileSection').classList.add('hidden');
    document.getElementById('availableJobsSection').classList.add('hidden');
    document.getElementById('myApplicationsSection').classList.add('hidden');
    document.getElementById('activeJobsSection').classList.add('hidden');
}

function showProfile() {
    hideAllDashboardSections();
    document.getElementById('profileSection').classList.remove('hidden');
    loadProfile();
}

function showAvailableJobs() {
    hideAllDashboardSections();
    document.getElementById('availableJobsSection').classList.remove('hidden');
    loadAvailableJobs();
}

function showMyApplications() {
    hideAllDashboardSections();
    document.getElementById('myApplicationsSection').classList.remove('hidden');
    loadMyApplications();
}

function showActiveJobs() {
    hideAllDashboardSections();
    document.getElementById('activeJobsSection').classList.remove('hidden');
    loadActiveJobs();
}

// Authentication functions
async function register(event) {
    event.preventDefault();
    
    const formData = {
        firstName: document.getElementById('firstName').value,
        lastName: document.getElementById('lastName').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        password: document.getElementById('password').value,
        userType: 'provider'
    };

    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();
        
        if (response.ok) {
            showNotification('Registration successful! Please check console for verification code.', 'success');
            document.getElementById('registerForm').classList.add('hidden');
            document.getElementById('verificationForm').classList.remove('hidden');
            // Store email for verification
            localStorage.setItem('verificationEmail', formData.email);
        } else {
            showNotification(data.error || 'Registration failed', 'error');
        }
    } catch (error) {
        showNotification('Registration failed. Please try again.', 'error');
    }
}

async function login(event) {
    event.preventDefault();
    
    const formData = {
        email: document.getElementById('loginEmail').value,
        password: document.getElementById('loginPassword').value
    };

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();
        
        if (response.ok) {
            if (data.user.userType !== 'provider') {
                showNotification('Please use the customer login page', 'error');
                return;
            }
            
            authToken = data.token;
            currentUser = data.user;
            
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            showNotification('Login successful!', 'success');
            showDashboard();
        } else {
            showNotification(data.error || 'Login failed', 'error');
        }
    } catch (error) {
        showNotification('Login failed. Please try again.', 'error');
    }
}

async function verify(event) {
    event.preventDefault();
    
    const email = localStorage.getItem('verificationEmail');
    const code = document.getElementById('verificationCode').value;

    try {
        const response = await fetch('/api/verify', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, code })
        });

        const data = await response.json();
        
        if (response.ok) {
            authToken = data.token;
            currentUser = data.user;
            
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            localStorage.removeItem('verificationEmail');
            
            showNotification('Account verified successfully!', 'success');
            showDashboard();
        } else {
            showNotification(data.error || 'Verification failed', 'error');
        }
    } catch (error) {
        showNotification('Verification failed. Please try again.', 'error');
    }
}

function logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    authToken = null;
    currentUser = null;
    
    document.getElementById('authSection').classList.remove('hidden');
    document.getElementById('dashboardSection').classList.add('hidden');
    
    showNotification('Logged out successfully', 'info');
}

// Profile functions
function loadProfile() {
    // Load existing profile data if available
    // This would typically come from the server
    console.log('Loading profile data...');
}

async function updateProfile(event) {
    event.preventDefault();
    
    const formData = new FormData();
    const profileData = {
        profession: document.getElementById('profession').value,
        experience: document.getElementById('experience').value,
        skills: document.getElementById('skills').value,
        workHistory: document.getElementById('workHistory').value,
        location: document.getElementById('location').value,
        hourlyRate: document.getElementById('hourlyRate').value,
        availability: document.getElementById('availability').value,
        bio: document.getElementById('bio').value,
        certifications: document.getElementById('certifications').value
    };
    
    formData.append('profileData', JSON.stringify(profileData));
    
    const photoFile = document.getElementById('photo').files[0];
    if (photoFile) {
        formData.append('photo', photoFile);
    }

    try {
        const response = await fetch('/api/profile', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`
            },
            body: formData
        });

        const data = await response.json();
        
        if (response.ok) {
            showNotification('Profile updated successfully!', 'success');
        } else {
            showNotification(data.error || 'Failed to update profile', 'error');
        }
    } catch (error) {
        showNotification('Failed to update profile. Please try again.', 'error');
    }
}

// Job functions
async function loadAvailableJobs() {
    try {
        const response = await fetch('/api/jobs', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        const jobs = await response.json();
        
        if (response.ok) {
            displayAvailableJobs(jobs);
        } else {
            showNotification('Failed to load jobs', 'error');
        }
    } catch (error) {
        showNotification('Failed to load jobs', 'error');
    }
}

function displayAvailableJobs(jobs) {
    const jobsList = document.getElementById('availableJobsList');
    
    if (jobs.length === 0) {
        jobsList.innerHTML = '<p>No service requests available at the moment. Check back later!</p>';
        return;
    }

    jobsList.innerHTML = jobs.map(job => `
        <div class="job-card">
            <div class="job-title">
                <h4>${job.title}</h4>
                <span class="status-badge status-${job.status}">${job.status}</span>
            </div>
            <div class="job-meta">
                <span>📍 ${job.location}</span>
                <span>⏰ ${job.urgency}</span>
                <span>🎯 ${job.experienceLevel} level</span>
                <span>💰 ${job.budget || 'Budget not specified'}</span>
            </div>
            <div class="job-description">
                <p>${job.description}</p>
            </div>
            <div class="job-actions" style="margin-top: 1rem;">
                <button class="btn btn-primary" onclick="applyToJob('${job.id}')">Apply Now</button>
                <button class="btn btn-secondary" onclick="viewJobDetails('${job.id}')">View Details</button>
            </div>
        </div>
    `).join('');
}

async function applyToJob(jobId) {
    try {
        const response = await fetch(`/api/jobs/${jobId}/apply`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        const data = await response.json();
        
        if (response.ok) {
            showNotification('Application submitted successfully!', 'success');
            loadAvailableJobs(); // Refresh the list
        } else {
            showNotification(data.error || 'Failed to apply', 'error');
        }
    } catch (error) {
        showNotification('Failed to apply. Please try again.', 'error');
    }
}

function viewJobDetails(jobId) {
    showNotification('Job details view coming soon!', 'info');
}

function loadMyApplications() {
    document.getElementById('applicationsList').innerHTML = '<p>My applications feature coming soon!</p>';
}

function loadActiveJobs() {
    document.getElementById('activeJobsList').innerHTML = '<p>Active jobs feature coming soon!</p>';
}

// Utility functions
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    initSocket();
    checkAuth();
    
    // Show login form by default
    if (!currentUser) {
        showLogin();
    }
});
