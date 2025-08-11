// Global variables
let allUsers = [];
let allJobs = [];

// Initialize admin dashboard
document.addEventListener('DOMContentLoaded', () => {
    loadDashboardStats();
    showUsers(); // Show users section by default
});

// Dashboard functions
function hideAllSections() {
    document.getElementById('usersSection').classList.add('hidden');
    document.getElementById('jobsSection').classList.add('hidden');
    document.getElementById('reportsSection').classList.add('hidden');
    document.getElementById('settingsSection').classList.add('hidden');
}

function showUsers() {
    hideAllSections();
    document.getElementById('usersSection').classList.remove('hidden');
    loadUsers();
}

function showJobs() {
    hideAllSections();
    document.getElementById('jobsSection').classList.remove('hidden');
    loadJobs();
}

function showReports() {
    hideAllSections();
    document.getElementById('reportsSection').classList.remove('hidden');
}

function showSettings() {
    hideAllSections();
    document.getElementById('settingsSection').classList.remove('hidden');
}

// Load dashboard statistics
function loadDashboardStats() {
    // Mock data - in real implementation, this would come from API
    const stats = {
        totalUsers: 156,
        activeJobs: 23,
        totalProviders: 89,
        totalCustomers: 67
    };
    
    document.getElementById('totalUsers').textContent = stats.totalUsers;
    document.getElementById('activeJobs').textContent = stats.activeJobs;
    document.getElementById('totalProviders').textContent = stats.totalProviders;
    document.getElementById('totalCustomers').textContent = stats.totalCustomers;
}

// User management functions
async function loadUsers() {
    try {
        const response = await fetch('/api/admin/users');
        const data = await response.json();
        
        if (response.ok && data.users) {
            // Transform API data to match display format
            allUsers = data.users.map(user => ({
                id: user.id,
                name: `${user.firstName} ${user.lastName}`.trim() || 'No Name',
                email: user.email,
                type: user.userType,
                status: user.verified ? 'verified' : 'pending',
                joinDate: new Date(user.createdAt).toISOString().split('T')[0],
                profession: user.userType === 'provider' ? 'Service Provider' : null,
                phone: user.phone
            }));
            
            displayUsers(allUsers);
            console.log(`Loaded ${allUsers.length} users from API`);
        } else {
            console.error('Failed to load users:', data.error || 'Unknown error');
            showNotification('Failed to load users', 'error');
        }
    } catch (error) {
        console.error('Error loading users:', error);
        showNotification('Error connecting to server', 'error');
        // Fallback to empty array
        allUsers = [];
        displayUsers(allUsers);
    }
}

function displayUsers(users) {
    const userTableBody = document.getElementById('userTableBody');
    userTableBody.innerHTML = users.map(user => {
        const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'N/A';
        const statusColor = user.verified ? 'status-completed' : 'status-open';
        const userTypeColor = user.userType === 'provider' ? 'status-in-progress' : 'status-open';
        const userStatus = user.status || 'active';
        const statusBadgeColor = userStatus === 'active' ? 'status-completed' : 
                                userStatus === 'suspended' ? 'status-danger' : 'status-open';
        
        return `
        <tr style="border-bottom: 1px solid #dee2e6;">
            <td style="padding: 1rem;">${fullName}</td>
            <td style="padding: 1rem;">${user.email}</td>
            <td style="padding: 1rem;">
                <span class="status-badge ${userTypeColor}">
                    ${user.userType}
                </span>
            </td>
            <td style="padding: 1rem;">
                <span class="status-badge ${statusColor}">
                    ${user.verified ? 'Verified' : 'Unverified'}
                </span>
            </td>
            <td style="padding: 1rem;">
                <span class="status-badge ${statusBadgeColor}">
                    ${userStatus}
                </span>
            </td>
            <td style="padding: 1rem;">${formatDate(user.createdAt)}</td>
            <td style="padding: 1rem;">
                <button class="btn btn-secondary" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; margin-right: 0.25rem;" onclick="viewUserDetails('${user.id}')">View</button>
                <button class="btn btn-primary" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; margin-right: 0.25rem;" onclick="editUser('${user.id}')">Edit</button>
                ${!user.verified ? `<button class="btn btn-success" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; margin-right: 0.25rem;" onclick="verifyUser('${user.id}')">Verify</button>` : ''}
                ${userStatus === 'active' ? 
                    `<button class="btn btn-warning" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; margin-right: 0.25rem;" onclick="suspendUser('${user.id}')">Suspend</button>` :
                    `<button class="btn btn-success" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; margin-right: 0.25rem;" onclick="activateUser('${user.id}')">Activate</button>`
                }
                <button class="btn btn-danger" style="padding: 0.25rem 0.5rem; font-size: 0.8rem;" onclick="deleteUser('${user.id}')">Delete</button>
            </td>
        </tr>
        `;
    }).join('');
}

function filterUsers() {
    const searchTerm = document.getElementById('userSearch').value.toLowerCase();
    const filteredUsers = allUsers.filter(user => 
        user.firstName.toLowerCase().includes(searchTerm) || 
        user.lastName.toLowerCase().includes(searchTerm) || 
        user.email.toLowerCase().includes(searchTerm)
    );
    displayUsers(filteredUsers);
}

// Enhanced User Management Functions
async function viewUserDetails(userId) {
    console.log('=== USER DETAILS FUNCTION CALLED ===');
    console.log('User ID:', userId);
    
    try {
        const response = await fetch(`/api/admin/users/${userId}`);
        console.log('API Response status:', response.status);
        
        if (!response.ok) {
            console.error('API Error:', response.status, response.statusText);
            // Fallback: Find user from the current users list
            const user = allUsers.find(u => u.id === userId);
            if (user) {
                console.log('Using fallback user data:', user);
                showUserDetailsModal(user);
                return;
            } else {
                showNotification('User not found', 'error');
                return;
            }
        }
        
        const data = await response.json();
        console.log('API Response data:', data);
        
        if (data && data.user) {
            showUserDetailsModal(data.user);
        } else {
            console.error('No user data in response');
            showNotification('User data not available', 'error');
        }
    } catch (error) {
        console.error('Error in viewUserDetails:', error);
        // Fallback: Find user from the current users list
        const user = allUsers.find(u => u.id === userId);
        if (user) {
            console.log('Using fallback user data after error:', user);
            showUserDetailsModal(user);
        } else {
            showNotification('Failed to load user details', 'error');
        }
    }
}

function showUserDetailsModal(user) {
    console.log('=== SHOWING USER DETAILS MODAL ===');
    console.log('User data:', user);
    
    const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'N/A';
    
    // Create detailed user modal
    const modalContent = `
        <div style="max-width: 600px; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                <h3 style="margin: 0; color: #333;">User Details</h3>
                <button onclick="closeModal()" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: #666;">&times;</button>
            </div>
                    
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem;">
                        <div>
                            <strong>Full Name:</strong><br>
                            <span>${fullName}</span>
                        </div>
                        <div>
                            <strong>Email:</strong><br>
                            <span>${user.email}</span>
                        </div>
                        <div>
                            <strong>User Type:</strong><br>
                            <span class="status-badge ${user.userType === 'provider' ? 'status-in-progress' : 'status-open'}">${user.userType}</span>
                        </div>
                        <div>
                            <strong>Phone:</strong><br>
                            <span>${user.phone || 'N/A'}</span>
                        </div>
                        <div>
                            <strong>Status:</strong><br>
                            <span class="status-badge ${user.status === 'active' ? 'status-completed' : 'status-danger'}">${user.status || 'active'}</span>
                        </div>
                        <div>
                            <strong>Verified:</strong><br>
                            <span class="status-badge ${user.verified ? 'status-completed' : 'status-open'}">${user.verified ? 'Yes' : 'No'}</span>
                        </div>
                        <div>
                            <strong>Joined:</strong><br>
                            <span>${formatDate(user.createdAt)}</span>
                        </div>
                        <div>
                            <strong>Last Login:</strong><br>
                            <span>${user.lastLogin ? formatDate(user.lastLogin) : 'Never'}</span>
                        </div>
                    </div>
                    
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem;">
                        <div>
                            <strong>Jobs Posted:</strong><br>
                            <span style="font-size: 1.5rem; color: #007bff;">${user.jobsPosted || 0}</span>
                        </div>
                        <div>
                            <strong>Jobs Completed:</strong><br>
                            <span style="font-size: 1.5rem; color: #28a745;">${user.jobsCompleted || 0}</span>
                        </div>
                    </div>
                    
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem;">
                <div>
                    <strong>Full Name:</strong><br>
                    <span>${fullName}</span>
                </div>
                <div>
                    <strong>Email:</strong><br>
                    <span>${user.email}</span>
                </div>
                <div>
                    <strong>User Type:</strong><br>
                    <span class="status-badge ${user.userType === 'provider' ? 'status-in-progress' : 'status-open'}">${user.userType}</span>
                </div>
                <div>
                    <strong>Phone:</strong><br>
                    <span>${user.phone || 'N/A'}</span>
                </div>
                <div>
                    <strong>Status:</strong><br>
                    <span class="status-badge ${user.status === 'active' ? 'status-completed' : 'status-danger'}">${user.status || 'active'}</span>
                </div>
                <div>
                    <strong>Verified:</strong><br>
                    <span class="status-badge ${user.verified ? 'status-completed' : 'status-open'}">${user.verified ? 'Yes' : 'No'}</span>
                </div>
            </div>
            
            <div style="text-align: right;">
                <button class="btn btn-secondary" onclick="closeModal()">Close</button>
            </div>
        </div>
    `;
    
    showModal(modalContent);
}

async function editUser(userId) {
    try {
        const response = await fetch(`/api/admin/users/${userId}`);
        const data = await response.json();
        
        if (response.ok) {
            const user = data.user;
            
            const modalContent = `
                <div style="max-width: 500px; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                    <h3 style="margin-bottom: 1.5rem; color: #333;">Edit User</h3>
                    
                    <form id="editUserForm" onsubmit="saveUserChanges(event, '${userId}')">
                        <div style="margin-bottom: 1rem;">
                            <label style="display: block; margin-bottom: 0.5rem; font-weight: bold;">First Name:</label>
                            <input type="text" id="editFirstName" value="${user.firstName || ''}" style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                        </div>
                        
                        <div style="margin-bottom: 1rem;">
                            <label style="display: block; margin-bottom: 0.5rem; font-weight: bold;">Last Name:</label>
                            <input type="text" id="editLastName" value="${user.lastName || ''}" style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                        </div>
                        
                        <div style="margin-bottom: 1rem;">
                            <label style="display: block; margin-bottom: 0.5rem; font-weight: bold;">Phone:</label>
                            <input type="text" id="editPhone" value="${user.phone || ''}" style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                        </div>
                        
                        <div style="margin-bottom: 1rem;">
                            <label style="display: block; margin-bottom: 0.5rem; font-weight: bold;">Status:</label>
                            <select id="editStatus" style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                                <option value="active" ${user.status === 'active' ? 'selected' : ''}>Active</option>
                                <option value="suspended" ${user.status === 'suspended' ? 'selected' : ''}>Suspended</option>
                            </select>
                        </div>
                        
                        <div style="margin-bottom: 1.5rem;">
                            <label style="display: flex; align-items: center;">
                                <input type="checkbox" id="editVerified" ${user.verified ? 'checked' : ''} style="margin-right: 0.5rem;">
                                <span>Verified User</span>
                            </label>
                        </div>
                        
                        <div style="text-align: right;">
                            <button type="button" class="btn btn-secondary" onclick="closeModal()" style="margin-right: 1rem;">Cancel</button>
                            <button type="submit" class="btn btn-primary">Save Changes</button>
                        </div>
                    </form>
                </div>
            `;
            
            showModal(modalContent);
        } else {
            showNotification(data.error || 'Failed to load user details', 'error');
        }
    } catch (error) {
        showNotification('Failed to load user details', 'error');
    }
}

async function saveUserChanges(event, userId) {
    event.preventDefault();
    
    const updates = {
        firstName: document.getElementById('editFirstName').value,
        lastName: document.getElementById('editLastName').value,
        phone: document.getElementById('editPhone').value,
        status: document.getElementById('editStatus').value,
        verified: document.getElementById('editVerified').checked
    };
    
    try {
        const response = await fetch(`/api/admin/users/${userId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updates)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('User updated successfully', 'success');
            closeModal();
            loadUsers(); // Refresh user list
        } else {
            showNotification(data.error || 'Failed to update user', 'error');
        }
    } catch (error) {
        showNotification('Failed to update user', 'error');
    }
}

async function verifyUser(userId) {
    const modalContent = `
        <div style="max-width: 400px; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h3 style="margin-bottom: 1rem; color: #333;">Verify User</h3>
            <p style="margin-bottom: 1.5rem; color: #666;">Are you sure you want to verify this user? This will mark them as a verified user on the platform.</p>
            <div style="text-align: right;">
                <button class="btn btn-secondary" onclick="closeModal()" style="margin-right: 1rem;">Cancel</button>
                <button class="btn btn-success" onclick="confirmVerifyUser('${userId}')">Verify User</button>
            </div>
        </div>
    `;
    showModal(modalContent);
}

async function confirmVerifyUser(userId) {
    closeModal();
    try {
        const response = await fetch(`/api/admin/users/${userId}/verify`, {
            method: 'POST'
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('User verified successfully', 'success');
            loadUsers(); // Refresh user list
        } else {
            showNotification(data.error || 'Failed to verify user', 'error');
        }
    } catch (error) {
        showNotification('Failed to verify user', 'error');
    }
}

async function suspendUser(userId) {
    const modalContent = `
        <div style="max-width: 500px; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h3 style="margin-bottom: 1rem; color: #333;">Suspend User</h3>
            <p style="margin-bottom: 1rem; color: #666;">Please provide a reason for suspending this user:</p>
            
            <form id="suspendUserForm" onsubmit="confirmSuspendUser(event, '${userId}')">
                <div style="margin-bottom: 1.5rem;">
                    <textarea id="suspensionReason" placeholder="Enter reason for suspension..." 
                        style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px; min-height: 100px; resize: vertical;" 
                        required></textarea>
                </div>
                
                <div style="text-align: right;">
                    <button type="button" class="btn btn-secondary" onclick="closeModal()" style="margin-right: 1rem;">Cancel</button>
                    <button type="submit" class="btn btn-warning">Suspend User</button>
                </div>
            </form>
        </div>
    `;
    showModal(modalContent);
}

async function confirmSuspendUser(event, userId) {
    event.preventDefault();
    const reason = document.getElementById('suspensionReason').value.trim();
    
    if (!reason) {
        showNotification('Please provide a reason for suspension', 'error');
        return;
    }
    
    closeModal();
    
    try {
        const response = await fetch(`/api/admin/users/${userId}/suspend`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ reason })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('User suspended successfully', 'success');
            loadUsers(); // Refresh user list
        } else {
            showNotification(data.error || 'Failed to suspend user', 'error');
        }
    } catch (error) {
        showNotification('Failed to suspend user', 'error');
    }
}

async function activateUser(userId) {
    const modalContent = `
        <div style="max-width: 400px; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h3 style="margin-bottom: 1rem; color: #333;">Activate User</h3>
            <p style="margin-bottom: 1.5rem; color: #666;">Are you sure you want to activate this user? This will restore their access to the platform.</p>
            <div style="text-align: right;">
                <button class="btn btn-secondary" onclick="closeModal()" style="margin-right: 1rem;">Cancel</button>
                <button class="btn btn-success" onclick="confirmActivateUser('${userId}')">Activate User</button>
            </div>
        </div>
    `;
    showModal(modalContent);
}

async function confirmActivateUser(userId) {
    closeModal();
    try {
        const response = await fetch(`/api/admin/users/${userId}/activate`, {
            method: 'POST'
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('User activated successfully', 'success');
            loadUsers(); // Refresh user list
        } else {
            showNotification(data.error || 'Failed to activate user', 'error');
        }
    } catch (error) {
        showNotification('Failed to activate user', 'error');
    }
}

async function deleteUser(userId) {
    const modalContent = `
        <div style="max-width: 450px; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h3 style="margin-bottom: 1rem; color: #dc3545;">⚠️ Delete User</h3>
            <p style="margin-bottom: 1rem; color: #666;"><strong>Warning:</strong> This action cannot be undone!</p>
            <p style="margin-bottom: 1.5rem; color: #666;">Are you sure you want to permanently delete this user? All their data, including job history and profile information, will be removed from the system.</p>
            <div style="text-align: right;">
                <button class="btn btn-secondary" onclick="closeModal()" style="margin-right: 1rem;">Cancel</button>
                <button class="btn btn-danger" onclick="confirmDeleteUser('${userId}')">Delete User</button>
            </div>
        </div>
    `;
    showModal(modalContent);
}

async function confirmDeleteUser(userId) {
    closeModal();
    try {
        const response = await fetch(`/api/admin/users/${userId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('User deleted successfully', 'success');
            loadUsers(); // Refresh user list
        } else {
            showNotification(data.error || 'Failed to delete user', 'error');
        }
    } catch (error) {
        showNotification('Failed to delete user', 'error');
    }
}

function showJobActionModal(title, message, inputLabel, actionText, onConfirm, required = false) {
    const modalContent = `
        <div style="max-width: 500px; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h3 style="margin-bottom: 1rem; color: #333;">${title}</h3>
            <p style="margin-bottom: 1rem; color: #666;">${message}</p>
            <div style="margin-bottom: 1.5rem;">
                <label style="display: block; margin-bottom: 0.5rem; font-weight: bold; color: #333;">${inputLabel}</label>
                <textarea id="jobActionInput" class="form-control" rows="3" placeholder="${required ? 'Required...' : 'Optional...'}" style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; resize: vertical;"></textarea>
            </div>
            <div style="text-align: right;">
                <button class="btn btn-secondary" onclick="closeModal()" style="margin-right: 1rem;">Cancel</button>
                <button class="btn btn-primary" onclick="confirmJobAction('${required}')">${actionText}</button>
            </div>
        </div>
    `;
    
    // Store the callback function globally for the confirm button
    window.currentJobActionCallback = onConfirm;
    showModal(modalContent);
    
    // Focus on the input after modal is shown
    setTimeout(() => {
        const input = document.getElementById('jobActionInput');
        if (input) input.focus();
    }, 100);
}

function confirmJobAction(required) {
    const input = document.getElementById('jobActionInput');
    const value = input ? input.value.trim() : '';
    
    if (required === 'true' && !value) {
        showNotification('This field is required', 'error');
        return;
    }
    
    closeModal();
    if (window.currentJobActionCallback) {
        window.currentJobActionCallback(value);
        window.currentJobActionCallback = null;
    }
}

// Enhanced Job Management Functions
async function loadJobs() {
    try {
        console.log('Loading jobs from API...');
        const response = await fetch('/api/admin/jobs');
        const data = await response.json();
        
        console.log('Jobs API response:', response.status, data);
        
        if (response.ok) {
            allJobs = data.jobs || [];
            console.log(`Loaded ${allJobs.length} jobs from API:`, allJobs);
            displayJobs(allJobs);
        } else {
            console.error('Failed to load jobs:', data.error);
            showNotification(data.error || 'Failed to load jobs', 'error');
            allJobs = [];
            displayJobs([]);
        }
    } catch (error) {
        console.error('Error loading jobs:', error);
        showNotification('Failed to connect to server', 'error');
        allJobs = [];
        displayJobs([]);
    }
}

function displayJobs(jobs) {
    const jobTableBody = document.getElementById('jobTableBody');
    
    if (jobs.length === 0) {
        jobTableBody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 2rem; color: #666;">No jobs found</td></tr>';
        return;
    }
    
    jobTableBody.innerHTML = jobs.map(job => {
        const requesterName = job.requesterName || 'Unknown';
        const statusColor = getJobStatusColor(job.status);
        const moderationColor = getModerationStatusColor(job.moderationStatus);
        const budget = job.budget ? `$${job.budget}` : 'N/A';
        
        return `
        <tr style="border-bottom: 1px solid #dee2e6;">
            <td style="padding: 1rem;">
                <strong>${job.title}</strong><br>
                <small style="color: #666;">${job.category || 'Uncategorized'}</small>
            </td>
            <td style="padding: 1rem;">${requesterName}</td>
            <td style="padding: 1rem;">${budget}</td>
            <td style="padding: 1rem;">
                <span class="status-badge ${statusColor}">
                    ${job.status || 'pending'}
                </span>
            </td>
            <td style="padding: 1rem;">
                <span class="status-badge ${moderationColor}">
                    ${job.moderationStatus || 'pending'}
                </span>
            </td>
            <td style="padding: 1rem;">${job.location || 'N/A'}</td>
            <td style="padding: 1rem;">${formatDate(job.createdAt || job.createdDate)}</td>
            <td style="padding: 1rem;">
                <button class="btn btn-secondary" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; margin-right: 0.25rem;" onclick="viewJobDetails('${job.id}')">View</button>
                <button class="btn btn-primary" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; margin-right: 0.25rem;" onclick="editJob('${job.id}')">Edit</button>
                ${job.moderationStatus === 'pending' ? `<button class="btn btn-success" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; margin-right: 0.25rem;" onclick="approveJob('${job.id}')">Approve</button>` : ''}
                ${job.moderationStatus === 'pending' ? `<button class="btn btn-warning" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; margin-right: 0.25rem;" onclick="rejectJob('${job.id}')">Reject</button>` : ''}
                ${job.status === 'open' || job.status === 'in-progress' ? `<button class="btn btn-warning" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; margin-right: 0.25rem;" onclick="suspendJob('${job.id}')">Suspend</button>` : ''}
                ${job.status === 'suspended' ? `<button class="btn btn-success" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; margin-right: 0.25rem;" onclick="reopenJob('${job.id}')">Reopen</button>` : ''}
                <button class="btn btn-danger" style="padding: 0.25rem 0.5rem; font-size: 0.8rem;" onclick="deleteJob('${job.id}')">Delete</button>
            </td>
        </tr>
        `;
    }).join('');
}

function getJobStatusColor(status) {
    switch(status) {
        case 'open': return 'status-open';
        case 'in-progress': return 'status-in-progress';
        case 'completed': return 'status-completed';
        case 'suspended': return 'status-danger';
        case 'rejected': return 'status-danger';
        default: return 'status-open';
    }
}

function getModerationStatusColor(status) {
    switch(status) {
        case 'approved': return 'status-completed';
        case 'rejected': return 'status-danger';
        case 'pending': return 'status-open';
        default: return 'status-open';
    }
}

function filterJobs() {
    const searchTerm = document.getElementById('jobSearch').value.toLowerCase();
    const statusFilter = document.getElementById('jobStatusFilter').value;
    const moderationFilter = document.getElementById('moderationFilter').value;
    
    let filteredJobs = allJobs.filter(job => {
        const matchesSearch = !searchTerm || 
            job.title.toLowerCase().includes(searchTerm) ||
            (job.requesterName && job.requesterName.toLowerCase().includes(searchTerm)) ||
            (job.category && job.category.toLowerCase().includes(searchTerm));
        
        const matchesStatus = !statusFilter || job.status === statusFilter;
        const matchesModeration = !moderationFilter || job.moderationStatus === moderationFilter;
        
        return matchesSearch && matchesStatus && matchesModeration;
    });
    
    displayJobs(filteredJobs);
}

// Job Detail Modal Functions
async function viewJobDetails(jobId) {
    try {
        console.log('=== STARTING JOB VIEW ===');
        console.log('Loading job details for ID:', jobId);
        
        // Close any existing modals first
        closeModal();
        
        const response = await fetch(`/api/admin/jobs/${jobId}`);
        console.log('Job details response status:', response.status);
        
        if (!response.ok) {
            console.error('Job details API error:', response.status, response.statusText);
            showNotification(`Failed to load job details: ${response.status}`, 'error');
            return;
        }
        
        const data = await response.json();
        console.log('Job details data received:', data);
        
        if (data && data.job) {
            console.log('Showing job details modal...');
            showJobDetailsModal(data.job);
        } else {
            console.error('No job data in response:', data);
            showNotification('Job data not found', 'error');
        }
    } catch (error) {
        console.error('Error loading job details:', error);
        showNotification('Failed to connect to server', 'error');
    }
}

function showJobDetailsModal(job) {
    const modal = document.getElementById('jobDetailsModal');
    const content = document.getElementById('jobDetailsContent');
    
    if (!modal || !content) {
        console.error('Job details modal elements not found');
        showNotification('Modal display error', 'error');
        return;
    }
    
    content.innerHTML = `
        <h3 style="margin-bottom: 1rem; color: #333;">${job.title}</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
            <div>
                <strong>Category:</strong> ${job.category || 'N/A'}<br>
                <strong>Budget:</strong> ${job.budget ? `$${job.budget}` : 'N/A'}<br>
                <strong>Location:</strong> ${job.location || 'N/A'}<br>
                <strong>Status:</strong> <span class="status-badge ${getJobStatusColor(job.status)}">${job.status}</span><br>
                <strong>Moderation:</strong> <span class="status-badge ${getModerationStatusColor(job.moderationStatus)}">${job.moderationStatus || 'pending'}</span>
            </div>
            <div>
                <strong>Requester:</strong> ${job.requesterName}<br>
                <strong>Email:</strong> ${job.requesterEmail}<br>
                <strong>Provider:</strong> ${job.providerName || 'Not assigned'}<br>
                <strong>Applications:</strong> ${job.applicationsCount || 0}<br>
                <strong>Messages:</strong> ${job.messagesCount || 0}
            </div>
        </div>
        <div style="margin-bottom: 1rem;">
            <strong>Description:</strong><br>
            <p style="background: #f8f9fa; padding: 1rem; border-radius: 5px; margin-top: 0.5rem;">${job.description || 'No description provided'}</p>
        </div>
        ${job.moderationNotes ? `
        <div style="margin-bottom: 1rem;">
            <strong>Moderation Notes:</strong><br>
            <p style="background: #fff3cd; padding: 1rem; border-radius: 5px; margin-top: 0.5rem;">${job.moderationNotes}</p>
        </div>
        ` : ''}
        <div style="margin-bottom: 1rem;">
            <strong>Created:</strong> ${formatDate(job.createdAt)}<br>
            <strong>Updated:</strong> ${formatDate(job.updatedAt)}
        </div>
    `;
    
    console.log('Showing job details modal for job:', job.id);
    modal.style.display = 'block';
    
    // Ensure modal is visible and properly positioned
    setTimeout(() => {
        if (modal.style.display === 'block') {
            console.log('Job details modal is now visible');
        } else {
            console.error('Job details modal failed to display');
        }
    }, 100);
}

// Job Edit Modal Functions
async function editJob(jobId) {
    try {
        console.log('Loading job for edit, ID:', jobId);
        const response = await fetch(`/api/admin/jobs/${jobId}`);
        
        console.log('Edit job response status:', response.status);
        
        if (!response.ok) {
            console.error('Edit job API error:', response.status, response.statusText);
            showNotification(`Failed to load job for editing: ${response.status}`, 'error');
            return;
        }
        
        const data = await response.json();
        console.log('Edit job data:', data);
        
        if (data.job) {
            showEditJobModal(data.job);
        } else {
            showNotification('Job data not found for editing', 'error');
        }
    } catch (error) {
        console.error('Error loading job for edit:', error);
        showNotification('Failed to connect to server', 'error');
    }
}

// Modal close function - ENHANCED FOR ALL CMS ISSUES
function closeModal(modalId) {
    console.log('=== CLOSING MODAL ===');
    console.log('Modal ID to close:', modalId);
    
    if (modalId) {
        // Handle specific modal ID
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'none';
            console.log(`✅ Successfully closed modal: ${modalId}`);
            
            // Clear any pending actions
            if (window.pendingConfirmAction) {
                window.pendingConfirmAction = null;
                console.log('Cleared pending confirm action');
            }
        } else {
            console.error(`❌ Modal not found: ${modalId}`);
            // Fallback: try to close all modals
            closeAllModals();
        }
    } else {
        // Close all modals
        closeAllModals();
    }
}

// Helper function to close all modals
function closeAllModals() {
    console.log('=== CLOSING ALL MODALS ===');
    const modals = document.querySelectorAll('.modal');
    console.log(`Found ${modals.length} modals to close`);
    
    modals.forEach((modal, index) => {
        if (modal.style.display !== 'none') {
            modal.style.display = 'none';
            console.log(`✅ Closed modal ${index + 1}: ${modal.id || 'unnamed'}`);
        }
    });
    
    // Also close any overlay modals
    const overlayModal = document.getElementById('overlayModal');
    if (overlayModal && overlayModal.style.display !== 'none') {
        overlayModal.style.display = 'none';
        console.log('✅ Closed overlay modal');
    }
    
    // Clear any pending actions
    if (window.pendingConfirmAction) {
        window.pendingConfirmAction = null;
        console.log('Cleared pending confirm action');
    }
    
    console.log('✅ All modals closed successfully');
}

// Click outside modal to close
window.onclick = function(event) {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
}

// Missing showConfirmModal function for reopen and other actions
function showConfirmModal(title, message, onConfirm) {
    console.log('=== SHOWING CONFIRM MODAL ===');
    console.log('Title:', title);
    console.log('Message:', message);
    
    const modalContent = `
        <div style="max-width: 450px; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h3 style="margin-bottom: 1rem; color: #333;">${title}</h3>
            <p style="margin-bottom: 1.5rem; color: #666;">${message}</p>
            <div style="text-align: right;">
                <button class="btn btn-secondary" onclick="closeModal()" style="margin-right: 1rem;">Cancel</button>
                <button class="btn btn-primary" onclick="confirmAction()">Confirm</button>
            </div>
        </div>
    `;
    
    // Store the confirm action globally
    window.pendingConfirmAction = onConfirm;
    
    showModal(modalContent);
}

// Confirm action handler
async function confirmAction() {
    console.log('=== CONFIRMING ACTION ===');
    closeModal();
    
    if (window.pendingConfirmAction) {
        try {
            await window.pendingConfirmAction();
        } catch (error) {
            console.error('Error executing confirm action:', error);
            showNotification('Action failed', 'error');
        }
        window.pendingConfirmAction = null;
    }
}

// Generic modal display function
function showModal(content) {
    console.log('=== SHOWING GENERIC MODAL ===');
    
    // Create or get overlay modal
    let overlayModal = document.getElementById('overlayModal');
    if (!overlayModal) {
        overlayModal = document.createElement('div');
        overlayModal.id = 'overlayModal';
        overlayModal.className = 'modal';
        overlayModal.innerHTML = `
            <div class="modal-content" id="overlayModalContent">
                <!-- Content will be populated here -->
            </div>
        `;
        document.body.appendChild(overlayModal);
    }
    
    const contentDiv = document.getElementById('overlayModalContent');
    contentDiv.innerHTML = content;
    
    overlayModal.style.display = 'block';
    console.log('Generic modal displayed');
}

function showEditJobModal(job) {
    const modal = document.getElementById('editJobModal');
    const content = document.getElementById('editJobContent');
    
    if (!modal || !content) {
        console.error('Edit job modal elements not found');
        showNotification('Modal display error', 'error');
        return;
    }
    
    content.innerHTML = `
        <h3 style="margin-bottom: 1rem; color: #333;">Edit Job: ${job.title}</h3>
        <form id="editJobForm">
            <input type="hidden" id="editJobId" value="${job.id}">
            <div style="margin-bottom: 1rem;">
                <label style="display: block; margin-bottom: 0.5rem; font-weight: bold;">Title:</label>
                <input type="text" id="editJobTitle" class="form-control" value="${job.title}" required>
            </div>
            <div style="margin-bottom: 1rem;">
                <label style="display: block; margin-bottom: 0.5rem; font-weight: bold;">Description:</label>
                <textarea id="editJobDescription" class="form-control" rows="4">${job.description || ''}</textarea>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                <div>
                    <label style="display: block; margin-bottom: 0.5rem; font-weight: bold;">Budget:</label>
                    <input type="number" id="editJobBudget" class="form-control" value="${job.budget || ''}" min="0" step="0.01">
                </div>
                <div>
                    <label style="display: block; margin-bottom: 0.5rem; font-weight: bold;">Category:</label>
                    <input type="text" id="editJobCategory" class="form-control" value="${job.category || ''}">
                </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                <div>
                    <label style="display: block; margin-bottom: 0.5rem; font-weight: bold;">Status:</label>
                    <select id="editJobStatus" class="form-control">
                        <option value="open" ${job.status === 'open' ? 'selected' : ''}>Open</option>
                        <option value="in-progress" ${job.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
                        <option value="completed" ${job.status === 'completed' ? 'selected' : ''}>Completed</option>
                        <option value="suspended" ${job.status === 'suspended' ? 'selected' : ''}>Suspended</option>
                        <option value="rejected" ${job.status === 'rejected' ? 'selected' : ''}>Rejected</option>
                    </select>
                </div>
                <div>
                    <label style="display: block; margin-bottom: 0.5rem; font-weight: bold;">Location:</label>
                    <input type="text" id="editJobLocation" class="form-control" value="${job.location || ''}">
                </div>
            </div>
            <div style="margin-bottom: 1rem;">
                <label style="display: block; margin-bottom: 0.5rem; font-weight: bold;">Moderation Notes:</label>
                <textarea id="editJobNotes" class="form-control" rows="2">${job.moderationNotes || ''}</textarea>
            </div>
        </form>
    `;
    
    console.log('Showing edit job modal for job:', job.id);
    modal.style.display = 'block';
    
    // Ensure modal is visible and properly positioned
    setTimeout(() => {
        if (modal.style.display === 'block') {
            console.log('Edit job modal is now visible');
        } else {
            console.error('Edit job modal failed to display');
        }
    }, 100);
}

// Save job edit function
async function saveJobEdit() {
    try {
        const jobId = document.getElementById('editJobId').value;
        const title = document.getElementById('editJobTitle').value;
        const description = document.getElementById('editJobDescription').value;
        const budget = document.getElementById('editJobBudget').value;
        const location = document.getElementById('editJobLocation').value;
        const category = document.getElementById('editJobCategory').value;
        
        console.log('Saving job edit for ID:', jobId);
        
        const response = await fetch(`/api/admin/jobs/${jobId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                title,
                description,
                budget: budget ? parseFloat(budget) : null,
                location,
                category
            })
        });
        
        if (!response.ok) {
            console.error('Save job edit API error:', response.status, response.statusText);
            showNotification(`Failed to save job changes: ${response.status}`, 'error');
            return;
        }
        
        const result = await response.json();
        console.log('Save job edit result:', result);
        
        closeModal('editJobModal');
        showNotification('Job updated successfully', 'success');
        loadJobs(); // Refresh the jobs list
    } catch (error) {
        console.error('Error saving job edit:', error);
        showNotification('Failed to connect to server', 'error');
    }
}



// Job Action Functions
async function approveJob(jobId) {
    showJobActionModal(
        'Approve Job',
        'Are you sure you want to approve this job? It will become visible to providers.',
        'Add approval notes (optional):',
        'Approve',
        async (notes) => {
            await performJobAction(jobId, 'approve', { notes: notes || 'Job approved by admin' });
        }
    );
}

async function rejectJob(jobId) {
    showJobActionModal(
        'Reject Job',
        'Are you sure you want to reject this job? It will be hidden from providers.',
        'Rejection reason (required):',
        'Reject',
        async (reason) => {
            if (reason && reason.trim()) {
                await performJobAction(jobId, 'reject', { reason });
            } else {
                showNotification('Rejection reason is required', 'error');
            }
        },
        true
    );
}

async function suspendJob(jobId) {
    showJobActionModal(
        'Suspend Job',
        'Are you sure you want to suspend this job? It will be temporarily hidden.',
        'Suspension reason (required):',
        'Suspend',
        async (reason) => {
            if (reason && reason.trim()) {
                await performJobAction(jobId, 'suspend', { reason });
            } else {
                showNotification('Suspension reason is required', 'error');
            }
        },
        true
    );
}

async function reopenJob(jobId) {
    showConfirmModal(
        'Reopen Job',
        'Are you sure you want to reopen this job? It will become available again.',
        async () => {
            await performJobAction(jobId, 'reopen');
        }
    );
}

async function deleteJob(jobId) {
    console.log('Delete job called for ID:', jobId);
    
    // Use the existing modal system that works for users
    const modalContent = `
        <div style="max-width: 450px; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h3 style="margin-bottom: 1rem; color: #dc3545;">⚠️ Delete Job</h3>
            <p style="margin-bottom: 1rem; color: #666;"><strong>Warning:</strong> This action cannot be undone!</p>
            <p style="margin-bottom: 1.5rem; color: #666;">Are you sure you want to permanently delete this job? All related data will be removed from the system.</p>
            <div style="text-align: right;">
                <button class="btn btn-secondary" onclick="closeModal()" style="margin-right: 1rem;">Cancel</button>
                <button class="btn btn-danger" onclick="confirmDeleteJob('${jobId}')">Delete Job</button>
            </div>
        </div>
    `;
    showModal(modalContent);
}

async function confirmDeleteJob(jobId) {
    console.log('Confirming delete job for ID:', jobId);
    closeModal();
    await performJobAction(jobId, 'delete');
}

async function performJobAction(jobId, action, data = {}) {
    try {
        console.log(`Performing job action: ${action} for job ID: ${jobId}`, data);
        
        let url, method;
        
        switch(action) {
            case 'approve':
                url = `/api/admin/jobs/${jobId}/approve`;
                method = 'POST';
                break;
            case 'reject':
                url = `/api/admin/jobs/${jobId}/reject`;
                method = 'POST';
                break;
            case 'suspend':
                url = `/api/admin/jobs/${jobId}/suspend`;
                method = 'POST';
                break;
            case 'reopen':
                url = `/api/admin/jobs/${jobId}/reopen`;
                method = 'POST';
                break;
            case 'delete':
                url = `/api/admin/jobs/${jobId}`;
                method = 'DELETE';
                break;
            default:
                throw new Error('Invalid action');
        }
        
        console.log(`Making ${method} request to: ${url}`);
        
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: Object.keys(data).length ? JSON.stringify(data) : undefined
        });
        
        console.log(`Job action response status: ${response.status}`);
        
        if (!response.ok) {
            console.error(`Job action API error: ${response.status} ${response.statusText}`);
            showNotification(`Failed to ${action} job: ${response.status}`, 'error');
            return;
        }
        
        const result = await response.json();
        console.log(`Job action result:`, result);
        
        showNotification(result.message || `Job ${action}ed successfully`, 'success');
        loadJobs(); // Refresh the jobs list
    } catch (error) {
        console.error(`Error ${action}ing job:`, error);
        showNotification('Failed to connect to server', 'error');
    }
}

// Legacy function compatibility
function cancelJob(jobId) {
    deleteJob(jobId);
}

// Continue with existing filterJobs logic
function oldFilterJobs() {
    const statusFilter = document.getElementById('jobStatusFilter').value;
    const filteredJobs = statusFilter ? 
        allJobs.filter(job => job.status === statusFilter) : 
        allJobs;
    displayJobs(filteredJobs);
}

// Duplicate viewJobDetails function removed - using the proper async version above

function cancelJob(jobId) {
    const job = allJobs.find(j => j.id === jobId);
    if (job && confirm(`Are you sure you want to cancel the job "${job.title}"?`)) {
        showNotification(`Job "${job.title}" has been cancelled`, 'info');
        // In real implementation, this would make an API call
    }
}

// Settings functions
function updateSettings(event) {
    event.preventDefault();
    
    const settings = {
        platformFee: document.getElementById('platformFee').value,
        maxJobRadius: document.getElementById('maxJobRadius').value,
        minProviderRating: document.getElementById('minProviderRating').value,
        jobExpiryDays: document.getElementById('jobExpiryDays').value,
        autoApproveProviders: document.getElementById('autoApproveProviders').checked,
        enableNotifications: document.getElementById('enableNotifications').checked,
        enableGeolocation: document.getElementById('enableGeolocation').checked
    };
    
    console.log('Updating settings:', settings);
    showNotification('Settings updated successfully!', 'success');
    
    // In real implementation, this would make an API call to save settings
}

// Utility functions
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    });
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

// Modal functionality
function showModal(content) {
    const modal = document.createElement('div');
    modal.id = 'adminModal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1000;
    `;
    
    modal.innerHTML = content;
    document.body.appendChild(modal);
    
    // Close modal when clicking outside
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });
}

function closeModal() {
    const modal = document.getElementById('adminModal');
    if (modal) {
        modal.remove();
    }
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        window.location.href = '/';
    }
}
