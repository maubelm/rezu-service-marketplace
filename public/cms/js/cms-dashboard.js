// ===== CMS DASHBOARD MODULE =====

class CMSDashboard {
    constructor(core) {
        this.core = core;
        this.charts = {};
        this.refreshInterval = null;
    }

    async loadDashboardData() {
        try {
            // Load all dashboard components
            await Promise.all([
                this.loadStats(),
                this.loadRevenueChart(),
                this.loadRecentActivity(),
                this.loadTopProviders()
            ]);

            this.startAutoRefresh();
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            this.core.showError('Failed to load dashboard data');
        }
    }

    async loadStats() {
        try {
            // Mock data - in production, fetch from API
            const stats = {
                totalUsers: { value: 2847, change: 12.5, trend: 'up' },
                activeProviders: { value: 489, change: 8.2, trend: 'up' },
                jobsThisMonth: { value: 1234, change: 15.7, trend: 'up' },
                revenue: { value: 89247, change: 22.1, trend: 'up' }
            };

            this.updateStatsCards(stats);
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    }

    updateStatsCards(stats) {
        const statCards = document.querySelectorAll('.stat-card');
        
        statCards.forEach((card, index) => {
            const statData = Object.values(stats)[index];
            if (!statData) return;

            const numberElement = card.querySelector('.stat-number');
            const changeElement = card.querySelector('.stat-change');
            
            if (numberElement) {
                if (index === 3) { // Revenue card
                    numberElement.textContent = this.core.formatCurrency(statData.value);
                } else {
                    numberElement.textContent = this.core.formatNumber(statData.value);
                }
            }

            if (changeElement) {
                const icon = changeElement.querySelector('i');
                const span = changeElement.querySelector('span');
                
                changeElement.className = `stat-change ${statData.trend === 'up' ? 'positive' : 'negative'}`;
                icon.className = `fas fa-arrow-${statData.trend === 'up' ? 'up' : 'down'}`;
                span.textContent = `${statData.trend === 'up' ? '+' : '-'}${Math.abs(statData.change)}%`;
            }
        });
    }

    async loadRevenueChart() {
        const ctx = document.getElementById('revenueChart');
        if (!ctx) return;

        // Mock revenue data for the last 30 days
        const labels = [];
        const data = [];
        const today = new Date();

        for (let i = 29; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
            
            // Generate realistic revenue data with some randomness
            const baseRevenue = 2500 + (Math.sin(i / 5) * 500);
            const randomVariation = (Math.random() - 0.5) * 800;
            data.push(Math.max(1000, baseRevenue + randomVariation));
        }

        if (this.charts.revenue) {
            this.charts.revenue.destroy();
        }

        this.charts.revenue = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Daily Revenue',
                    data: data,
                    borderColor: '#4A90E2',
                    backgroundColor: 'rgba(74, 144, 226, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#4A90E2',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: '#4A90E2',
                        borderWidth: 1,
                        callbacks: {
                            label: (context) => {
                                return `Revenue: ${this.core.formatCurrency(context.parsed.y)}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: '#6c757d',
                            maxTicksLimit: 7
                        }
                    },
                    y: {
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            color: '#6c757d',
                            callback: (value) => {
                                return this.core.formatCurrency(value);
                            }
                        }
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'index'
                }
            }
        });
    }

    async loadRecentActivity() {
        const activityList = document.getElementById('recentActivity');
        if (!activityList) return;

        // Mock recent activity data
        const activities = [
            {
                type: 'user_registered',
                icon: 'fas fa-user-plus',
                iconColor: '#50C878',
                title: 'New user registered',
                description: 'Sarah Johnson joined as a customer',
                time: '2 minutes ago'
            },
            {
                type: 'job_completed',
                icon: 'fas fa-check-circle',
                iconColor: '#4A90E2',
                title: 'Job completed',
                description: 'Kitchen repair by Mike Johnson',
                time: '15 minutes ago'
            },
            {
                type: 'payment_received',
                icon: 'fas fa-dollar-sign',
                iconColor: '#F39C12',
                title: 'Payment received',
                description: '$125.50 from plumbing service',
                time: '32 minutes ago'
            },
            {
                type: 'provider_verified',
                icon: 'fas fa-shield-check',
                iconColor: '#50C878',
                title: 'Provider verified',
                description: 'David Chen completed verification',
                time: '1 hour ago'
            },
            {
                type: 'dispute_resolved',
                icon: 'fas fa-handshake',
                iconColor: '#3498DB',
                title: 'Dispute resolved',
                description: 'Job #1234 dispute closed',
                time: '2 hours ago'
            },
            {
                type: 'system_update',
                icon: 'fas fa-cog',
                iconColor: '#6c757d',
                title: 'System maintenance',
                description: 'Database optimization completed',
                time: '3 hours ago'
            }
        ];

        activityList.innerHTML = activities.map(activity => `
            <div class="activity-item">
                <div class="activity-icon" style="background-color: ${activity.iconColor}">
                    <i class="${activity.icon}"></i>
                </div>
                <div class="activity-content">
                    <div class="activity-title">${activity.title}</div>
                    <div class="activity-description">${activity.description}</div>
                    <div class="activity-time">${activity.time}</div>
                </div>
            </div>
        `).join('');
    }

    async loadTopProviders() {
        const providerList = document.getElementById('topProviders');
        if (!providerList) return;

        // Mock top providers data
        const providers = [
            {
                id: 'prov_1',
                name: 'Mike Johnson',
                avatar: 'MJ',
                profession: 'Plumber',
                rating: 4.9,
                reviewCount: 127,
                jobsCompleted: 89,
                earnings: 12450
            },
            {
                id: 'prov_2',
                name: 'Sarah Wilson',
                avatar: 'SW',
                profession: 'Electrician',
                rating: 4.8,
                reviewCount: 203,
                jobsCompleted: 156,
                earnings: 18750
            },
            {
                id: 'prov_3',
                name: 'David Chen',
                avatar: 'DC',
                profession: 'Painter',
                rating: 4.7,
                reviewCount: 145,
                jobsCompleted: 112,
                earnings: 9850
            },
            {
                id: 'prov_4',
                name: 'Emma Davis',
                avatar: 'ED',
                profession: 'Gardener',
                rating: 4.6,
                reviewCount: 67,
                jobsCompleted: 45,
                earnings: 5670
            },
            {
                id: 'prov_5',
                name: 'Carlos Rodriguez',
                avatar: 'CR',
                profession: 'Cleaner',
                rating: 4.5,
                reviewCount: 94,
                jobsCompleted: 78,
                earnings: 7890
            }
        ];

        providerList.innerHTML = providers.map(provider => `
            <div class="provider-item" onclick="cms.viewProviderDetails('${provider.id}')">
                <div class="provider-avatar">${provider.avatar}</div>
                <div class="provider-info">
                    <div class="provider-name">${provider.name}</div>
                    <div class="provider-profession">${provider.profession}</div>
                    <div class="provider-rating">
                        <i class="fas fa-star"></i>
                        ${provider.rating} (${provider.reviewCount} reviews)
                    </div>
                </div>
                <div class="provider-stats">
                    <div class="provider-jobs">${provider.jobsCompleted} jobs</div>
                    <div class="provider-earnings">${this.core.formatCurrency(provider.earnings)}</div>
                </div>
            </div>
        `).join('');
    }

    startAutoRefresh() {
        // Refresh dashboard data every 5 minutes
        this.refreshInterval = setInterval(() => {
            this.refreshDashboardData();
        }, 5 * 60 * 1000);
    }

    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }

    async refreshDashboardData() {
        try {
            await this.loadStats();
            await this.loadRecentActivity();
        } catch (error) {
            console.error('Error refreshing dashboard:', error);
        }
    }

    // Handle time filter change for revenue chart
    async updateRevenueChart(timeframe) {
        // This would fetch different data based on timeframe
        console.log('Updating revenue chart for timeframe:', timeframe);
        // For now, just reload the chart
        await this.loadRevenueChart();
    }

    // Export dashboard data
    exportDashboardData() {
        const data = {
            stats: this.getCurrentStats(),
            exportDate: new Date().toISOString(),
            timeframe: 'last_30_days'
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dashboard-export-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.core.showSuccess('Dashboard data exported successfully');
    }

    getCurrentStats() {
        const stats = {};
        document.querySelectorAll('.stat-card').forEach((card, index) => {
            const title = card.querySelector('h3').textContent;
            const number = card.querySelector('.stat-number').textContent;
            const change = card.querySelector('.stat-change span').textContent;
            
            stats[title.toLowerCase().replace(/\s+/g, '_')] = {
                value: number,
                change: change
            };
        });
        return stats;
    }

    // Cleanup method
    destroy() {
        this.stopAutoRefresh();
        
        // Destroy all charts
        Object.values(this.charts).forEach(chart => {
            if (chart && typeof chart.destroy === 'function') {
                chart.destroy();
            }
        });
        
        this.charts = {};
    }
}

// ===== DASHBOARD EVENT HANDLERS =====
function viewProviderDetails(providerId) {
    cms.showModal('Provider Details', `
        <div class="provider-details-modal">
            <p>Loading provider details for ID: ${providerId}</p>
            <p>This would show comprehensive provider information, statistics, recent jobs, reviews, etc.</p>
        </div>
    `, [
        { text: 'View Full Profile', onclick: `cms.navigateToSection('providers'); cms.closeModal('${event.target.closest('.modal-overlay').id}')` },
        { text: 'Close', onclick: `cms.closeModal('${event.target.closest('.modal-overlay').id}')`, class: 'btn-outline' }
    ]);
}

// ===== EXTEND CMS CORE WITH DASHBOARD FUNCTIONALITY =====
if (typeof cms !== 'undefined') {
    // Add dashboard methods to CMS core
    cms.dashboard = null;
    
    // Override dashboard loading method
    cms.loadDashboardData = async function() {
        if (!this.dashboard) {
            this.dashboard = new CMSDashboard(this);
        }
        await this.dashboard.loadDashboardData();
    };

    cms.refreshDashboardStats = async function() {
        if (this.dashboard) {
            await this.dashboard.refreshDashboardData();
        }
    };

    cms.viewProviderDetails = viewProviderDetails;

    cms.exportDashboard = function() {
        if (this.dashboard) {
            this.dashboard.exportDashboardData();
        }
    };
}

// ===== TIME FILTER HANDLER =====
document.addEventListener('DOMContentLoaded', () => {
    const timeFilter = document.querySelector('.time-filter');
    if (timeFilter) {
        timeFilter.addEventListener('change', (e) => {
            if (cms && cms.dashboard) {
                cms.dashboard.updateRevenueChart(e.target.value);
            }
        });
    }
});
