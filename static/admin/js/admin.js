// API Configuration
const API_BASE_URL = 'http://127.0.0.1:5001/api';
let authToken = localStorage.getItem('authToken');
let currentUser = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    if (authToken) {
        verifyToken();
    } else {
        showLoginModal();
    }

    initEventListeners();
});

// Event Listeners
function initEventListeners() {
    // Toggle Sidebar
    document.getElementById('toggleSidebar').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('collapsed');
    });

    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            // Allow CMS links to navigate normally
            if (item.classList.contains('cms-link')) {
                return; // Don't prevent default, let the link work normally
            }

            if (!item.id || item.id !== 'logoutBtn') {
                e.preventDefault();
                const page = item.dataset.page;
                if (page) {
                    navigateTo(page);

                    // Update active state
                    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
                    item.classList.add('active');
                }
            }
        });
    });

    // Login Form
    document.getElementById('loginForm').addEventListener('submit', handleLogin);

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);

    // Notifications
    document.getElementById('notificationsBtn').addEventListener('click', toggleNotifications);

    // Close notifications when clicking outside
    document.addEventListener('click', (e) => {
        const panel = document.getElementById('notificationsPanel');
        const btn = document.getElementById('notificationsBtn');
        if (panel.classList.contains('active') && !panel.contains(e.target) && !btn.contains(e.target)) {
            panel.classList.remove('active');
        }
    });
}

// Authentication
async function handleLogin(e) {
    e.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const alert = document.getElementById('loginAlert');

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (data.success) {
            authToken = data.data.access_token;
            localStorage.setItem('authToken', authToken);
            currentUser = data.data.user;

            console.log('✅ Login successful! Token saved:', authToken ? 'Yes' : 'No');
            console.log('Token length:', authToken ? authToken.length : 0);

            hideLoginModal();
            loadDashboard();
        } else {
            showAlert(alert, data.message, 'error');
        }
    } catch (error) {
        showAlert(alert, 'حدث خطأ في الاتصال', 'error');
    }
}

async function verifyToken() {
    try {
        const response = await apiRequest('/auth/me');

        if (response.success) {
            currentUser = response.data;
            document.getElementById('userName').textContent = currentUser.full_name || currentUser.username;
            loadDashboard();
        } else {
            localStorage.removeItem('authToken');
            authToken = null;
            showLoginModal();
        }
    } catch (error) {
        localStorage.removeItem('authToken');
        authToken = null;
        showLoginModal();
    }
}

function handleLogout() {
    localStorage.removeItem('authToken');
    authToken = null;
    currentUser = null;
    showLoginModal();
}

// API Request Helper
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const currentToken = authToken || localStorage.getItem('authToken');

    console.log('🔑 API Request:', endpoint, 'Token:', currentToken ? 'Present' : 'Missing');

    const headers = {
        'Content-Type': 'application/json',
        ...(currentToken && { 'Authorization': `Bearer ${currentToken}` })
    };

    const response = await fetch(url, {
        ...options,
        headers: { ...headers, ...options.headers }
    });

    return await response.json();
}

// Navigation
function navigateTo(page) {
    const contentArea = document.getElementById('contentArea');

    switch (page) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'articles':
            loadArticles();
            break;
        case 'products':
            loadProducts();
            break;
        case 'orders':
            loadOrders();
            break;
        case 'users':
            loadUsers();
            break;
        case 'facilities':
            loadFacilities();
            break;
        case 'suppliers':
            loadSuppliers();
            break;
        case 'categories':
            loadCategories();
            break;
        case 'reports':
            loadReports();
            break;
        case 'settings':
            loadSettings();
            break;
        case 'pricing':
            loadPricingPlans();
            break;
        default:
            contentArea.innerHTML = '<div class="loading">قريباً...</div>';
    }
}

// Dashboard
async function loadDashboard() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = '<div class="loading"><div class="spinner"></div>جاري التحميل...</div>';

    try {
        // Fetch analytics data
        const response = await apiRequest('/analytics/overview');

        if (response.success) {
            renderAdvancedDashboard(response.data);
        } else {
            contentArea.innerHTML = `
                <div class="page-header">
                    <h1>مرحباً ${currentUser.full_name || currentUser.username}</h1>
                    <p>مرحباً بك في لوحة التحكم</p>
                </div>
                <div class="alert alert-error">${response.message || 'تحتاج صلاحيات مدير للوصول للإحصائيات'}</div>
            `;
        }
    } catch (error) {
        console.error('Dashboard error:', error);
        contentArea.innerHTML = '<div class="alert alert-error">حدث خطأ في تحميل البيانات</div>';
    }
}

function renderAdvancedDashboard(data) {
    const contentArea = document.getElementById('contentArea');

    contentArea.innerHTML = `
        <div class="page-header">
            <div>
                <h1>📊 لوحة المعلومات</h1>
                <p>نظرة شاملة على أداء النظام</p>
            </div>
            <div class="header-actions">
                <button class="btn btn-secondary" onclick="refreshDashboard()">
                    <i class="fas fa-sync-alt"></i> تحديث
                </button>
            </div>
        </div>
        
        <!-- KPI Cards -->
        <div class="kpi-grid">
            <!-- المنشآت -->
            <div class="kpi-card">
                <div class="kpi-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
                    <i class="fas fa-building"></i>
                </div>
                <div class="kpi-content">
                    <div class="kpi-value">${data.facilities.total}</div>
                    <div class="kpi-label">إجمالي المنشآت</div>
                    <div class="kpi-meta">
                        <span class="kpi-badge success">${data.facilities.active} نشط</span>
                        <span class="kpi-badge">${data.facilities.branches} فرع</span>
                    </div>
                </div>
            </div>
            
            <!-- الموردين -->
            <div class="kpi-card">
                <div class="kpi-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%)">
                    <i class="fas fa-truck"></i>
                </div>
                <div class="kpi-content">
                    <div class="kpi-value">${data.suppliers.total}</div>
                    <div class="kpi-label">إجمالي الموردين</div>
                    <div class="kpi-meta">
                        <span class="kpi-badge success">${data.suppliers.verified} موثق</span>
                        <span class="kpi-badge warning">${data.suppliers.pending} قيد المراجعة</span>
                    </div>
                </div>
            </div>
            
            <!-- الطلبات -->
            <div class="kpi-card">
                <div class="kpi-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)">
                    <i class="fas fa-shopping-cart"></i>
                </div>
                <div class="kpi-content">
                    <div class="kpi-value">${data.orders.total}</div>
                    <div class="kpi-label">إجمالي الطلبات</div>
                    <div class="kpi-meta">
                        <span class="kpi-badge">${data.orders.pending} قيد المعالجة</span>
                        <span class="kpi-badge success">${data.orders.completion_rate}% مكتمل</span>
                    </div>
                </div>
            </div>
            
            <!-- الإيرادات -->
            <div class="kpi-card">
                <div class="kpi-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)">
                    <i class="fas fa-dollar-sign"></i>
                </div>
                <div class="kpi-content">
                    <div class="kpi-value">${formatMoney(data.revenue.total)}</div>
                    <div class="kpi-label">إجمالي المبيعات</div>
                    <div class="kpi-meta">
                        <span class="kpi-badge success"><i class="fas fa-arrow-up"></i> مبيعات نشطة</span>
                    </div>
                </div>
            </div>
            
            <!-- التقييمات -->
            <div class="kpi-card">
                <div class="kpi-icon" style="background: linear-gradient(135deg, #fa709a 0%, #fee140 100%)">
                    <i class="fas fa-star"></i>
                </div>
                <div class="kpi-content">
                    <div class="kpi-value">${data.reviews.average} <small style="font-size: 0.6em">⭐</small></div>
                    <div class="kpi-label">متوسط التقييم</div>
                    <div class="kpi-meta">
                        <span class="kpi-badge">${data.reviews.total} تقييم</span>
                    </div>
                </div>
            </div>
            
            <!-- المنتجات -->
            <div class="kpi-card">
                <div class="kpi-icon" style="background: linear-gradient(135deg, #30cfd0 0%, #330867 100%)">
                    <i class="fas fa-box"></i>
                </div>
                <div class="kpi-content">
                    <div class="kpi-value">${data.products.total}</div>
                    <div class="kpi-label">إجمالي المنتجات</div>
                    <div class="kpi-meta">
                        <span class="kpi-badge success">${data.products.active} نشط</span>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Charts Row -->
        <div class="charts-row">
            <!-- المنشآت حسب النوع -->
            <div class="chart-card">
                <div class="chart-header">
                    <h3>توزيع المنشآت حسب النوع</h3>
                </div>
                <canvas id="facilitiesTypeChart"></canvas>
            </div>
            
            <!-- الموردين حسب الفئة -->
            <div class="chart-card">
                <div class="chart-header">
                    <h3>توزيع الموردين حسب الفئة</h3>
                </div>
                <canvas id="suppliersCategoryChart"></canvas>
            </div>
            
            <!-- المنشآت حسب الباقة -->
            <div class="chart-card">
                <div class="chart-header">
                    <h3>المنشآت حسب نوع الباقة</h3>
                </div>
                <canvas id="facilitiesPlanChart"></canvas>
            </div>
        </div>
        
        <!-- Top Suppliers -->
        <div class="dashboard-section">
            <div class="section-header">
                <h3><i class="fas fa-trophy"></i> أفضل الموردين</h3>
                <a href="#" onclick="navigateTo('suppliers'); return false;" class="btn btn-sm btn-secondary">عرض الكل</a>
            </div>
            <div class="top-suppliers-grid">
                ${data.suppliers.top_suppliers.map((s, index) => `
                    <div class="supplier-rank-card">
                        <div class="rank-badge rank-${index + 1}">#${index + 1}</div>
                        <div class="supplier-info">
                            <h4>${s.name}</h4>
                            <p><span class="badge badge-info">${getSupplierCategoryLabel(s.category)}</span></p>
                        </div>
                        <div class="supplier-rating">
                            <div class="rating-value">${s.rating.toFixed(1)} ⭐</div>
                            <div class="rating-count">${s.reviews} تقييم</div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;

    // Render charts after DOM is ready
    setTimeout(() => {
        renderFacilitiesTypeChart(data.facilities.by_type);
        renderSuppliersCategoryChart(data.suppliers.by_category);
        renderFacilitiesPlanChart(data.facilities.by_plan);
    }, 100);
}

function renderFacilitiesTypeChart(data) {
    const ctx = document.getElementById('facilitiesTypeChart');
    if (!ctx) return;

    const typeLabels = {
        'hotel': 'فنادق',
        'hospital': 'مستشفيات',
        'mall': 'مراكز تجارية',
        'resort': 'منتجعات',
        'university': 'جامعات',
        'airport': 'مطارات'
    };

    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: data.map(d => typeLabels[d.type] || d.type),
            datasets: [{
                data: data.map(d => d.count),
                backgroundColor: [
                    '#667eea',
                    '#f093fb',
                    '#4facfe',
                    '#43e97b',
                    '#fa709a',
                    '#30cfd0'
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

function renderSuppliersCategoryChart(data) {
    const ctx = document.getElementById('suppliersCategoryChart');
    if (!ctx) return;

    const categoryLabels = {
        'cleaning_supplies': 'مستلزمات نظافة',
        'personal_care': 'عناية شخصية',
        'paper_products': 'ورقيات',
        'disinfectants': 'معقمات'
    };

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: data.map(d => categoryLabels[d.category] || d.category),
            datasets: [{
                label: 'عدد الموردين',
                data: data.map(d => d.count),
                backgroundColor: 'rgba(102, 126, 234, 0.8)',
                borderColor: 'rgba(102, 126, 234, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
}

function renderFacilitiesPlanChart(data) {
    const ctx = document.getElementById('facilitiesPlanChart');
    if (!ctx) return;

    const planLabels = {
        'basic': 'الأساسية',
        'professional': 'الاحترافية',
        'enterprise': 'المؤسسات'
    };

    new Chart(ctx, {
        type: 'pie',
        data: {
            labels: data.map(d => planLabels[d.plan] || d.plan),
            datasets: [{
                data: data.map(d => d.count),
                backgroundColor: [
                    '#4facfe',
                    '#f093fb',
                    '#43e97b'
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

function formatMoney(amount) {
    return new Intl.NumberFormat('ar-SA', {
        style: 'currency',
        currency: 'SAR',
        minimumFractionDigits: 0
    }).format(amount);
}

function refreshDashboard() {
    loadDashboard();
}

function renderDashboard(data, activity) {
    const content = `
        <div class="page-header">
            <h1>لوحة التحكم</h1>
            <p>مرحباً ${currentUser.full_name || currentUser.username}</p>
        </div>
        
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-header">
                    <div>
                        <div class="stat-value">${data.overview.total_users}</div>
                        <div class="stat-label">المستخدمين</div>
                    </div>
                    <div class="stat-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
                        <i class="fas fa-users"></i>
                    </div>
                </div>
            </div>
            
            <div class="stat-card">
                <div class="stat-header">
                    <div>
                        <div class="stat-value">${data.overview.total_articles}</div>
                        <div class="stat-label">المقالات</div>
                    </div>
                    <div class="stat-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%)">
                        <i class="fas fa-newspaper"></i>
                    </div>
                </div>
            </div>
            
            <div class="stat-card">
                <div class="stat-header">
                    <div>
                        <div class="stat-value">${data.overview.total_products}</div>
                        <div class="stat-label">المنتجات</div>
                    </div>
                    <div class="stat-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)">
                        <i class="fas fa-box"></i>
                    </div>
                </div>
            </div>
            
            <div class="stat-card">
                <div class="stat-header">
                    <div>
                        <div class="stat-value">${data.overview.total_orders}</div>
                        <div class="stat-label">الطلبات</div>
                    </div>
                    <div class="stat-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)">
                        <i class="fas fa-shopping-cart"></i>
                    </div>
                </div>
                <div class="stat-change up">
                    <i class="fas fa-arrow-up"></i> ${data.weekly.orders} طلب هذا الأسبوع
                </div>
            </div>
        </div>
        
        <div class="stats-grid" style="grid-template-columns: 1fr 1fr;">
            <div class="chart-container">
                <div class="chart-header">
                    <h3>إحصائيات المبيعات الشهرية</h3>
                </div>
                <canvas id="salesChart"></canvas>
            </div>
            
            <div class="chart-container">
                <div class="chart-header">
                    <h3>نمو المستخدمين</h3>
                </div>
                <canvas id="usersChart"></canvas>
            </div>
        </div>
        
        ${activity ? `
        <div class="stats-grid" style="grid-template-columns: 1fr 1fr;">
            <div class="table-container">
                <div class="table-header">
                    <h3>آخر الطلبات</h3>
                    <button class="btn btn-sm btn-primary" onclick="navigateTo('orders')">عرض الكل</button>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>رقم الطلب</th>
                            <th>العميل</th>
                            <th>المبلغ</th>
                            <th>الحالة</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${activity.recent_orders.slice(0, 5).map(o => `
                            <tr>
                                <td>#${o.id}</td>
                                <td>${o.customer_name || 'عميل'}</td>
                                <td>${o.total ? o.total.toFixed(2) : '0.00'} ر.س</td>
                                <td><span class="badge-status badge-${o.status === 'completed' ? 'success' : o.status === 'pending' ? 'warning' : 'error'}">${o.status}</span></td>
                            </tr>
                        `).join('')}
                        ${activity.recent_orders.length === 0 ? '<tr><td colspan="4" style="text-align: center;">لا توجد طلبات</td></tr>' : ''}
                    </tbody>
                </table>
            </div>
            
            <div class="table-container">
                <div class="table-header">
                    <h3>آخر المقالات</h3>
                    <button class="btn btn-sm btn-primary" onclick="navigateTo('articles')">عرض الكل</button>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>العنوان</th>
                            <th>الكاتب</th>
                            <th>الحالة</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${activity.recent_articles.slice(0, 5).map(a => `
                            <tr>
                                <td>${a.title}</td>
                                <td>${a.author?.full_name || a.author?.username || '-'}</td>
                                <td><span class="badge-status badge-${a.status === 'published' ? 'success' : 'warning'}">${a.status}</span></td>
                            </tr>
                        `).join('')}
                        ${activity.recent_articles.length === 0 ? '<tr><td colspan="3" style="text-align: center;">لا توجد مقالات</td></tr>' : ''}
                    </tbody>
                </table>
            </div>
        </div>
        ` : ''}
        
        <div class="stats-grid" style="grid-template-columns: 1fr 1fr;">
            <div class="table-container">
                <div class="table-header">
                    <h3>أفضل المنتجات مبيعاً</h3>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>المنتج</th>
                            <th>الطلبات</th>
                            <th>المبيعات</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.top_products.map(p => `
                            <tr>
                                <td>${p.name_ar || p.name}</td>
                                <td>${p.orders_count}</td>
                                <td>${p.revenue.toFixed(2)} ر.س</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            
            <div class="table-container">
                <div class="table-header">
                    <h3>المقالات الأكثر مشاهدة</h3>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>المقال</th>
                            <th>الفئة</th>
                            <th>المشاهدات</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.top_articles.map(a => `
                            <tr>
                                <td>${a.title}</td>
                                <td>${a.category || '-'}</td>
                                <td>${a.views}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;

    document.getElementById('contentArea').innerHTML = content;

    // Initialize charts after DOM is ready
    setTimeout(() => {
        initDashboardCharts(data);
    }, 100);
}

function initDashboardCharts(data) {
    // Prepare monthly data arrays
    const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    const currentMonth = new Date().getMonth();
    const last6Months = [];
    const salesData = new Array(6).fill(0);
    const usersData = new Array(6).fill(0);

    // Generate last 6 months labels
    for (let i = 5; i >= 0; i--) {
        const monthIndex = (currentMonth - i + 12) % 12;
        last6Months.push(monthNames[monthIndex]);
    }

    // Fill sales data
    if (data.monthly_sales && data.monthly_sales.length > 0) {
        const now = new Date();
        data.monthly_sales.forEach(item => {
            const monthDiff = (now.getFullYear() - item.year) * 12 + (now.getMonth() + 1 - item.month);
            if (monthDiff >= 0 && monthDiff < 6) {
                salesData[5 - monthDiff] = item.revenue;
            }
        });
    }

    // Fill users data
    if (data.monthly_users && data.monthly_users.length > 0) {
        const now = new Date();
        data.monthly_users.forEach(item => {
            const monthDiff = (now.getFullYear() - item.year) * 12 + (now.getMonth() + 1 - item.month);
            if (monthDiff >= 0 && monthDiff < 6) {
                usersData[5 - monthDiff] = item.users_count;
            }
        });
    }

    // Sales Chart
    const salesCtx = document.getElementById('salesChart');
    if (salesCtx) {
        new Chart(salesCtx, {
            type: 'line',
            data: {
                labels: last6Months,
                datasets: [{
                    label: 'المبيعات (ر.س)',
                    data: salesData,
                    borderColor: 'rgb(75, 192, 192)',
                    backgroundColor: 'rgba(75, 192, 192, 0.2)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        align: 'center',
                        rtl: true,
                        textDirection: 'rtl'
                    },
                    tooltip: {
                        rtl: true,
                        textDirection: 'rtl',
                        callbacks: {
                            label: function (context) {
                                return context.parsed.y.toFixed(2) + ' ر.س';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function (value) {
                                return value + ' ر.س';
                            }
                        }
                    }
                }
            }
        });
    }

    // Users Chart
    const usersCtx = document.getElementById('usersChart');
    if (usersCtx) {
        new Chart(usersCtx, {
            type: 'bar',
            data: {
                labels: last6Months,
                datasets: [{
                    label: 'مستخدمين جدد',
                    data: usersData,
                    backgroundColor: 'rgba(153, 102, 255, 0.8)',
                    borderColor: 'rgb(153, 102, 255)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        align: 'center',
                        rtl: true,
                        textDirection: 'rtl'
                    },
                    tooltip: {
                        rtl: true,
                        textDirection: 'rtl'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        }
                    }
                }
            }
        });
    }
}

// Articles
async function loadArticles() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = '<div class="loading"><div class="spinner"></div>جاري التحميل...</div>';

    try {
        const articles = await apiRequest('/articles/');

        if (articles.success) {
            renderArticles(articles.data.articles);
        }
    } catch (error) {
        contentArea.innerHTML = '<div class="alert alert-error">حدث خطأ في تحميل المقالات</div>';
    }
}

function renderArticles(articles) {
    const content = `
        <div class="page-header">
            <h1>إدارة المقالات</h1>
            <button class="btn btn-primary" onclick="showAddArticleModal()">
                <i class="fas fa-plus"></i> مقال جديد
            </button>
        </div>
        
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>العنوان</th>
                        <th>الكاتب</th>
                        <th>الفئة</th>
                        <th>الحالة</th>
                        <th>المشاهدات</th>
                        <th>التاريخ</th>
                        <th>الإجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${articles.map(a => `
                        <tr>
                            <td>${a.title}</td>
                            <td>${a.author?.full_name || a.author?.username || '-'}</td>
                            <td>${a.category?.name_ar || '-'}</td>
                            <td><span class="badge-status badge-${a.status === 'published' ? 'success' : 'warning'}">${a.status}</span></td>
                            <td>${a.views}</td>
                            <td>${new Date(a.created_at).toLocaleDateString('ar-EG')}</td>
                            <td>
                                <button class="btn btn-sm btn-primary" onclick="editArticle(${a.id})"><i class="fas fa-edit"></i></button>
                                <button class="btn btn-sm btn-danger" onclick="deleteArticle(${a.id})"><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;

    document.getElementById('contentArea').innerHTML = content;
}

// Products
async function loadProducts() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = '<div class="loading"><div class="spinner"></div>جاري التحميل...</div>';

    try {
        const products = await apiRequest('/products/');

        if (products.success) {
            renderProducts(products.data.products);
        }
    } catch (error) {
        contentArea.innerHTML = '<div class="alert alert-error">حدث خطأ في تحميل المنتجات</div>';
    }
}

function renderProducts(products) {
    const content = `
        <div class="page-header">
            <h1>إدارة المنتجات</h1>
            <button class="btn btn-primary" onclick="showAddProductModal()">
                <i class="fas fa-plus"></i> منتج جديد
            </button>
        </div>
        
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>الاسم</th>
                        <th>السعر</th>
                        <th>المخزون</th>
                        <th>الفئة</th>
                        <th>الحالة</th>
                        <th>الإجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${products.map(p => `
                        <tr>
                            <td>${p.name_ar || p.name}</td>
                            <td>${p.final_price} ر.س</td>
                            <td>${p.stock}</td>
                            <td>${p.category || '-'}</td>
                            <td><span class="badge-status badge-${p.is_active ? 'success' : 'danger'}">${p.is_active ? 'نشط' : 'معطل'}</span></td>
                            <td>
                                <button class="btn btn-sm btn-primary" onclick="editProduct(${p.id})"><i class="fas fa-edit"></i></button>
                                <button class="btn btn-sm btn-danger" onclick="deleteProduct(${p.id})"><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;

    document.getElementById('contentArea').innerHTML = content;
}

// Orders
async function loadOrders() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = '<div class="loading"><div class="spinner"></div>جاري التحميل...</div>';

    try {
        const orders = await apiRequest('/orders/');

        if (orders.success) {
            renderOrders(orders.data.orders);
        }
    } catch (error) {
        contentArea.innerHTML = '<div class="alert alert-error">حدث خطأ في تحميل الطلبات</div>';
    }
}

function renderOrders(orders) {
    const content = `
        <div class="page-header">
            <h1>إدارة الطلبات</h1>
        </div>
        
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>رقم الطلب</th>
                        <th>العميل</th>
                        <th>المبلغ</th>
                        <th>الحالة</th>
                        <th>الدفع</th>
                        <th>التاريخ</th>
                        <th>الإجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${orders.map(o => `
                        <tr>
                            <td>${o.order_number}</td>
                            <td>${o.customer_name}</td>
                            <td>${o.total} ر.س</td>
                            <td><span class="badge-status badge-info">${o.status}</span></td>
                            <td><span class="badge-status badge-${o.payment_status === 'paid' ? 'success' : 'warning'}">${o.payment_status}</span></td>
                            <td>${new Date(o.created_at).toLocaleDateString('ar-EG')}</td>
                            <td>
                                <button class="btn btn-sm btn-primary"><i class="fas fa-eye"></i></button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;

    document.getElementById('contentArea').innerHTML = content;
}

// Users
async function loadUsers() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = '<div class="loading"><div class="spinner"></div>جاري التحميل...</div>';

    try {
        const users = await apiRequest('/dashboard/users');

        if (users.success) {
            renderUsers(users.data.users);
        }
    } catch (error) {
        contentArea.innerHTML = '<div class="alert alert-error">حدث خطأ في تحميل المستخدمين</div>';
    }
}

function renderUsers(users) {
    const content = `
        <div class="page-header">
            <h1>إدارة المستخدمين</h1>
            <button class="btn btn-primary" onclick="showAddUserModal()">
                <i class="fas fa-plus"></i> مستخدم جديد
            </button>
        </div>
        
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>الاسم</th>
                        <th>البريد الإلكتروني</th>
                        <th>الدور</th>
                        <th>الحالة</th>
                        <th>التاريخ</th>
                        <th>الإجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${users.map(u => `
                        <tr>
                            <td>${u.full_name || u.username}</td>
                            <td>${u.email}</td>
                            <td><span class="badge-status badge-info">${u.role}</span></td>
                            <td><span class="badge-status badge-${u.is_active ? 'success' : 'danger'}">${u.is_active ? 'نشط' : 'معطل'}</span></td>
                            <td>${new Date(u.created_at).toLocaleDateString('ar-EG')}</td>
                            <td>
                                <button class="btn btn-sm btn-primary" onclick="editUser(${u.id})"><i class="fas fa-edit"></i></button>
                                <button class="btn btn-sm btn-danger" onclick="deleteUser(${u.id})" ${u.role === 'admin' ? 'disabled' : ''}><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;

    document.getElementById('contentArea').innerHTML = content;
}

// Categories
async function loadCategories() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = '<div class="loading"><div class="spinner"></div>جاري التحميل...</div>';

    try {
        const categories = await apiRequest('/articles/categories');

        if (categories.success) {
            renderCategories(categories.data);
        }
    } catch (error) {
        contentArea.innerHTML = '<div class="alert alert-error">حدث خطأ في تحميل الفئات</div>';
    }
}

function renderCategories(categories) {
    const content = `
        <div class="page-header">
            <h1>إدارة الفئات</h1>
            <button class="btn btn-primary" onclick="showAddCategoryModal()">
                <i class="fas fa-plus"></i> فئة جديدة
            </button>
        </div>
        
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>الاسم</th>
                        <th>الاسم بالعربية</th>
                        <th>عدد المقالات</th>
                        <th>الحالة</th>
                        <th>الإجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${categories.map(c => `
                        <tr>
                            <td>${c.name}</td>
                            <td>${c.name_ar}</td>
                            <td>${c.articles_count}</td>
                            <td><span class="badge-status badge-${c.is_active ? 'success' : 'danger'}">${c.is_active ? 'نشط' : 'معطل'}</span></td>
                            <td>
                                <button class="btn btn-sm btn-primary" onclick="editCategory(${c.id})"><i class="fas fa-edit"></i></button>
                                <button class="btn btn-sm btn-danger" onclick="deleteCategory(${c.id})"><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;

    document.getElementById('contentArea').innerHTML = content;
}

// ==================== Settings Management ====================
async function loadSettings() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = '<div class="loading"><div class="spinner"></div>جاري التحميل...</div>';

    try {
        const response = await apiRequest('/settings/');
        const settings = response.data || [];

        // تجميع الإعدادات حسب القسم
        const sections = {};
        settings.forEach(setting => {
            const section = setting.section || 'general';
            if (!sections[section]) {
                sections[section] = [];
            }
            sections[section].push(setting);
        });

        // أسماء الأقسام بالعربية
        const sectionNames = {
            'hero': 'القسم الرئيسي',
            'stats': 'الإحصائيات',
            'general': 'عام',
            'contact': 'معلومات الاتصال',
            'social': 'وسائل التواصل',
            'products': 'المنتجات',
            'footer': 'التذييل'
        };

        let content = `
            <div class="page-header">
                <h1><i class="fas fa-cog"></i> إعدادات الموقع</h1>
                <div class="header-actions">
                    <button class="btn btn-primary" onclick="showAddSettingModal()">
                        <i class="fas fa-plus"></i> إعداد جديد
                    </button>
                    <button class="btn btn-secondary" onclick="navigateTo('pricing')">
                        <i class="fas fa-tags"></i> خطط الأسعار
                    </button>
                </div>
            </div>
            
            <div class="settings-container">
        `;

        // عرض كل قسم
        for (const [sectionKey, sectionSettings] of Object.entries(sections)) {
            content += `
                <div class="settings-section">
                    <h2><i class="fas fa-folder"></i> ${sectionNames[sectionKey] || sectionKey}</h2>
                    <div class="settings-grid">
            `;

            sectionSettings.forEach(setting => {
                const isImage = setting.value_type === 'image';
                content += `
                    <div class="setting-item" data-setting-id="${setting.id}">
                        <label>
                            <strong>${setting.description || setting.key}</strong>
                            <span class="setting-key">${setting.key}</span>
                        </label>
                        ${isImage ? `
                            <div class="image-preview">
                                <img src="${setting.value}" alt="${setting.key}" style="max-width: 200px; max-height: 100px;">
                            </div>
                        ` : ''}
                        <input type="${isImage ? 'url' : 'text'}" 
                               class="form-control" 
                               value="${setting.value || ''}"
                               placeholder="${setting.description}"
                               onchange="updateSetting(${setting.id}, this.value)">
                    </div>
                `;
            });

            content += `
                    </div>
                </div>
            `;
        }

        content += `
            </div>
            
            <style>
                .settings-container {
                    padding: 20px;
                }
                .settings-section {
                    background: white;
                    border-radius: 8px;
                    padding: 20px;
                    margin-bottom: 20px;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                }
                .settings-section h2 {
                    margin: 0 0 20px 0;
                    color: #333;
                    font-size: 1.3rem;
                }
                .settings-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
                    gap: 20px;
                }
                .setting-item {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }
                .setting-item label {
                    font-weight: 600;
                    color: #555;
                }
                .setting-key {
                    font-size: 0.85rem;
                    color: #999;
                    font-weight: normal;
                    display: block;
                }
                .image-preview {
                    margin: 8px 0;
                }
                .image-preview img {
                    border-radius: 4px;
                    border: 1px solid #ddd;
                }
            </style>
        `;

        contentArea.innerHTML = content;
    } catch (error) {
        contentArea.innerHTML = `<div class="error">خطأ في تحميل الإعدادات: ${error.message}</div>`;
    }
}

async function updateSetting(id, value) {
    try {
        await apiRequest(`/settings/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ value: value })
        });

        // عرض رسالة نجاح
        const notification = document.createElement('div');
        notification.className = 'notification success';
        notification.textContent = '✅ تم حفظ التغييرات';
        notification.style.cssText = 'position: fixed; top: 20px; right: 20px; background: #10b981; color: white; padding: 15px 25px; border-radius: 8px; z-index: 9999; animation: slideIn 0.3s ease;';
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 2000);
    } catch (error) {
        alert('خطأ في حفظ الإعداد: ' + error.message);
    }
}

// ==================== Pricing Plans Management ====================
async function loadPricingPlans() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = '<div class="loading"><div class="spinner"></div>جاري التحميل...</div>';

    try {
        const response = await apiRequest('/settings/pricing-plans');
        const plans = response.data || [];

        let content = `
            <div class="page-header">
                <h1><i class="fas fa-tags"></i> خطط الأسعار</h1>
                <div class="header-actions">
                    <button class="btn btn-primary" onclick="showAddPlanModal()">
                        <i class="fas fa-plus"></i> إضافة باقة
                    </button>
                    <button class="btn btn-secondary" onclick="navigateTo('settings')">
                        <i class="fas fa-arrow-right"></i> رجوع للإعدادات
                    </button>
                </div>
            </div>
            
            <div class="plans-grid">
        `;

        plans.forEach(plan => {
            const features = plan.features || [];
            content += `
                <div class="plan-card ${plan.is_popular ? 'popular' : ''}">
                    ${plan.is_popular ? '<div class="popular-badge">الأكثر شعبية</div>' : ''}
                    <div class="plan-header">
                        <div class="plan-icon">${plan.icon || '📦'}</div>
                        <h3>${plan.name_ar}</h3>
                        <p class="plan-name-en">${plan.name}</p>
                    </div>
                    <div class="plan-price">
                        <span class="price">${plan.price}</span>
                        <span class="period">ريال / ${plan.price_period}</span>
                    </div>
                    <div class="plan-description">
                        ${plan.description_ar || plan.description}
                    </div>
                    <ul class="plan-features">
                        ${features.map(f => `<li><i class="fas fa-check"></i> ${f}</li>`).join('')}
                    </ul>
                    <div class="plan-actions">
                        <button class="btn btn-sm btn-primary" onclick="editPlan(${plan.id})">
                            <i class="fas fa-edit"></i> تعديل
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deletePlan(${plan.id})">
                            <i class="fas fa-trash"></i> حذف
                        </button>
                    </div>
                </div>
            `;
        });

        content += `
            </div>
            
            <style>
                .plans-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
                    gap: 20px;
                    padding: 20px;
                }
                .plan-card {
                    background: white;
                    border-radius: 12px;
                    padding: 30px;
                    box-shadow: 0 4px 6px rgba(0,0,0,0.1);
                    position: relative;
                    transition: transform 0.3s;
                }
                .plan-card:hover {
                    transform: translateY(-5px);
                    box-shadow: 0 8px 12px rgba(0,0,0,0.15);
                }
                .plan-card.popular {
                    border: 2px solid #3b82f6;
                }
                .popular-badge {
                    position: absolute;
                    top: -10px;
                    right: 20px;
                    background: #3b82f6;
                    color: white;
                    padding: 5px 15px;
                    border-radius: 20px;
                    font-size: 0.85rem;
                    font-weight: 600;
                }
                .plan-header {
                    text-align: center;
                    margin-bottom: 20px;
                }
                .plan-icon {
                    font-size: 3rem;
                    margin-bottom: 10px;
                }
                .plan-header h3 {
                    margin: 10px 0 5px;
                    color: #333;
                }
                .plan-name-en {
                    color: #999;
                    font-size: 0.9rem;
                }
                .plan-price {
                    text-align: center;
                    margin: 20px 0;
                }
                .plan-price .price {
                    font-size: 2.5rem;
                    font-weight: 700;
                    color: #3b82f6;
                }
                .plan-price .period {
                    display: block;
                    color: #666;
                    font-size: 0.9rem;
                }
                .plan-description {
                    text-align: center;
                    color: #666;
                    margin-bottom: 20px;
                    min-height: 40px;
                }
                .plan-features {
                    list-style: none;
                    padding: 0;
                    margin: 20px 0;
                }
                .plan-features li {
                    padding: 8px 0;
                    color: #555;
                }
                .plan-features i {
                    color: #10b981;
                    margin-left: 10px;
                }
                .plan-actions {
                    display: flex;
                    gap: 10px;
                    margin-top: 20px;
                }
                .plan-actions button {
                    flex: 1;
                }
            </style>
        `;

        contentArea.innerHTML = content;
    } catch (error) {
        contentArea.innerHTML = `<div class="error">خطأ في تحميل الباقات: ${error.message}</div>`;
    }
}

function showAddPlanModal() {
    document.getElementById('planModalTitle').textContent = 'إضافة باقة جديدة';
    document.getElementById('planForm').reset();
    document.getElementById('planId').value = '';
    document.getElementById('planModal').classList.add('active');
}

function closePlanModal() {
    document.getElementById('planModal').classList.remove('active');
}

async function editPlan(id) {
    try {
        const response = await fetch(`http://127.0.0.1:5001/api/settings/pricing-plans/${id}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            const plan = await response.json();

            document.getElementById('planModalTitle').textContent = 'تعديل الباقة';
            document.getElementById('planId').value = plan.id;
            document.getElementById('planNameAr').value = plan.name_ar || '';
            document.getElementById('planName').value = plan.name || '';
            document.getElementById('planSlug').value = plan.slug || '';
            document.getElementById('planPrice').value = plan.price || '';
            document.getElementById('planPeriod').value = plan.period || 'شهرياً';
            document.getElementById('planDescAr').value = plan.description_ar || '';
            document.getElementById('planDesc').value = plan.description || '';
            document.getElementById('planFeatures').value = (plan.features || []).join('\n');
            document.getElementById('planIcon').value = plan.icon || '';
            document.getElementById('planColor').value = plan.color || '#3b82f6';
            document.getElementById('planPopular').checked = plan.is_popular || false;
            document.getElementById('planOrder').value = plan.sort_order || 0;

            document.getElementById('planModal').classList.add('active');
        } else {
            alert('حدث خطأ في تحميل بيانات الباقة');
        }
    } catch (error) {
        console.error('Error loading plan:', error);
        alert('حدث خطأ في الاتصال بالخادم');
    }
}

async function savePlan(event) {
    event.preventDefault();

    const planId = document.getElementById('planId').value;
    const features = document.getElementById('planFeatures').value
        .split('\n')
        .filter(f => f.trim())
        .map(f => f.trim());

    const planData = {
        name_ar: document.getElementById('planNameAr').value,
        name: document.getElementById('planName').value,
        slug: document.getElementById('planSlug').value,
        price: parseFloat(document.getElementById('planPrice').value),
        period: document.getElementById('planPeriod').value,
        description_ar: document.getElementById('planDescAr').value,
        description: document.getElementById('planDesc').value,
        features: features,
        icon: document.getElementById('planIcon').value,
        color: document.getElementById('planColor').value,
        is_popular: document.getElementById('planPopular').checked,
        sort_order: parseInt(document.getElementById('planOrder').value) || 0
    };

    try {
        const url = planId
            ? `http://127.0.0.1:5001/api/settings/pricing-plans/${planId}`
            : 'http://127.0.0.1:5001/api/settings/pricing-plans';

        const method = planId ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(planData)
        });

        if (response.ok) {
            closePlanModal();
            loadPricingPlans();
            alert(planId ? 'تم تحديث الباقة بنجاح' : 'تم إضافة الباقة بنجاح');
        } else {
            const error = await response.json();
            alert('حدث خطأ: ' + (error.message || 'خطأ غير معروف'));
        }
    } catch (error) {
        console.error('Error saving plan:', error);
        alert('حدث خطأ في الاتصال بالخادم');
    }
}

async function deletePlan(id) {
    if (!confirm('هل أنت متأكد من حذف هذه الباقة؟')) return;

    try {
        await apiRequest(`/settings/pricing-plans/${id}`, {
            method: 'DELETE'
        });
        loadPricingPlans(); // إعادة تحميل
    } catch (error) {
        alert('خطأ في حذف الباقة: ' + error.message);
    }
}

// Utility Functions
function showToast(message, type = 'info') {
    // Remove existing toast if any
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }

    // Create new toast
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    // Auto remove after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'fadeIn 0.3s ease-out reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function showLoginModal() {
    document.getElementById('loginModal').classList.add('active');
}

function hideLoginModal() {
    document.getElementById('loginModal').classList.remove('active');
}

function showAlert(element, message, type) {
    element.textContent = message;
    element.className = `alert alert-${type}`;
    element.style.display = 'block';

    setTimeout(() => {
        element.style.display = 'none';
    }, 5000);
}

// Article Modal Functions
function showAddArticleModal() {
    document.getElementById('articleModalTitle').textContent = 'إضافة مقال جديد';
    document.getElementById('articleForm').reset();
    document.getElementById('articleId').value = '';
    document.getElementById('articleImagePreview').innerHTML = '';
    loadCategoriesForArticle();
    document.getElementById('articleModal').classList.add('active');

    // Initialize image upload and TinyMCE
    setTimeout(() => {
        initImageUpload('articleImageFile', 'articleImagePreview', 'articleImage');
        initTinyMCE('#articleContentAr');
        initTinyMCE('#articleContent');
    }, 100);
}

function closeArticleModal() {
    destroyTinyMCE('#articleContentAr');
    destroyTinyMCE('#articleContent');
    document.getElementById('articleModal').classList.remove('active');
}

async function loadCategoriesForArticle() {
    try {
        const response = await apiRequest('/categories/');
        const categories = response.data?.categories || [];

        const select = document.getElementById('articleCategory');
        select.innerHTML = '<option value="">اختر القسم...</option>' +
            categories.map(cat => `<option value="${cat.id}">${cat.name_ar}</option>`).join('');
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

async function editArticle(id) {
    try {
        const response = await apiRequest(`/articles/${id}`);
        const article = response.data?.article;

        if (article) {
            document.getElementById('articleModalTitle').textContent = 'تعديل المقال';
            document.getElementById('articleId').value = article.id;
            document.getElementById('articleTitleAr').value = article.title_ar || '';
            document.getElementById('articleTitle').value = article.title || '';
            document.getElementById('articleSlug').value = article.slug || '';
            document.getElementById('articleCategory').value = article.category_id || '';
            document.getElementById('articleStatus').value = article.status || 'draft';
            document.getElementById('articleExcerptAr').value = article.excerpt_ar || '';
            document.getElementById('articleExcerpt').value = article.excerpt || '';
            document.getElementById('articleImage').value = article.image_url || '';
            document.getElementById('articleAuthor').value = article.author_name || '';

            // Show existing image
            if (article.image_url) {
                document.getElementById('articleImagePreview').innerHTML = `
                    <img src="${article.image_url}" alt="Preview">
                `;
            } else {
                document.getElementById('articleImagePreview').innerHTML = '';
            }

            await loadCategoriesForArticle();
            document.getElementById('articleCategory').value = article.category_id || '';

            document.getElementById('articleModal').classList.add('active');

            // Initialize image upload and TinyMCE
            setTimeout(() => {
                initImageUpload('articleImageFile', 'articleImagePreview', 'articleImage');

                // Set content in textareas first
                document.getElementById('articleContentAr').value = article.content_ar || '';
                document.getElementById('articleContent').value = article.content || '';

                // Then initialize TinyMCE
                initTinyMCE('#articleContentAr');
                initTinyMCE('#articleContent');
            }, 100);
        }
    } catch (error) {
        console.error('Error loading article:', error);
        alert('حدث خطأ في تحميل بيانات المقال');
    }
}

async function saveArticle(event) {
    event.preventDefault();

    const articleId = document.getElementById('articleId').value;

    // Get content from TinyMCE if initialized, otherwise from textarea
    let contentAr = document.getElementById('articleContentAr').value;
    let content = document.getElementById('articleContent').value;

    if (typeof tinymce !== 'undefined') {
        const editorAr = tinymce.get('articleContentAr');
        const editorEn = tinymce.get('articleContent');

        if (editorAr) contentAr = editorAr.getContent();
        if (editorEn) content = editorEn.getContent();
    }

    const articleData = {
        title_ar: document.getElementById('articleTitleAr').value,
        title: document.getElementById('articleTitle').value,
        slug: document.getElementById('articleSlug').value,
        category_id: parseInt(document.getElementById('articleCategory').value),
        status: document.getElementById('articleStatus').value,
        excerpt_ar: document.getElementById('articleExcerptAr').value,
        excerpt: document.getElementById('articleExcerpt').value,
        content_ar: contentAr,
        content: content,
        image_url: document.getElementById('articleImage').value,
        author_name: document.getElementById('articleAuthor').value
    };

    try {
        const url = articleId ? `/articles/${articleId}` : '/articles/';
        const method = articleId ? 'PUT' : 'POST';

        const response = await apiRequest(url, {
            method: method,
            body: JSON.stringify(articleData)
        });

        if (response.success) {
            closeArticleModal();
            loadArticles();
            alert(articleId ? 'تم تحديث المقال بنجاح' : 'تم إضافة المقال بنجاح');
        }
    } catch (error) {
        console.error('Error saving article:', error);
        alert('حدث خطأ في حفظ المقال');
    }
}

async function deleteArticle(id) {
    if (!confirm('هل أنت متأكد من حذف هذا المقال؟')) return;

    try {
        await apiRequest(`/articles/${id}`, {
            method: 'DELETE'
        });
        loadArticles();
    } catch (error) {
        alert('خطأ في حذف المقال: ' + error.message);
    }
}

// Product Modal Functions
function showAddProductModal() {
    document.getElementById('productModalTitle').textContent = 'إضافة منتج جديد';
    document.getElementById('productForm').reset();
    document.getElementById('productId').value = '';
    document.getElementById('productImagePreview').innerHTML = '';
    document.getElementById('productModal').classList.add('active');

    // Initialize image upload
    setTimeout(() => {
        initImageUpload('productImageFile', 'productImagePreview', 'productImage');
    }, 100);
}

function closeProductModal() {
    document.getElementById('productModal').classList.remove('active');
}

async function editProduct(id) {
    try {
        const response = await apiRequest(`/products/${id}`);
        const product = response.data?.product;

        if (product) {
            document.getElementById('productModalTitle').textContent = 'تعديل المنتج';
            document.getElementById('productId').value = product.id;
            document.getElementById('productNameAr').value = product.name_ar || '';
            document.getElementById('productName').value = product.name || '';
            document.getElementById('productSlug').value = product.slug || '';
            document.getElementById('productPrice').value = product.price || '';
            document.getElementById('productDiscountPrice').value = product.discount_price || '';
            document.getElementById('productDescAr').value = product.description_ar || '';
            document.getElementById('productDesc').value = product.description || '';
            document.getElementById('productCategory').value = product.category || 'pos';
            document.getElementById('productStock').value = product.stock || 999;
            document.getElementById('productImage').value = product.image_url || '';
            document.getElementById('productFeatured').checked = product.is_featured || false;
            document.getElementById('productOrder').value = product.sort_order || 0;

            // Show existing image
            if (product.image_url) {
                document.getElementById('productImagePreview').innerHTML = `
                    <img src="${product.image_url}" alt="Preview">
                `;
            } else {
                document.getElementById('productImagePreview').innerHTML = '';
            }

            document.getElementById('productModal').classList.add('active');

            // Initialize image upload
            setTimeout(() => {
                initImageUpload('productImageFile', 'productImagePreview', 'productImage');
            }, 100);
        }
    } catch (error) {
        console.error('Error loading product:', error);
        alert('حدث خطأ في تحميل بيانات المنتج');
    }
}

async function saveProduct(event) {
    event.preventDefault();

    const productId = document.getElementById('productId').value;

    const productData = {
        name_ar: document.getElementById('productNameAr').value,
        name: document.getElementById('productName').value,
        slug: document.getElementById('productSlug').value,
        price: parseFloat(document.getElementById('productPrice').value),
        discount_price: document.getElementById('productDiscountPrice').value ? parseFloat(document.getElementById('productDiscountPrice').value) : null,
        description_ar: document.getElementById('productDescAr').value,
        description: document.getElementById('productDesc').value,
        category: document.getElementById('productCategory').value,
        stock: parseInt(document.getElementById('productStock').value) || 999,
        image_url: document.getElementById('productImage').value,
        is_featured: document.getElementById('productFeatured').checked,
        sort_order: parseInt(document.getElementById('productOrder').value) || 0
    };

    try {
        const url = productId ? `/products/${productId}` : '/products/';
        const method = productId ? 'PUT' : 'POST';

        const response = await apiRequest(url, {
            method: method,
            body: JSON.stringify(productData)
        });

        if (response.success) {
            closeProductModal();
            loadProducts();
            alert(productId ? 'تم تحديث المنتج بنجاح' : 'تم إضافة المنتج بنجاح');
        }
    } catch (error) {
        console.error('Error saving product:', error);
        alert('حدث خطأ في حفظ المنتج');
    }
}

async function deleteProduct(id) {
    if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;

    try {
        await apiRequest(`/products/${id}`, {
            method: 'DELETE'
        });
        loadProducts();
    } catch (error) {
        alert('خطأ في حذف المنتج: ' + error.message);
    }
}

// Setting Modal Functions
function showAddSettingModal() {
    document.getElementById('settingModalTitle').textContent = 'إضافة إعداد جديد';
    document.getElementById('settingForm').reset();
    document.getElementById('settingId').value = '';
    document.getElementById('settingModal').classList.add('active');
}

function closeSettingModal() {
    document.getElementById('settingModal').classList.remove('active');
}

async function saveSetting(event) {
    event.preventDefault();

    const settingId = document.getElementById('settingId').value;

    const settingData = {
        key: document.getElementById('settingKey').value,
        value: document.getElementById('settingValue').value,
        section: document.getElementById('settingSection').value,
        value_type: document.getElementById('settingType').value,
        description: document.getElementById('settingDescription').value
    };

    try {
        const url = settingId ? `/settings/${settingId}` : '/settings/';
        const method = settingId ? 'PUT' : 'POST';

        const response = await apiRequest(url, {
            method: method,
            body: JSON.stringify(settingData)
        });

        if (response.success) {
            closeSettingModal();
            loadSettings();
            alert(settingId ? 'تم تحديث الإعداد بنجاح' : 'تم إضافة الإعداد بنجاح');
        }
    } catch (error) {
        console.error('Error saving setting:', error);
        alert('حدث خطأ في حفظ الإعداد');
    }
}

// Category Modal Functions
function showAddCategoryModal() {
    document.getElementById('categoryModalTitle').textContent = 'إضافة فئة جديدة';
    document.getElementById('categoryForm').reset();
    document.getElementById('categoryId').value = '';
    document.getElementById('categoryModal').classList.add('active');
}

function closeCategoryModal() {
    document.getElementById('categoryModal').classList.remove('active');
}

async function editCategory(id) {
    try {
        const response = await apiRequest(`/articles/categories/${id}`);

        if (response.success) {
            const category = response.data;

            document.getElementById('categoryModalTitle').textContent = 'تعديل الفئة';
            document.getElementById('categoryId').value = category.id;
            document.getElementById('categoryNameAr').value = category.name_ar || '';
            document.getElementById('categoryName').value = category.name || '';
            document.getElementById('categorySlug').value = category.slug || '';
            document.getElementById('categoryDescription').value = category.description || '';
            document.getElementById('categoryIcon').value = category.icon || '';
            document.getElementById('categoryColor').value = category.color || '#3b82f6';
            document.getElementById('categoryOrder').value = category.order || 0;

            document.getElementById('categoryModal').classList.add('active');
        } else {
            alert('حدث خطأ في تحميل بيانات الفئة');
        }
    } catch (error) {
        console.error('Error loading category:', error);
        alert('حدث خطأ في الاتصال بالخادم');
    }
}

async function saveCategory(event) {
    event.preventDefault();

    const categoryId = document.getElementById('categoryId').value;

    const categoryData = {
        name_ar: document.getElementById('categoryNameAr').value,
        name: document.getElementById('categoryName').value,
        slug: document.getElementById('categorySlug').value,
        description: document.getElementById('categoryDescription').value,
        icon: document.getElementById('categoryIcon').value,
        color: document.getElementById('categoryColor').value,
        order: parseInt(document.getElementById('categoryOrder').value) || 0
    };

    try {
        const url = categoryId
            ? `/articles/categories/${categoryId}`
            : '/articles/categories';

        const method = categoryId ? 'PUT' : 'POST';

        const response = await apiRequest(url, {
            method: method,
            body: JSON.stringify(categoryData)
        });

        if (response.success) {
            closeCategoryModal();
            loadCategories();
            alert(categoryId ? 'تم تحديث الفئة بنجاح' : 'تم إضافة الفئة بنجاح');
        } else {
            alert('حدث خطأ: ' + (response.message || 'خطأ غير معروف'));
        }
    } catch (error) {
        console.error('Error saving category:', error);
        showToast('حدث خطأ في حفظ الفئة', 'error');
    }
}

async function deleteCategory(id) {
    if (!confirm('هل أنت متأكد من حذف هذه الفئة؟ لن تتمكن من حذفها إذا كانت تحتوي على مقالات.')) return;

    try {
        const response = await apiRequest(`/articles/categories/${id}`, {
            method: 'DELETE'
        });

        if (response.success) {
            loadCategories();
            showToast('تم حذف الفئة بنجاح', 'success');
        } else {
            showToast('خطأ: ' + (response.message || 'لا يمكن حذف الفئة'), 'error');
        }
    } catch (error) {
        console.error('Error deleting category:', error);
        showToast('خطأ في حذف الفئة: ' + error.message, 'error');
    }
}

// User Modal Functions
function showAddUserModal() {
    document.getElementById('userModalTitle').textContent = 'إضافة مستخدم جديد';
    document.getElementById('userForm').reset();
    document.getElementById('userId').value = '';
    document.getElementById('userPassword').required = true;
    document.getElementById('userPasswordConfirm').required = true;
    document.getElementById('passwordFields').style.display = 'grid';

    // Reset permissions
    document.querySelectorAll('.permissions-grid input').forEach(cb => cb.checked = false);
    document.querySelectorAll('.capabilities-grid input').forEach(cb => cb.checked = false);
    toggleCapabilitiesGroup();

    document.getElementById('userModal').classList.add('active');
}

function closeUserModal() {
    document.getElementById('userModal').classList.remove('active');
}

async function editUser(id) {
    try {
        const response = await apiRequest(`/dashboard/users/${id}`);

        if (response.success) {
            const user = response.data;

            document.getElementById('userModalTitle').textContent = 'تعديل المستخدم';
            document.getElementById('userId').value = user.id;
            document.getElementById('userUsername').value = user.username || '';
            document.getElementById('userEmail').value = user.email || '';
            document.getElementById('userFullName').value = user.full_name || '';
            document.getElementById('userPhone').value = user.phone || '';
            document.getElementById('userRole').value = user.role || 'user';
            document.getElementById('userActive').checked = user.is_active !== false;

            // Make password optional for editing
            document.getElementById('userPassword').required = false;
            document.getElementById('userPasswordConfirm').required = false;
            document.getElementById('userPassword').placeholder = 'اتركه فارغاً للإبقاء على كلمة المرور الحالية';

            // Populate permissions
            const permissions = user.permissions ? JSON.parse(user.permissions) : [];
            document.querySelectorAll('.permissions-grid input').forEach(cb => {
                cb.checked = permissions.includes(cb.value);
            });

            // Populate capabilities
            const capabilities = user.capabilities ? JSON.parse(user.capabilities) : [];
            document.querySelectorAll('.capabilities-grid input').forEach(cb => {
                cb.checked = capabilities.includes(cb.value);
            });

            toggleCapabilitiesGroup();

            document.getElementById('userModal').classList.add('active');
        } else {
            alert('حدث خطأ في تحميل بيانات المستخدم');
        }
    } catch (error) {
        console.error('Error loading user:', error);
        alert('حدث خطأ في الاتصال بالخادم');
    }
}

async function saveUser(event) {
    event.preventDefault();

    const userId = document.getElementById('userId').value;
    const password = document.getElementById('userPassword').value;
    const passwordConfirm = document.getElementById('userPasswordConfirm').value;

    // Validate password match if provided
    if (password || passwordConfirm) {
        if (password !== passwordConfirm) {
            alert('كلمة المرور وتأكيد كلمة المرور غير متطابقتين');
            return;
        }
    }

    // For new users, password is required
    if (!userId && !password) {
        alert('كلمة المرور مطلوبة للمستخدمين الجدد');
        return;
    }

    // Collect permissions
    const permissions = Array.from(document.querySelectorAll('.permissions-grid input:checked')).map(cb => cb.value);
    const capabilities = Array.from(document.querySelectorAll('.capabilities-grid input:checked')).map(cb => cb.value);

    const userData = {
        username: document.getElementById('userUsername').value,
        email: document.getElementById('userEmail').value,
        full_name: document.getElementById('userFullName').value,
        phone: document.getElementById('userPhone').value,
        role: document.getElementById('userRole').value,
        is_active: document.getElementById('userActive').checked,
        permissions: JSON.stringify(permissions),
        capabilities: JSON.stringify(capabilities)
    };

    // Only include password if it was provided
    if (password) {
        userData.password = password;
    }

    try {
        const url = userId
            ? `/dashboard/users/${userId}`
            : '/dashboard/users';

        const method = userId ? 'PUT' : 'POST';

        const response = await apiRequest(url, {
            method: method,
            body: JSON.stringify(userData)
        });

        if (response.success) {
            closeUserModal();
            loadUsers();
            alert(userId ? 'تم تحديث المستخدم بنجاح' : 'تم إضافة المستخدم بنجاح');
        } else {
            alert('حدث خطأ: ' + (response.message || 'خطأ غير معروف'));
        }
    } catch (error) {
        console.error('Error saving user:', error);
        showToast('حدث خطأ في حفظ المستخدم', 'error');
    }
}

function toggleCapabilitiesGroup() {
    const role = document.getElementById('userRole').value;
    const group = document.getElementById('capabilitiesGroup');
    if (role === 'vendor' || role === 'buyer') {
        group.style.display = 'block';
    } else {
        group.style.display = 'none';
    }
}

// Add event listener for role change
document.addEventListener('DOMContentLoaded', () => {
    const roleSelect = document.getElementById('userRole');
    if (roleSelect) {
        roleSelect.addEventListener('change', toggleCapabilitiesGroup);
    }
});

async function deleteUser(id) {
    if (!confirm('هل أنت متأكد من حذف هذا المستخدم؟ لا يمكن التراجع عن هذا الإجراء.')) return;

    try {
        const response = await apiRequest(`/dashboard/users/${id}`, {
            method: 'DELETE'
        });

        if (response.success) {
            loadUsers();
            showToast('تم حذف المستخدم بنجاح', 'success');
        } else {
            showToast('خطأ: ' + (response.message || 'لا يمكن حذف المستخدم'), 'error');
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        showToast('خطأ في حذف المستخدم: ' + error.message, 'error');
    }
}

// Image Upload Functions
async function uploadImage(file, progressCallback) {
    try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch('http://127.0.0.1:5001/api/upload/image', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: formData
        });

        const result = await response.json();

        if (result.success) {
            return result.data;
        } else {
            throw new Error(result.message || 'Upload failed');
        }
    } catch (error) {
        console.error('Error uploading image:', error);
        throw error;
    }
}

function initImageUpload(inputId, previewId, urlInputId) {
    const input = document.getElementById(inputId);
    const preview = document.getElementById(previewId);
    const urlInput = document.getElementById(urlInputId);

    if (!input || !preview || !urlInput) return;

    input.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Validate file type
        const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp'];
        if (!validTypes.includes(file.type)) {
            alert('نوع الملف غير مدعوم. يرجى رفع صورة (PNG, JPG, GIF, WEBP)');
            return;
        }

        // Validate file size (5MB)
        if (file.size > 5 * 1024 * 1024) {
            alert('حجم الملف كبير جداً. الحد الأقصى 5 ميجابايت');
            return;
        }

        try {
            // Show loading
            preview.innerHTML = '<div class="loading"><div class="spinner"></div>جاري الرفع...</div>';

            // Upload
            const result = await uploadImage(file);

            // Update URL input
            urlInput.value = `http://127.0.0.1:5000${result.url}`;

            // Show preview
            preview.innerHTML = `
                <img src="http://127.0.0.1:5000${result.url}" alt="Preview">
                <p style="margin-top: 10px; font-size: 0.9rem; color: #666;">
                    ${result.original_filename} (${result.size_kb} KB)
                </p>
            `;

            showToast('تم رفع الصورة بنجاح', 'success');
        } catch (error) {
            preview.innerHTML = '';
            showToast('فشل رفع الصورة: ' + error.message, 'error');
        }
    });

    // Drag and drop
    const container = input.closest('.image-upload-container');
    if (container) {
        container.addEventListener('dragover', (e) => {
            e.preventDefault();
            container.classList.add('dragover');
        });

        container.addEventListener('dragleave', () => {
            container.classList.remove('dragover');
        });

        container.addEventListener('drop', (e) => {
            e.preventDefault();
            container.classList.remove('dragover');

            const file = e.dataTransfer.files[0];
            if (file) {
                input.files = e.dataTransfer.files;
                input.dispatchEvent(new Event('change'));
            }
        });
    }
}

// TinyMCE Rich Text Editor
function initTinyMCE(selector) {
    if (typeof tinymce === 'undefined') {
        console.warn('TinyMCE not loaded');
        return;
    }

    tinymce.init({
        selector: selector,
        height: 400,
        directionality: 'rtl',
        language: 'ar',
        plugins: [
            'advlist', 'autolink', 'lists', 'link', 'image', 'charmap', 'preview',
            'anchor', 'searchreplace', 'visualblocks', 'code', 'fullscreen',
            'insertdatetime', 'media', 'table', 'code', 'help', 'wordcount'
        ],
        toolbar: 'undo redo | blocks | ' +
            'bold italic forecolor | alignleft aligncenter ' +
            'alignright alignjustify | bullist numlist outdent indent | ' +
            'removeformat | image media link | code | help',
        menubar: 'file edit view insert format tools table help',
        content_style: 'body { font-family: Arial, sans-serif; font-size: 14px; direction: rtl; text-align: right; }',
        images_upload_handler: async (blobInfo, progress) => {
            try {
                const file = blobInfo.blob();
                const result = await uploadImage(file);
                return `http://127.0.0.1:5000${result.url}`;
            } catch (error) {
                console.error('Error uploading image:', error);
                throw error;
            }
        },
        file_picker_types: 'image',
        file_picker_callback: (callback, value, meta) => {
            if (meta.filetype === 'image') {
                const input = document.createElement('input');
                input.setAttribute('type', 'file');
                input.setAttribute('accept', 'image/*');

                input.onchange = async function () {
                    const file = this.files[0];
                    try {
                        const result = await uploadImage(file);
                        callback(`http://127.0.0.1:5000${result.url}`, {
                            alt: result.original_filename
                        });
                    } catch (error) {
                        alert('فشل رفع الصورة');
                    }
                };

                input.click();
            }
        }
    });
}

function destroyTinyMCE(selector) {
    if (typeof tinymce !== 'undefined') {
        tinymce.remove(selector);
    }
}

// Notifications System
let notifications = [];
let notificationCheckInterval = null;

function toggleNotifications() {
    const panel = document.getElementById('notificationsPanel');
    panel.classList.toggle('active');

    if (panel.classList.contains('active')) {
        loadNotifications();
    }
}

async function loadNotifications() {
    const list = document.getElementById('notificationsList');

    try {
        // Simulated notifications - in production, fetch from API
        const recentActivity = await apiRequest('/dashboard/recent-activity');

        if (recentActivity.success) {
            notifications = [];

            // Add notifications for new orders
            if (recentActivity.data.recent_orders && recentActivity.data.recent_orders.length > 0) {
                recentActivity.data.recent_orders.slice(0, 3).forEach(order => {
                    notifications.push({
                        id: `order-${order.id}`,
                        type: 'order',
                        icon: 'fa-shopping-cart',
                        text: `طلب جديد #${order.id} - ${order.total ? order.total.toFixed(2) : '0.00'} ر.س`,
                        time: getTimeAgo(order.created_at),
                        unread: true
                    });
                });
            }

            // Add notifications for new articles
            if (recentActivity.data.recent_articles && recentActivity.data.recent_articles.length > 0) {
                recentActivity.data.recent_articles.slice(0, 2).forEach(article => {
                    notifications.push({
                        id: `article-${article.id}`,
                        type: 'article',
                        icon: 'fa-newspaper',
                        text: `مقال جديد: ${article.title}`,
                        time: getTimeAgo(article.created_at),
                        unread: true
                    });
                });
            }

            renderNotifications();
        }
    } catch (error) {
        console.error('Error loading notifications:', error);
        list.innerHTML = `
            <div class="empty-notifications">
                <i class="fas fa-bell-slash"></i>
                <p>حدث خطأ في تحميل الإشعارات</p>
            </div>
        `;
    }
}

function renderNotifications() {
    const list = document.getElementById('notificationsList');
    const badge = document.querySelector('#notificationsBtn .badge');

    if (notifications.length === 0) {
        list.innerHTML = `
            <div class="empty-notifications">
                <i class="fas fa-bell"></i>
                <p>لا توجد إشعارات جديدة</p>
            </div>
        `;
        badge.textContent = '0';
        badge.style.display = 'none';
        return;
    }

    const unreadCount = notifications.filter(n => n.unread).length;
    badge.textContent = unreadCount;
    badge.style.display = unreadCount > 0 ? 'flex' : 'none';

    list.innerHTML = notifications.map(notif => `
        <div class="notification-item ${notif.unread ? 'unread' : ''}" onclick="markAsRead('${notif.id}')">
            <i class="fas ${notif.icon} notification-icon"></i>
            <div class="notification-content">
                <p class="notification-text">${notif.text}</p>
                <span class="notification-time">${notif.time}</span>
            </div>
        </div>
    `).join('');
}

function markAsRead(id) {
    const notification = notifications.find(n => n.id === id);
    if (notification) {
        notification.unread = false;
        renderNotifications();
    }
}

function markAllAsRead() {
    notifications.forEach(n => n.unread = false);
    renderNotifications();
    showToast('تم تحديد جميع الإشعارات كمقروءة', 'success');
}

function getTimeAgo(dateString) {
    if (!dateString) return 'الآن';

    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'الآن';
    if (diffMins < 60) return `منذ ${diffMins} دقيقة`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `منذ ${diffHours} ساعة`;

    const diffDays = Math.floor(diffHours / 24);
    return `منذ ${diffDays} يوم`;
}

// Auto-refresh notifications every 30 seconds
function startNotificationPolling() {
    if (notificationCheckInterval) {
        clearInterval(notificationCheckInterval);
    }

    notificationCheckInterval = setInterval(() => {
        if (currentUser && authToken) {
            loadNotifications();
        }
    }, 30000); // 30 seconds
}

// Start polling when user logs in
if (currentUser && authToken) {
    startNotificationPolling();
}


// ==================== المنشآت (Facilities) ====================

async function loadFacilities() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = '<div class="loading"><div class="spinner"></div>جاري التحميل...</div>';

    try {
        const response = await apiRequest('/facilities/');

        if (response.success) {
            renderFacilities(response.facilities);
        } else {
            contentArea.innerHTML = '<div class="alert alert-error">فشل في تحميل المنشآت</div>';
        }
    } catch (error) {
        contentArea.innerHTML = '<div class="alert alert-error">حدث خطأ في تحميل البيانات</div>';
    }
}

function renderFacilities(facilities) {
    const contentArea = document.getElementById('contentArea');

    contentArea.innerHTML = `
        <div class="page-header">
            <div>
                <h1>إدارة المنشآت</h1>
                <p>إدارة الفنادق، المستشفيات، والمراكز التجارية</p>
            </div>
            <button class="btn btn-primary" onclick="openFacilityModal()">
                <i class="fas fa-plus"></i> إضافة منشأة جديدة
            </button>
        </div>
        
        <div class="filters-row">
            <input type="text" id="facilitySearch" placeholder="بحث في المنشآت..." class="search-input">
            <select id="facilityTypeFilter" class="filter-select">
                <option value="">جميع الأنواع</option>
                <option value="hotel">فنادق</option>
                <option value="hospital">مستشفيات</option>
                <option value="mall">مراكز تجارية</option>
                <option value="resort">منتجعات</option>
                <option value="university">جامعات</option>
                <option value="airport">مطارات</option>
            </select>
            <select id="facilityStatusFilter" class="filter-select">
                <option value="">جميع الحالات</option>
                <option value="active">نشط</option>
                <option value="inactive">غير نشط</option>
                <option value="pending">قيد المراجعة</option>
            </select>
        </div>
        
        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>الاسم</th>
                        <th>النوع</th>
                        <th>المدينة</th>
                        <th>الفروع</th>
                        <th>الباقة</th>
                        <th>الحالة</th>
                        <th>الإجراءات</th>
                    </tr>
                </thead>
                <tbody id="facilitiesTableBody">
                    ${facilities.map(f => `
                        <tr>
                            <td>
                                <div class="facility-info">
                                    <strong>${f.name}</strong>
                                    <small>${f.email || '-'}</small>
                                </div>
                            </td>
                            <td><span class="badge badge-info">${getFacilityTypeLabel(f.facility_type)}</span></td>
                            <td>${f.city || '-'}</td>
                            <td><span class="badge">${f.branches_count}</span></td>
                            <td><span class="badge badge-${f.subscription_plan === 'enterprise' ? 'success' : 'primary'}">${getSubscriptionLabel(f.subscription_plan)}</span></td>
                            <td><span class="status-badge status-${f.status}">${getStatusLabel(f.status)}</span></td>
                            <td>
                                <button class="icon-btn" onclick="viewFacility(${f.id})" title="عرض">
                                    <i class="fas fa-eye"></i>
                                </button>
                                <button class="icon-btn" onclick="editFacility(${f.id})" title="تعديل">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="icon-btn" onclick="deleteFacility(${f.id})" title="حذف">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        
        <!-- Modal -->
        <div class="modal" id="facilityModal">
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h2 id="facilityModalTitle">إضافة منشأة جديدة</h2>
                    <button class="close-modal" onclick="closeFacilityModal()">&times;</button>
                </div>
                <form id="facilityForm">
                    <input type="hidden" id="facilityId">
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>الاسم بالعربية*</label>
                            <input type="text" id="facilityName" required>
                        </div>
                        <div class="form-group">
                            <label>الاسم بالإنجليزية</label>
                            <input type="text" id="facilityNameEn">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>نوع المنشأة*</label>
                            <select id="facilityType" required>
                                <option value="">اختر النوع</option>
                                <option value="hotel">فندق</option>
                                <option value="hospital">مستشفى</option>
                                <option value="mall">مركز تجاري</option>
                                <option value="resort">منتجع</option>
                                <option value="university">جامعة</option>
                                <option value="airport">مطار</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>الباقة</label>
                            <select id="facilityPlan">
                                <option value="basic">الأساسية</option>
                                <option value="professional">الاحترافية</option>
                                <option value="enterprise">المؤسسات</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>اسم المسؤول</label>
                            <input type="text" id="facilityContact">
                        </div>
                        <div class="form-group">
                            <label>البريد الإلكتروني</label>
                            <input type="email" id="facilityEmail">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>الهاتف</label>
                            <input type="tel" id="facilityPhone">
                        </div>
                        <div class="form-group">
                            <label>الجوال</label>
                            <input type="tel" id="facilityMobile">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>المدينة</label>
                            <input type="text" id="facilityCity">
                        </div>
                        <div class="form-group">
                            <label>الحي</label>
                            <input type="text" id="facilityDistrict">
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label>الشارع</label>
                        <input type="text" id="facilityStreet">
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>السجل التجاري</label>
                            <input type="text" id="facilityCommercial">
                        </div>
                        <div class="form-group">
                            <label>الرقم الضريبي</label>
                            <input type="text" id="facilityTax">
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label>ملاحظات</label>
                        <textarea id="facilityNotes" rows="3"></textarea>
                    </div>
                    
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="closeFacilityModal()">إلغاء</button>
                        <button type="submit" class="btn btn-primary">حفظ</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    // Event listeners
    document.getElementById('facilitySearch').addEventListener('input', filterFacilities);
    document.getElementById('facilityTypeFilter').addEventListener('change', filterFacilities);
    document.getElementById('facilityStatusFilter').addEventListener('change', filterFacilities);
    document.getElementById('facilityForm').addEventListener('submit', saveFacility);
}

function getFacilityTypeLabel(type) {
    const types = {
        'hotel': 'فندق',
        'hospital': 'مستشفى',
        'mall': 'مركز تجاري',
        'resort': 'منتجع',
        'university': 'جامعة',
        'airport': 'مطار'
    };
    return types[type] || type;
}

function getSubscriptionLabel(plan) {
    const plans = {
        'basic': 'الأساسية',
        'professional': 'الاحترافية',
        'enterprise': 'المؤسسات'
    };
    return plans[plan] || plan;
}

function getStatusLabel(status) {
    const statuses = {
        'active': 'نشط',
        'inactive': 'غير نشط',
        'pending': 'قيد المراجعة'
    };
    return statuses[status] || status;
}

function openFacilityModal(facilityId = null) {
    document.getElementById('facilityModal').style.display = 'flex';
    document.getElementById('facilityForm').reset();

    if (facilityId) {
        document.getElementById('facilityModalTitle').textContent = 'تعديل منشأة';
        loadFacilityData(facilityId);
    } else {
        document.getElementById('facilityModalTitle').textContent = 'إضافة منشأة جديدة';
        document.getElementById('facilityId').value = '';
    }
}

function closeFacilityModal() {
    document.getElementById('facilityModal').style.display = 'none';
}

async function loadFacilityData(id) {
    try {
        const response = await apiRequest(`/facilities/${id}`);
        if (response.success) {
            const f = response.facility;
            document.getElementById('facilityId').value = f.id;
            document.getElementById('facilityName').value = f.name;
            document.getElementById('facilityNameEn').value = f.name_en || '';
            document.getElementById('facilityType').value = f.facility_type;
            document.getElementById('facilityPlan').value = f.subscription_plan;
            document.getElementById('facilityContact').value = f.contact_person || '';
            document.getElementById('facilityEmail').value = f.email || '';
            document.getElementById('facilityPhone').value = f.phone || '';
            document.getElementById('facilityMobile').value = f.mobile || '';
            document.getElementById('facilityCity').value = f.city || '';
            document.getElementById('facilityDistrict').value = f.district || '';
            document.getElementById('facilityStreet').value = f.street || '';
            document.getElementById('facilityCommercial').value = f.commercial_registration || '';
            document.getElementById('facilityTax').value = f.tax_number || '';
            document.getElementById('facilityNotes').value = f.notes || '';
        }
    } catch (error) {
        showToast('فشل في تحميل بيانات المنشأة', 'error');
    }
}

async function saveFacility(e) {
    e.preventDefault();

    const facilityId = document.getElementById('facilityId').value;
    const data = {
        name: document.getElementById('facilityName').value,
        name_en: document.getElementById('facilityNameEn').value,
        facility_type: document.getElementById('facilityType').value,
        subscription_plan: document.getElementById('facilityPlan').value,
        contact_person: document.getElementById('facilityContact').value,
        email: document.getElementById('facilityEmail').value,
        phone: document.getElementById('facilityPhone').value,
        mobile: document.getElementById('facilityMobile').value,
        city: document.getElementById('facilityCity').value,
        district: document.getElementById('facilityDistrict').value,
        street: document.getElementById('facilityStreet').value,
        commercial_registration: document.getElementById('facilityCommercial').value,
        tax_number: document.getElementById('facilityTax').value,
        notes: document.getElementById('facilityNotes').value,
        status: 'active'
    };

    try {
        const method = facilityId ? 'PUT' : 'POST';
        const url = facilityId ? `/facilities/${facilityId}` : '/facilities/';

        const response = await apiRequest(url, method, data);

        if (response.success) {
            showToast(response.message, 'success');
            closeFacilityModal();
            loadFacilities();
        } else {
            showToast(response.message, 'error');
        }
    } catch (error) {
        showToast('حدث خطأ أثناء الحفظ', 'error');
    }
}

function editFacility(id) {
    openFacilityModal(id);
}

async function deleteFacility(id) {
    if (!confirm('هل أنت متأكد من حذف هذه المنشأة؟')) return;

    try {
        const response = await apiRequest(`/facilities/${id}`, 'DELETE');
        if (response.success) {
            showToast(response.message, 'success');
            loadFacilities();
        } else {
            showToast(response.message, 'error');
        }
    } catch (error) {
        showToast('حدث خطأ أثناء الحذف', 'error');
    }
}

function filterFacilities() {
    const search = document.getElementById('facilitySearch').value.toLowerCase();
    const typeFilter = document.getElementById('facilityTypeFilter').value;
    const statusFilter = document.getElementById('facilityStatusFilter').value;

    const rows = document.querySelectorAll('#facilitiesTableBody tr');
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        const type = row.querySelector('.badge-info')?.textContent || '';
        const status = row.querySelector('.status-badge')?.className.split('status-')[1] || '';

        const matchesSearch = text.includes(search);
        const matchesType = !typeFilter || type.includes(getFacilityTypeLabel(typeFilter));
        const matchesStatus = !statusFilter || status === statusFilter;

        row.style.display = (matchesSearch && matchesType && matchesStatus) ? '' : 'none';
    });
}


// ==================== الموردين (Suppliers) ====================

async function loadSuppliers() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = '<div class="loading"><div class="spinner"></div>جاري التحميل...</div>';

    try {
        const response = await apiRequest('/suppliers/');

        if (response.success) {
            renderSuppliers(response.suppliers);
        } else {
            contentArea.innerHTML = '<div class="alert alert-error">فشل في تحميل الموردين</div>';
        }
    } catch (error) {
        contentArea.innerHTML = '<div class="alert alert-error">حدث خطأ في تحميل البيانات</div>';
    }
}

function renderSuppliers(suppliers) {
    const contentArea = document.getElementById('contentArea');

    contentArea.innerHTML = `
        <div class="page-header">
            <div>
                <h1>إدارة الموردين</h1>
                <p>إدارة موردي مستلزمات النظافة والعناية</p>
            </div>
            <button class="btn btn-primary" onclick="openSupplierModal()">
                <i class="fas fa-plus"></i> إضافة مورد جديد
            </button>
        </div>
        
        <div class="filters-row">
            <input type="text" id="supplierSearch" placeholder="بحث في الموردين..." class="search-input">
            <select id="supplierCategoryFilter" class="filter-select">
                <option value="">جميع الفئات</option>
                <option value="cleaning_supplies">مستلزمات نظافة</option>
                <option value="personal_care">عناية شخصية</option>
                <option value="paper_products">ورقيات</option>
                <option value="disinfectants">معقمات</option>
            </select>
            <select id="supplierStatusFilter" class="filter-select">
                <option value="">جميع الحالات</option>
                <option value="pending">قيد المراجعة</option>
                <option value="verified">موثق</option>
                <option value="active">نشط</option>
                <option value="suspended">موقوف</option>
            </select>
        </div>
        
        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>الاسم</th>
                        <th>الفئة</th>
                        <th>المدينة</th>
                        <th>التقييم</th>
                        <th>الحالة</th>
                        <th>التوثيق</th>
                        <th>الإجراءات</th>
                    </tr>
                </thead>
                <tbody id="suppliersTableBody">
                    ${suppliers.map(s => `
                        <tr>
                            <td>
                                <div class="supplier-info">
                                    <strong>${s.name}</strong>
                                    <small>${s.email || '-'}</small>
                                </div>
                            </td>
                            <td><span class="badge badge-info">${getSupplierCategoryLabel(s.category)}</span></td>
                            <td>${s.city || '-'}</td>
                            <td>
                                <div class="rating">
                                    ${'⭐'.repeat(Math.round(s.rating))}
                                    <small>(${s.rating.toFixed(1)})</small>
                                </div>
                            </td>
                            <td><span class="status-badge status-${s.status}">${getStatusLabel(s.status)}</span></td>
                            <td>
                                ${s.is_verified
            ? '<span class="badge badge-success"><i class="fas fa-check-circle"></i> موثق</span>'
            : '<span class="badge badge-warning">غير موثق</span>'}
                            </td>
                            <td>
                                ${!s.is_verified ? `<button class="icon-btn" onclick="verifySupplier(${s.id})" title="توثيق">
                                    <i class="fas fa-check"></i>
                                </button>` : ''}
                                <button class="icon-btn" onclick="viewSupplier(${s.id})" title="عرض">
                                    <i class="fas fa-eye"></i>
                                </button>
                                <button class="icon-btn" onclick="editSupplier(${s.id})" title="تعديل">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="icon-btn" onclick="deleteSupplier(${s.id})" title="حذف">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        
        <!-- Modal -->
        <div class="modal" id="supplierModal">
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h2 id="supplierModalTitle">إضافة مورد جديد</h2>
                    <button class="close-modal" onclick="closeSupplierModal()">&times;</button>
                </div>
                <form id="supplierForm">
                    <input type="hidden" id="supplierId">
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>الاسم بالعربية*</label>
                            <input type="text" id="supplierName" required>
                        </div>
                        <div class="form-group">
                            <label>الاسم بالإنجليزية</label>
                            <input type="text" id="supplierNameEn">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>الفئة*</label>
                            <select id="supplierCategory" required>
                                <option value="">اختر الفئة</option>
                                <option value="cleaning_supplies">مستلزمات نظافة</option>
                                <option value="personal_care">عناية شخصية</option>
                                <option value="paper_products">ورقيات</option>
                                <option value="disinfectants">معقمات</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>شروط الدفع</label>
                            <select id="supplierPayment">
                                <option value="cash">نقدي</option>
                                <option value="30days">30 يوم</option>
                                <option value="60days">60 يوم</option>
                                <option value="90days">90 يوم</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>اسم المسؤول</label>
                            <input type="text" id="supplierContact">
                        </div>
                        <div class="form-group">
                            <label>البريد الإلكتروني</label>
                            <input type="email" id="supplierEmail">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>الهاتف</label>
                            <input type="tel" id="supplierPhone">
                        </div>
                        <div class="form-group">
                            <label>الجوال</label>
                            <input type="tel" id="supplierMobile">
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label>الموقع الإلكتروني</label>
                        <input type="url" id="supplierWebsite">
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>المدينة</label>
                            <input type="text" id="supplierCity">
                        </div>
                        <div class="form-group">
                            <label>الحي</label>
                            <input type="text" id="supplierDistrict">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>السجل التجاري</label>
                            <input type="text" id="supplierCommercial">
                        </div>
                        <div class="form-group">
                            <label>الرقم الضريبي</label>
                            <input type="text" id="supplierTax">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>وقت التوصيل</label>
                            <input type="text" id="supplierDeliveryTime" placeholder="مثال: 24-48 ساعة">
                        </div>
                        <div class="form-group">
                            <label>الحد الأدنى للطلب (ريال)</label>
                            <input type="number" id="supplierMinOrder" min="0" value="0">
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label>ملاحظات</label>
                        <textarea id="supplierNotes" rows="3"></textarea>
                    </div>
                    
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="closeSupplierModal()">إلغاء</button>
                        <button type="submit" class="btn btn-primary">حفظ</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    // Event listeners
    document.getElementById('supplierSearch').addEventListener('input', filterSuppliers);
    document.getElementById('supplierCategoryFilter').addEventListener('change', filterSuppliers);
    document.getElementById('supplierStatusFilter').addEventListener('change', filterSuppliers);
    document.getElementById('supplierForm').addEventListener('submit', saveSupplier);
}

function getSupplierCategoryLabel(category) {
    const categories = {
        'cleaning_supplies': 'مستلزمات نظافة',
        'personal_care': 'عناية شخصية',
        'paper_products': 'ورقيات',
        'disinfectants': 'معقمات'
    };
    return categories[category] || category || 'غير محدد';
}

function openSupplierModal(supplierId = null) {
    document.getElementById('supplierModal').style.display = 'flex';
    document.getElementById('supplierForm').reset();

    if (supplierId) {
        document.getElementById('supplierModalTitle').textContent = 'تعديل مورد';
        loadSupplierData(supplierId);
    } else {
        document.getElementById('supplierModalTitle').textContent = 'إضافة مورد جديد';
        document.getElementById('supplierId').value = '';
    }
}

function closeSupplierModal() {
    document.getElementById('supplierModal').style.display = 'none';
}

async function loadSupplierData(id) {
    try {
        const response = await apiRequest(`/suppliers/${id}`);
        if (response.success) {
            const s = response.supplier;
            document.getElementById('supplierId').value = s.id;
            document.getElementById('supplierName').value = s.name;
            document.getElementById('supplierNameEn').value = s.name_en || '';
            document.getElementById('supplierCategory').value = s.category || '';
            document.getElementById('supplierPayment').value = s.payment_terms || 'cash';
            document.getElementById('supplierContact').value = s.contact_person || '';
            document.getElementById('supplierEmail').value = s.email || '';
            document.getElementById('supplierPhone').value = s.phone || '';
            document.getElementById('supplierMobile').value = s.mobile || '';
            document.getElementById('supplierWebsite').value = s.website || '';
            document.getElementById('supplierCity').value = s.city || '';
            document.getElementById('supplierDistrict').value = s.district || '';
            document.getElementById('supplierCommercial').value = s.commercial_registration || '';
            document.getElementById('supplierTax').value = s.tax_number || '';
            document.getElementById('supplierDeliveryTime').value = s.delivery_time || '';
            document.getElementById('supplierMinOrder').value = s.min_order_amount || 0;
            document.getElementById('supplierNotes').value = s.notes || '';
        }
    } catch (error) {
        showToast('فشل في تحميل بيانات المورد', 'error');
    }
}

async function saveSupplier(e) {
    e.preventDefault();

    const supplierId = document.getElementById('supplierId').value;
    const data = {
        name: document.getElementById('supplierName').value,
        name_en: document.getElementById('supplierNameEn').value,
        category: document.getElementById('supplierCategory').value,
        payment_terms: document.getElementById('supplierPayment').value,
        contact_person: document.getElementById('supplierContact').value,
        email: document.getElementById('supplierEmail').value,
        phone: document.getElementById('supplierPhone').value,
        mobile: document.getElementById('supplierMobile').value,
        website: document.getElementById('supplierWebsite').value,
        city: document.getElementById('supplierCity').value,
        district: document.getElementById('supplierDistrict').value,
        commercial_registration: document.getElementById('supplierCommercial').value,
        tax_number: document.getElementById('supplierTax').value,
        delivery_time: document.getElementById('supplierDeliveryTime').value,
        min_order_amount: parseFloat(document.getElementById('supplierMinOrder').value) || 0,
        notes: document.getElementById('supplierNotes').value,
        status: 'pending'
    };

    try {
        const method = supplierId ? 'PUT' : 'POST';
        const url = supplierId ? `/suppliers/${supplierId}` : '/suppliers/';

        const response = await apiRequest(url, method, data);

        if (response.success) {
            showToast(response.message, 'success');
            closeSupplierModal();
            loadSuppliers();
        } else {
            showToast(response.message, 'error');
        }
    } catch (error) {
        showToast('حدث خطأ أثناء الحفظ', 'error');
    }
}

function editSupplier(id) {
    openSupplierModal(id);
}

async function deleteSupplier(id) {
    if (!confirm('هل أنت متأكد من حذف هذا المورد؟')) return;

    try {
        const response = await apiRequest(`/suppliers/${id}`, 'DELETE');
        if (response.success) {
            showToast(response.message, 'success');
            loadSuppliers();
        } else {
            showToast(response.message, 'error');
        }
    } catch (error) {
        showToast('حدث خطأ أثناء الحذف', 'error');
    }
}

async function verifySupplier(id) {
    if (!confirm('هل أنت متأكد من توثيق هذا المورد؟')) return;

    try {
        const response = await apiRequest(`/suppliers/${id}/verify`, 'POST');
        if (response.success) {
            showToast('تم توثيق المورد بنجاح', 'success');
            loadSuppliers();
        } else {
            showToast(response.message, 'error');
        }
    } catch (error) {
        showToast('حدث خطأ أثناء التوثيق', 'error');
    }
}

function filterSuppliers() {
    const search = document.getElementById('supplierSearch').value.toLowerCase();
    const categoryFilter = document.getElementById('supplierCategoryFilter').value;
    const statusFilter = document.getElementById('supplierStatusFilter').value;

    const rows = document.querySelectorAll('#suppliersTableBody tr');
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        const badges = row.querySelectorAll('.badge-info');
        const category = badges.length > 0 ? badges[0].textContent : '';
        const status = row.querySelector('.status-badge')?.className.split('status-')[1] || '';

        const matchesSearch = text.includes(search);
        const matchesCategory = !categoryFilter || category.includes(getSupplierCategoryLabel(categoryFilter));
        const matchesStatus = !statusFilter || status === statusFilter;

        row.style.display = (matchesSearch && matchesCategory && matchesStatus) ? '' : 'none';
    });
}


// ==================== التقارير (Reports) ====================

async function loadReports() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = '<div class="loading"><div class="spinner"></div>جاري التحميل...</div>';

    try {
        const [overview, trends, performance] = await Promise.all([
            apiRequest('/analytics/overview'),
            apiRequest('/analytics/trends?days=30'),
            apiRequest('/analytics/suppliers/performance')
        ]);

        if (overview.success) {
            renderReports(overview.data, trends.data, performance.data);
        } else {
            contentArea.innerHTML = '<div class="alert alert-error">فشل في تحميل التقارير</div>';
        }
    } catch (error) {
        contentArea.innerHTML = '<div class="alert alert-error">حدث خطأ في تحميل البيانات</div>';
    }
}

function renderReports(overview, trends, performance) {
    const contentArea = document.getElementById('contentArea');

    contentArea.innerHTML = `
        <div class="page-header">
            <div>
                <h1>📈 التقارير والتحليلات</h1>
                <p>تقارير شاملة عن أداء النظام</p>
            </div>
            <div class="header-actions">
                <button class="btn btn-secondary" onclick="exportReportPDF()">
                    <i class="fas fa-file-pdf"></i> تصدير PDF
                </button>
                <button class="btn btn-success" onclick="exportReportExcel()">
                    <i class="fas fa-file-excel"></i> تصدير Excel
                </button>
            </div>
        </div>
        
        <!-- Summary Cards -->
        <div class="report-summary">
            <div class="summary-card">
                <h3>نظرة عامة</h3>
                <div class="summary-stats">
                    <div class="summary-item">
                        <span class="summary-label">المنشآت النشطة</span>
                        <span class="summary-value">${overview.facilities.active}</span>
                    </div>
                    <div class="summary-item">
                        <span class="summary-label">الموردين الموثقين</span>
                        <span class="summary-value">${overview.suppliers.verified}</span>
                    </div>
                    <div class="summary-item">
                        <span class="summary-label">معدل إتمام الطلبات</span>
                        <span class="summary-value">${overview.orders.completion_rate}%</span>
                    </div>
                    <div class="summary-item">
                        <span class="summary-label">متوسط التقييمات</span>
                        <span class="summary-value">${overview.reviews.average} ⭐</span>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Trends Charts -->
        <div class="charts-row">
            <div class="chart-card">
                <div class="chart-header">
                    <h3>اتجاه المنشآت (آخر 30 يوم)</h3>
                </div>
                <canvas id="facilitiesTrendChart"></canvas>
            </div>
            
            <div class="chart-card">
                <div class="chart-header">
                    <h3>اتجاه الموردين (آخر 30 يوم)</h3>
                </div>
                <canvas id="suppliersTrendChart"></canvas>
            </div>
        </div>
        
        <div class="charts-row">
            <div class="chart-card">
                <div class="chart-header">
                    <h3>اتجاه الطلبات (آخر 30 يوم)</h3>
                </div>
                <canvas id="ordersTrendChart"></canvas>
            </div>
            
            <div class="chart-card">
                <div class="chart-header">
                    <h3>اتجاه التقييمات (آخر 30 يوم)</h3>
                </div>
                <canvas id="reviewsTrendChart"></canvas>
            </div>
        </div>
        
        <!-- Performance Tables -->
        <div class="report-tables">
            <div class="report-table-card">
                <h3><i class="fas fa-trophy"></i> أفضل 10 موردين</h3>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>الاسم</th>
                            <th>الفئة</th>
                            <th>المدينة</th>
                            <th>التقييم</th>
                            <th>عدد التقييمات</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${performance.top_suppliers.map((s, index) => `
                            <tr>
                                <td><strong>${index + 1}</strong></td>
                                <td>${s.name}</td>
                                <td><span class="badge badge-info">${getSupplierCategoryLabel(s.category)}</span></td>
                                <td>${s.city || '-'}</td>
                                <td>${s.rating.toFixed(1)} ⭐</td>
                                <td>${s.reviews}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            
            ${performance.low_rated && performance.low_rated.length > 0 ? `
            <div class="report-table-card">
                <h3><i class="fas fa-exclamation-triangle"></i> موردين يحتاجون تحسين</h3>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>الاسم</th>
                            <th>التقييم</th>
                            <th>عدد التقييمات</th>
                            <th>الإجراء</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${performance.low_rated.map(s => `
                            <tr>
                                <td>${s.name}</td>
                                <td><span class="badge badge-warning">${s.rating.toFixed(1)} ⭐</span></td>
                                <td>${s.reviews}</td>
                                <td>
                                    <button class="btn btn-sm btn-secondary" onclick="viewSupplier(${s.id})">
                                        <i class="fas fa-eye"></i> عرض
                                    </button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            ` : ''}
            
            <div class="report-table-card">
                <h3><i class="fas fa-map-marker-alt"></i> توزيع الموردين حسب المدينة</h3>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>المدينة</th>
                            <th>عدد الموردين</th>
                            <th>متوسط التقييم</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${performance.by_city.map(c => `
                            <tr>
                                <td><strong>${c.city}</strong></td>
                                <td>${c.count}</td>
                                <td>${c.avg_rating.toFixed(1)} ⭐</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;

    // Render trends charts
    setTimeout(() => {
        if (trends.facilities && trends.facilities.length > 0) {
            renderTrendChart('facilitiesTrendChart', trends.facilities, 'المنشآت', '#667eea');
        }
        if (trends.suppliers && trends.suppliers.length > 0) {
            renderTrendChart('suppliersTrendChart', trends.suppliers, 'الموردين', '#f093fb');
        }
        if (trends.orders && trends.orders.length > 0) {
            renderOrdersTrendChart('ordersTrendChart', trends.orders);
        }
        if (trends.reviews && trends.reviews.length > 0) {
            renderReviewsTrendChart('reviewsTrendChart', trends.reviews);
        }
    }, 100);
}

function renderTrendChart(canvasId, data, label, color) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.map(d => new Date(d.date).toLocaleDateString('ar-SA')),
            datasets: [{
                label: label,
                data: data.map(d => d.count),
                borderColor: color,
                backgroundColor: color + '30',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
}

function renderOrdersTrendChart(canvasId, data) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.map(d => new Date(d.date).toLocaleDateString('ar-SA')),
            datasets: [
                {
                    label: 'عدد الطلبات',
                    data: data.map(d => d.count),
                    borderColor: '#4facfe',
                    backgroundColor: '#4facfe30',
                    fill: true,
                    yAxisID: 'y',
                    tension: 0.4
                },
                {
                    label: 'المبيعات (ريال)',
                    data: data.map(d => d.revenue),
                    borderColor: '#43e97b',
                    backgroundColor: '#43e97b30',
                    fill: true,
                    yAxisID: 'y1',
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    beginAtZero: true
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    beginAtZero: true,
                    grid: {
                        drawOnChartArea: false
                    }
                }
            }
        }
    });
}

function renderReviewsTrendChart(canvasId, data) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.map(d => new Date(d.date).toLocaleDateString('ar-SA')),
            datasets: [
                {
                    label: 'عدد التقييمات',
                    data: data.map(d => d.count),
                    borderColor: '#fa709a',
                    backgroundColor: '#fa709a30',
                    fill: true,
                    yAxisID: 'y',
                    tension: 0.4
                },
                {
                    label: 'متوسط التقييم',
                    data: data.map(d => d.avg_rating),
                    borderColor: '#fee140',
                    backgroundColor: '#fee14030',
                    fill: true,
                    yAxisID: 'y1',
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    beginAtZero: true
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    min: 0,
                    max: 5,
                    grid: {
                        drawOnChartArea: false
                    }
                }
            }
        }
    });
}

function exportReportPDF() {
    showToast('جاري تحضير التقرير...', 'info');
    // TODO: Implement PDF export using jsPDF or server-side
    setTimeout(() => {
        showToast('ميزة تصدير PDF قيد التطوير', 'warning');
    }, 1000);
}

function exportReportExcel() {
    showToast('جاري تحضير ملف Excel...', 'info');
    // TODO: Implement Excel export using SheetJS or server-side
    setTimeout(() => {
        showToast('ميزة تصدير Excel قيد التطوير', 'warning');
    }, 1000);
}

function viewSupplier(id) {
    navigateTo('suppliers');
    // TODO: Scroll to and highlight supplier
}


