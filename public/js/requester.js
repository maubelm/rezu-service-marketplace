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

    socket.on('newApplication', (data) => {
        showNotification(`New application received for your job!`, 'info');
        if (document.getElementById('myJobsSection').style.display !== 'none') {
            loadMyJobs();
        }
    });

    socket.on('locationUpdate', (data) => {
        console.log('Location update:', data);
        // Update tracking display
    });
}

// Check if user is already logged in
function checkAuth() {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('currentUser');
    
    if (token && user) {
        authToken = token;
        currentUser = JSON.parse(user);
        showDashboard();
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
    
    if (socket) {
        socket.emit('joinRoom', currentUser.id);
    }
}

function hideAllDashboardSections() {
    document.getElementById('postJobSection').classList.add('hidden');
    document.getElementById('myJobsSection').classList.add('hidden');
    document.getElementById('providersSection').classList.add('hidden');
}

function showPostJob() {
    hideAllDashboardSections();
    document.getElementById('postJobSection').classList.remove('hidden');
}

function showMyJobs() {
    hideAllDashboardSections();
    document.getElementById('myJobsSection').classList.remove('hidden');
    loadMyJobs();
}

function showProviders() {
    hideAllDashboardSections();
    document.getElementById('providersSection').classList.remove('hidden');
    loadProviders();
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
        userType: 'requester'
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

// Job posting functions
async function postJob(event) {
    event.preventDefault();
    
    const jobData = {
        title: document.getElementById('jobTitle').value,
        category: document.getElementById('jobCategory').value,
        description: document.getElementById('jobDescription').value,
        experienceLevel: document.getElementById('experienceLevel').value,
        urgency: document.getElementById('urgency').value,
        location: document.getElementById('location').value,
        budget: document.getElementById('budget').value
    };

    try {
        const response = await fetch('/api/jobs', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(jobData)
        });

        const data = await response.json();
        
        if (response.ok) {
            showNotification('Service request posted successfully!', 'success');
            document.getElementById('postJobSection').querySelector('form').reset();
            showMyJobs();
        } else {
            showNotification(data.error || 'Failed to post job', 'error');
        }
    } catch (error) {
        showNotification('Failed to post job. Please try again.', 'error');
    }
}

async function loadMyJobs() {
    try {
        const response = await fetch('/api/jobs', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        const jobs = await response.json();
        
        if (response.ok) {
            displayJobs(jobs);
        } else {
            showNotification('Failed to load jobs', 'error');
        }
    } catch (error) {
        showNotification('Failed to load jobs', 'error');
    }
}

function displayJobs(jobs) {
    const jobsList = document.getElementById('jobsList');
    
    if (jobs.length === 0) {
        jobsList.innerHTML = '<p>No service requests posted yet. <a href="#" onclick="showPostJob()">Post your first request</a></p>';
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
                <span>👥 ${job.applicants.length} applicants</span>
            </div>
            <div class="job-description">
                <p>${job.description}</p>
            </div>
            ${job.applicants.length > 0 ? `
                <div style="margin-top: 1rem;">
                    <h5>Applicants:</h5>
                    ${job.applicants.map(applicant => `
                        <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.5rem; background: #f8f9fa; margin: 0.5rem 0; border-radius: 5px;">
                            <span>${applicant.providerName}</span>
                            <div>
                                <button class="btn btn-success" style="padding: 0.25rem 0.5rem; font-size: 0.8rem;" onclick="selectProvider('${job.id}', '${applicant.providerId}')">Select</button>
                                <button class="btn btn-secondary" style="padding: 0.25rem 0.5rem; font-size: 0.8rem;" onclick="viewProviderProfile('${applicant.providerId}')">View Profile</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            ` : ''}
            <div class="job-actions" style="margin-top: 1rem;">
                <button class="btn btn-secondary" onclick="editJob('${job.id}')">Edit</button>
                <button class="btn btn-danger" onclick="deleteJob('${job.id}')">Delete</button>
            </div>
        </div>
    `).join('');
}

async function loadProviders() {
    try {
        const response = await fetch('/api/providers', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        const providers = await response.json();
        
        if (response.ok) {
            displayProviders(providers);
        } else {
            showNotification('Failed to load providers', 'error');
        }
    } catch (error) {
        showNotification('Failed to load providers', 'error');
    }
}

function displayProviders(providers) {
    const providersList = document.getElementById('providersList');
    
    if (providers.length === 0) {
        providersList.innerHTML = '<p>No professionals available at the moment.</p>';
        return;
    }

    providersList.innerHTML = providers.map(provider => `
        <div class="provider-card">
            <div class="provider-avatar">
                ${provider.name.charAt(0).toUpperCase()}
            </div>
            <div class="provider-info" style="flex: 1;">
                <h4>${provider.name}</h4>
                <p><strong>Skills:</strong> ${provider.profile.skills || 'Not specified'}</p>
                <p><strong>Experience:</strong> ${provider.profile.experience || 'Not specified'}</p>
                <p><strong>Location:</strong> ${provider.profile.location || 'Not specified'}</p>
            </div>
            <div>
                <button class="btn btn-primary" onclick="inviteProvider('${provider.id}')">Invite</button>
                <button class="btn btn-secondary" onclick="viewProviderProfile('${provider.id}')">View Profile</button>
            </div>
        </div>
    `).join('');
}

// Utility functions
function selectProvider(jobId, providerId) {
    showNotification('Provider selection feature coming soon!', 'info');
}

function viewProviderProfile(providerId) {
    showNotification('Provider profile view coming soon!', 'info');
}

function inviteProvider(providerId) {
    showNotification('Provider invitation feature coming soon!', 'info');
}

function editJob(jobId) {
    showNotification('Job editing feature coming soon!', 'info');
}

function deleteJob(jobId) {
    if (confirm('Are you sure you want to delete this service request?')) {
        showNotification('Job deletion feature coming soon!', 'info');
    }
}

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
