// ===== CMS CORE FUNCTIONALITY =====

class CMSCore {
    constructor() {
        this.currentSection = 'dashboard';
        this.sidebarCollapsed = false;
        this.apiBaseUrl = '/api';
        this.socket = null;
        this.notifications = [];
        this.init();
    }

    init() {
        this.initEventListeners();
        this.initWebSocket();
        this.loadInitialData();
        this.startPeriodicUpdates();
    }

    initEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const section = item.dataset.section;
                this.navigateToSection(section);
            });
        });

        // Global search
        const globalSearch = document.getElementById('globalSearch');
        if (globalSearch) {
            globalSearch.addEventListener('input', this.debounce((e) => {
                this.performGlobalSearch(e.target.value);
            }, 300));
        }

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            this.handleKeyboardShortcuts(e);
        });

        // Window resize
        window.addEventListener('resize', () => {
            this.handleResize();
        });

        // Click outside to close dropdowns
        document.addEventListener('click', (e) => {
            this.closeDropdowns(e);
        });
    }

    initWebSocket() {
        try {
            this.socket = io();
            
            this.socket.on('connect', () => {
                console.log('Connected to server');
                this.showToast('Connected to server', 'success');
            });

            this.socket.on('disconnect', () => {
                console.log('Disconnected from server');
                this.showToast('Connection lost. Attempting to reconnect...', 'warning');
            });

            this.socket.on('admin_notification', (data) => {
                this.handleRealtimeNotification(data);
            });

            this.socket.on('user_activity', (data) => {
                this.updateUserActivity(data);
            });

            this.socket.on('system_stats', (data) => {
                this.updateSystemStats(data);
            });

        } catch (error) {
            console.warn('WebSocket connection failed:', error);
        }
    }

    // ===== NAVIGATION =====
    navigateToSection(section) {
        // Update active nav item
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-section="${section}"]`).classList.add('active');

        // Update page title
        const pageTitle = document.querySelector('.page-title');
        pageTitle.textContent = this.getSectionTitle(section);

        // Hide all sections
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });

        // Show target section
        const targetSection = document.getElementById(`${section}-section`);
        if (targetSection) {
            targetSection.classList.add('active');
            this.currentSection = section;
            
            // Load section data if needed
            this.loadSectionData(section);
        }

        // Update URL without page reload
        history.pushState({ section }, '', `#${section}`);
    }

    getSectionTitle(section) {
        const titles = {
            dashboard: 'Dashboard',
            users: 'User Management',
            providers: 'Provider Management',
            jobs: 'Job Management',
            payments: 'Payment Management',
            disputes: 'Disputes & Reports',
            analytics: 'Analytics & Reports',
            settings: 'System Settings',
            notifications: 'Notification Center'
        };
        return titles[section] || 'Dashboard';
    }

    loadSectionData(section) {
        const sectionElement = document.getElementById(`${section}-section`);
        const placeholder = sectionElement.querySelector('.content-placeholder');
        
        if (placeholder) {
            // Show loading state
            placeholder.innerHTML = `
                <div class="loading-spinner">
                    <i class="fas fa-spinner fa-spin"></i>
                    <p>Loading ${this.getSectionTitle(section).toLowerCase()}...</p>
                </div>
            `;

            // Load section-specific content
            setTimeout(() => {
                this.loadSectionContent(section);
            }, 500); // Simulate loading delay
        }
    }

    async loadSectionContent(section) {
        try {
            switch (section) {
                case 'users':
                    await this.loadUserManagement();
                    break;
                case 'providers':
                    await this.loadProviderManagement();
                    break;
                case 'jobs':
                    await this.loadJobManagement();
                    break;
                case 'payments':
                    await this.loadPaymentManagement();
                    break;
                case 'disputes':
                    await this.loadDisputeManagement();
                    break;
                case 'analytics':
                    await this.loadAnalytics();
                    break;
                case 'settings':
                    await this.loadSettings();
                    break;
                case 'notifications':
                    await this.loadNotifications();
                    break;
            }
        } catch (error) {
            console.error(`Error loading ${section}:`, error);
            this.showError(`Failed to load ${section} data`);
        }
    }

    // ===== API METHODS =====
    async apiRequest(endpoint, options = {}) {
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.getAuthToken()}`
            }
        };

        const config = { ...defaultOptions, ...options };
        
        try {
            const response = await fetch(`${this.apiBaseUrl}${endpoint}`, config);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('API request failed:', error);
            throw error;
        }
    }

    getAuthToken() {
        return localStorage.getItem('admin_token') || '';
    }

    // ===== UTILITY METHODS =====
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    }

    formatDate(dateString) {
        return new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }).format(new Date(dateString));
    }

    formatNumber(number) {
        return new Intl.NumberFormat('en-US').format(number);
    }

    // ===== TOAST NOTIFICATIONS =====
    showToast(message, type = 'info', duration = 5000) {
        const toastContainer = document.getElementById('toastContainer');
        const toastId = 'toast-' + Date.now();
        
        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.id = toastId;
        toast.innerHTML = `
            <i class="toast-icon ${icons[type]}"></i>
            <div class="toast-content">
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close" onclick="cms.closeToast('${toastId}')">
                <i class="fas fa-times"></i>
            </button>
        `;

        toastContainer.appendChild(toast);

        // Auto remove after duration
        setTimeout(() => {
            this.closeToast(toastId);
        }, duration);
    }

    closeToast(toastId) {
        const toast = document.getElementById(toastId);
        if (toast) {
            toast.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }
    }

    showError(message) {
        this.showToast(message, 'error');
    }

    showSuccess(message) {
        this.showToast(message, 'success');
    }

    // ===== MODAL MANAGEMENT =====
    showModal(title, content, actions = []) {
        const modalContainer = document.getElementById('modalContainer');
        const modalId = 'modal-' + Date.now();

        const actionsHtml = actions.map(action => 
            `<button class="btn ${action.class || 'btn-primary'}" onclick="${action.onclick}">${action.text}</button>`
        ).join('');

        modalContainer.innerHTML = `
            <div class="modal-overlay" id="${modalId}" onclick="cms.closeModal('${modalId}')">
                <div class="modal-content" onclick="event.stopPropagation()">
                    <div class="modal-header">
                        <h3>${title}</h3>
                        <button class="modal-close" onclick="cms.closeModal('${modalId}')">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div class="modal-body">
                        ${content}
                    </div>
                    <div class="modal-footer">
                        ${actionsHtml}
                    </div>
                </div>
            </div>
        `;

        // Add modal styles if not already present
        if (!document.querySelector('#modal-styles')) {
            const styles = document.createElement('style');
            styles.id = 'modal-styles';
            styles.textContent = `
                .modal-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.5);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 10000;
                }
                .modal-content {
                    background: white;
                    border-radius: 12px;
                    max-width: 600px;
                    width: 90%;
                    max-height: 80vh;
                    overflow-y: auto;
                    box-shadow: 0 20px 25px rgba(0, 0, 0, 0.15);
                }
                .modal-header {
                    padding: 1.5rem;
                    border-bottom: 1px solid #e9ecef;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                }
                .modal-header h3 {
                    margin: 0;
                    font-size: 1.25rem;
                    font-weight: 600;
                }
                .modal-close {
                    background: none;
                    border: none;
                    font-size: 1.25rem;
                    cursor: pointer;
                    color: #6c757d;
                }
                .modal-body {
                    padding: 1.5rem;
                }
                .modal-footer {
                    padding: 1.5rem;
                    border-top: 1px solid #e9ecef;
                    display: flex;
                    gap: 0.5rem;
                    justify-content: flex-end;
                }
            `;
            document.head.appendChild(styles);
        }

        return modalId;
    }

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.remove();
        }
    }

    // ===== SEARCH FUNCTIONALITY =====
    async performGlobalSearch(query) {
        if (!query.trim()) return;

        try {
            const results = await this.apiRequest(`/search?q=${encodeURIComponent(query)}`);
            this.displaySearchResults(results);
        } catch (error) {
            console.error('Search failed:', error);
        }
    }

    displaySearchResults(results) {
        // Implementation for search results display
        console.log('Search results:', results);
    }

    // ===== KEYBOARD SHORTCUTS =====
    handleKeyboardShortcuts(e) {
        // Ctrl/Cmd + K for search
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            document.getElementById('globalSearch').focus();
        }

        // Escape to close modals/dropdowns
        if (e.key === 'Escape') {
            this.closeAllModals();
            this.closeDropdowns();
        }
    }

    // ===== RESPONSIVE HANDLING =====
    handleResize() {
        if (window.innerWidth <= 768) {
            this.sidebarCollapsed = true;
            document.querySelector('.sidebar').classList.add('collapsed');
        }
    }

    closeDropdowns(e) {
        if (!e || !e.target.closest('.admin-menu')) {
            document.querySelectorAll('.admin-dropdown').forEach(dropdown => {
                dropdown.classList.remove('show');
            });
        }
    }

    closeAllModals() {
        document.querySelectorAll('.modal-overlay').forEach(modal => {
            modal.remove();
        });
    }

    // ===== REALTIME UPDATES =====
    handleRealtimeNotification(data) {
        this.notifications.unshift(data);
        this.updateNotificationCount();
        
        if (data.priority === 'high') {
            this.showToast(data.message, 'warning');
        }
    }

    updateUserActivity(data) {
        // Update recent activity in dashboard
        const activityList = document.getElementById('recentActivity');
        if (activityList && this.currentSection === 'dashboard') {
            this.refreshRecentActivity();
        }
    }

    updateSystemStats(data) {
        // Update dashboard stats
        if (this.currentSection === 'dashboard') {
            this.updateDashboardStats(data);
        }
    }

    updateNotificationCount() {
        const unreadCount = this.notifications.filter(n => !n.read).length;
        const notificationBadge = document.querySelector('.notification-count');
        if (notificationBadge) {
            notificationBadge.textContent = unreadCount;
            notificationBadge.style.display = unreadCount > 0 ? 'block' : 'none';
        }
    }

    // ===== INITIALIZATION DATA =====
    async loadInitialData() {
        try {
            // Load dashboard data by default
            await this.loadDashboardData();
        } catch (error) {
            console.error('Failed to load initial data:', error);
            this.showError('Failed to load dashboard data');
        }
    }

    startPeriodicUpdates() {
        // Update stats every 30 seconds
        setInterval(() => {
            if (this.currentSection === 'dashboard') {
                this.refreshDashboardStats();
            }
        }, 30000);

        // Update notifications every minute
        setInterval(() => {
            this.refreshNotifications();
        }, 60000);
    }

    // ===== PLACEHOLDER METHODS (to be implemented by specific modules) =====
    async loadUserManagement() { console.log('Loading user management...'); }
    async loadProviderManagement() { console.log('Loading provider management...'); }
    async loadJobManagement() { console.log('Loading job management...'); }
    async loadPaymentManagement() { console.log('Loading payment management...'); }
    async loadDisputeManagement() { console.log('Loading dispute management...'); }
    async loadAnalytics() { console.log('Loading analytics...'); }
    async loadSettings() { console.log('Loading settings...'); }
    async loadNotifications() { console.log('Loading notifications...'); }
    async loadDashboardData() { console.log('Loading dashboard data...'); }
    async refreshDashboardStats() { console.log('Refreshing dashboard stats...'); }
    async refreshNotifications() { console.log('Refreshing notifications...'); }
    async refreshRecentActivity() { console.log('Refreshing recent activity...'); }
    updateDashboardStats(data) { console.log('Updating dashboard stats:', data); }
}

// ===== GLOBAL FUNCTIONS =====
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    sidebar.classList.toggle('collapsed');
    cms.sidebarCollapsed = !cms.sidebarCollapsed;
}

function toggleAdminMenu() {
    const dropdown = document.querySelector('.admin-dropdown');
    dropdown.classList.toggle('show');
}

function showNotifications() {
    cms.navigateToSection('notifications');
}

function showQuickActions() {
    const actions = [
        { text: 'Add User', onclick: 'showAddUserModal()' },
        { text: 'Add Provider', onclick: 'showAddProviderModal()' },
        { text: 'Generate Report', onclick: 'generateReport()' },
        { text: 'System Settings', onclick: 'cms.navigateToSection("settings")' }
    ];

    const content = `
        <div class="quick-actions">
            ${actions.map(action => 
                `<button class="btn btn-outline" onclick="${action.onclick}">${action.text}</button>`
            ).join('')}
        </div>
    `;

    cms.showModal('Quick Actions', content);
}

function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('admin_token');
        window.location.href = '/admin/login';
    }
}

// Placeholder functions for buttons
function showAddUserModal() { cms.showToast('Add User modal would open here', 'info'); }
function showAddProviderModal() { cms.showToast('Add Provider modal would open here', 'info'); }
function exportJobs() { cms.showToast('Job export would start here', 'info'); }
function exportPayments() { cms.showToast('Payment export would start here', 'info'); }
function showDisputeFilters() { cms.showToast('Dispute filters would open here', 'info'); }
function generateReport() { cms.showToast('Report generation would start here', 'info'); }
function markAllRead() { cms.showToast('All notifications marked as read', 'success'); }

// ===== INITIALIZE CMS =====
let cms;
document.addEventListener('DOMContentLoaded', () => {
    cms = new CMSCore();
    
    // Handle browser back/forward
    window.addEventListener('popstate', (e) => {
        const section = e.state?.section || 'dashboard';
        cms.navigateToSection(section);
    });
    
    // Handle initial hash
    const hash = window.location.hash.substring(1);
    if (hash) {
        cms.navigateToSection(hash);
    }
});
