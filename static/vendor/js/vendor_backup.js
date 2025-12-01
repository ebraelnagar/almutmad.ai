// ===================================
// تطبيق لوحة تحكم الموردين - المعتمد الرقمي
// إصدار محسّن واحترافي
// ===================================

const API_BASE_URL = 'http://127.0.0.1:5002/api';
let currentUser = null;
let currentSupplier = null;
let authToken = localStorage.getItem('vendorToken');

function checkAuth() {
    if (!authToken) {
        showLoginModal();
    } else {
        loadUserData();
    }
}

function initializeEventListeners() {
    // Sidebar navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            const page = this.dataset.page;
            if (page) {
                navigateToPage(page);
            }
        });
    });

    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    
    // Toggle sidebar
    const toggleBtn = document.getElementById('toggleSidebar');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', toggleSidebar);
    }
}

async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            // API returns: data.data.access_token
            authToken = data.data.access_token;
            localStorage.setItem('vendorToken', authToken);
            currentUser = data.data.user;
            hideLoginModal();
            loadUserData();
        } else {
            showAlert('loginAlert', data.message || 'فشل تسجيل الدخول', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showAlert('loginAlert', 'حدث خطأ في الاتصال', 'error');
    }
}

async function loadUserData() {
    try {
        // If we already have user data from login, use it
        if (currentUser) {
            const userName = document.getElementById('userName');
            if (userName) {
                userName.textContent = currentUser.full_name || currentUser.username || 'المورد';
            }
            loadDashboard();
            return;
        }
        
        // Otherwise fetch from API
        const response = await apiRequest('/auth/me');
        if (response && response.data) {
            currentUser = response.data.user;
            currentSupplier = response.data.supplier;
            
            const userName = document.getElementById('userName');
            if (userName) {
                userName.textContent = currentUser?.full_name || currentUser?.username || 'المورد';
            }
            
            loadDashboard();
        }
    } catch (error) {
        console.error('Error loading user data:', error);
        handleLogout();
    }
}

function handleLogout() {
    localStorage.removeItem('vendorToken');
    authToken = null;
    currentUser = null;
    currentSupplier = null;
    showLoginModal();
}

// ===================================
// التنقل بين الصفحات
// ===================================

function navigateToPage(page) {
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.dataset.page === page) {
            item.classList.add('active');
        }
    });
    
    // Load page content
    switch(page) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'products':
            loadProductsPage();
            break;
        case 'orders':
            loadOrdersPage();
            break;
        case 'profile':
            loadProfilePage();
            break;
        case 'settings':
            loadSettingsPage();
            break;
    }
}

// ===================================
// لوحة المعلومات
// ===================================

async function loadDashboard() {
    try {
        // Mock stats - استبدل هذا بـ API حقيقي
        const stats = {
            totalOrders: 127,
            newOrders: 12,
            totalRevenue: 45670.50,
            totalProducts: 45,
            lowStockCount: 5,
            pendingOrders: 8
        };
        
        const content = `
            <div class="page-header">
                <h1><i class="fas fa-chart-line"></i> لوحة المعلومات</h1>
                <p class="text-muted">مرحباً ${currentSupplier?.name || currentUser?.username || 'المورد'}, هنا نظرة عامة على أعمالك</p>
            </div>
            
            <div class="stats-grid">
                <div class="stat-card primary">
                    <div class="stat-icon"><i class="fas fa-shopping-cart"></i></div>
                    <div class="stat-details">
                        <h3>${stats.totalOrders}</h3>
                        <p>إجمالي الطلبات</p>
                        <span class="stat-change positive">+${stats.newOrders} جديد</span>
                    </div>
                </div>
                
                <div class="stat-card success">
                    <div class="stat-icon"><i class="fas fa-dollar-sign"></i></div>
                    <div class="stat-details">
                        <h3>${stats.totalRevenue.toFixed(2)} ر.س</h3>
                        <p>إجمالي الإيرادات</p>
                        <span class="stat-change positive">+12% هذا الشهر</span>
                    </div>
                </div>
                
                <div class="stat-card warning">
                    <div class="stat-icon"><i class="fas fa-boxes"></i></div>
                    <div class="stat-details">
                        <h3>${stats.totalProducts}</h3>
                        <p>المنتجات النشطة</p>
                        <span class="stat-change">${stats.lowStockCount} مخزون منخفض</span>
                    </div>
                </div>
                
                <div class="stat-card info">
                    <div class="stat-icon"><i class="fas fa-clock"></i></div>
                    <div class="stat-details">
                        <h3>${stats.pendingOrders}</h3>
                        <p>طلبات قيد الانتظار</p>
                        <span class="stat-change negative">يحتاج معالجة</span>
                    </div>
                </div>
            </div>
            
            <div class="dashboard-grid">
                <div class="card">
                    <div class="card-header">
                        <h3><i class="fas fa-chart-bar"></i> الإيرادات الشهرية</h3>
                    </div>
                    <div class="card-body">
                        <canvas id="revenueChart" height="80"></canvas>
                    </div>
                </div>
                
                <div class="card">
                    <div class="card-header">
                        <h3><i class="fas fa-list"></i> الطلبات الأخيرة</h3>
                        <a href="#" onclick="navigateToPage('orders'); return false;" class="btn btn-sm btn-primary">عرض الكل</a>
                    </div>
                    <div class="card-body">
                        <div id="recentOrders">
                            <p class="text-center text-muted">لا توجد طلبات حالياً</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('contentArea').innerHTML = content;
        
        // Load chart
        setTimeout(() => {
            loadRevenueChart();
        }, 100);
        
    } catch (error) {
        console.error('Error loading dashboard:', error);
        showError('فشل تحميل لوحة المعلومات');
    }
}

function loadRevenueChart() {
    const canvas = document.getElementById('revenueChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    // Sample data
    const data = {
        labels: ['1', '5', '10', '15', '20', '25', '30'],
        datasets: [{
            label: 'الإيرادات (ر.س)',
            data: [1200, 1900, 3000, 5000, 4000, 6000, 7500],
            borderColor: '#00a651',
            backgroundColor: 'rgba(0, 166, 81, 0.1)',
            tension: 0.4,
            fill: true
        }]
    };
    
    new Chart(ctx, {
        type: 'line',
        data: data,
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
                    beginAtZero: true
                }
            }
        }
    });
}

// ===================================
// صفحة المنتجات
// ===================================

async function loadProductsPage() {
    const content = `
        <div class="page-header">
            <h1><i class="fas fa-boxes"></i> إدارة المنتجات</h1>
            <div class="header-actions">
                <button class="btn btn-success" onclick="openProductModal()">
                    <i class="fas fa-plus"></i> إضافة منتج جديد
                </button>
            </div>
        </div>
        
        <div class="card">
            <div class="card-body">
                <div class="empty-state">
                    <i class="fas fa-box-open"></i>
                    <h3>لا توجد منتجات</h3>
                    <p>ابدأ بإضافة منتجاتك الأولى</p>
                    <button class="btn btn-primary" onclick="openProductModal()">
                        <i class="fas fa-plus"></i> إضافة منتج
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('contentArea').innerHTML = content;
}

function openProductModal() {
    showNotification('جاري تطوير نافذة إضافة المنتج...', 'info');
}

// ===================================
// صفحة الطلبات
// ===================================

async function loadOrdersPage() {
    const content = `
        <div class="page-header">
            <h1><i class="fas fa-shopping-cart"></i> إدارة الطلبات</h1>
        </div>
        
        <div class="card">
            <div class="card-body">
                <div class="empty-state">
                    <i class="fas fa-shopping-cart"></i>
                    <h3>لا توجد طلبات</h3>
                    <p>لم تستلم أي طلبات بعد</p>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('contentArea').innerHTML = content;
}

// ===================================
// صفحة الملف الشخصي
// ===================================

async function loadProfilePage() {
    const supplier = currentSupplier || {};
    
    const content = `
        <div class="page-header">
            <h1><i class="fas fa-store"></i> ملف المورد</h1>
        </div>
        
        <div class="profile-grid">
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-building"></i> معلومات الشركة</h3>
                </div>
                <div class="card-body">
                    <div class="info-grid">
                        <div class="info-item">
                            <label>اسم الشركة</label>
                            <p>${supplier.name || 'غير محدد'}</p>
                        </div>
                        <div class="info-item">
                            <label>البريد الإلكتروني</label>
                            <p>${supplier.email || currentUser?.email || 'غير محدد'}</p>
                        </div>
                        <div class="info-item">
                            <label>رقم الجوال</label>
                            <p>${supplier.phone || 'غير محدد'}</p>
                        </div>
                        <div class="info-item">
                            <label>المدينة</label>
                            <p>${supplier.city || 'غير محدد'}</p>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-chart-pie"></i> إحصائيات الأداء</h3>
                </div>
                <div class="card-body">
                    <div class="stats-list">
                        <div class="stat-row">
                            <span>معدل الاستجابة</span>
                            <strong class="text-success">95%</strong>
                        </div>
                        <div class="stat-row">
                            <span>التقييم العام</span>
                            <strong class="text-warning">
                                <i class="fas fa-star"></i>
                                <i class="fas fa-star"></i>
                                <i class="fas fa-star"></i>
                                <i class="fas fa-star"></i>
                                <i class="far fa-star"></i>
                                4.2
                            </strong>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('contentArea').innerHTML = content;
}

// ===================================
// صفحة الإعدادات
// ===================================

async function loadSettingsPage() {
    const content = `
        <div class="page-header">
            <h1><i class="fas fa-cog"></i> الإعدادات</h1>
        </div>
        
        <div class="settings-grid">
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-user"></i> إعدادات الحساب</h3>
                </div>
                <div class="card-body">
                    <form class="settings-form">
                        <div class="form-group">
                            <label>اسم المستخدم</label>
                            <input type="text" class="form-control" value="${currentUser?.username || ''}" readonly>
                        </div>
                        <div class="form-group">
                            <label>البريد الإلكتروني</label>
                            <input type="email" class="form-control" value="${currentUser?.email || ''}">
                        </div>
                        <button type="submit" class="btn btn-primary">
                            <i class="fas fa-save"></i> حفظ التغييرات
                        </button>
                    </form>
                </div>
            </div>
            
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-bell"></i> الإشعارات</h3>
                </div>
                <div class="card-body">
                    <div class="settings-form">
                        <div class="setting-item">
                            <label class="switch">
                                <input type="checkbox" checked>
                                <span class="slider"></span>
                            </label>
                            <div class="setting-info">
                                <strong>طلبات جديدة</strong>
                                <small>تلقي إشعار عند استلام طلب جديد</small>
                            </div>
                        </div>
                        <div class="setting-item">
                            <label class="switch">
                                <input type="checkbox" checked>
                                <span class="slider"></span>
                            </label>
                            <div class="setting-info">
                                <strong>تنبيهات المخزون</strong>
                                <small>إشعار عند انخفاض المخزون</small>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('contentArea').innerHTML = content;
}

// ===================================
// وظائف مساعدة
// ===================================

async function apiRequest(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
        }
    };
    
    if (body) {
        options.body = JSON.stringify(body);
    }
    
    const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
    
    if (!response.ok) {
        if (response.status === 401) {
            handleLogout();
            throw new Error('Unauthorized');
        }
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
}

function showLoginModal() {
    const modal = document.getElementById('loginModal');
    if (modal) {
        modal.classList.add('show');
    }
}

function hideLoginModal() {
    const modal = document.getElementById('loginModal');
    if (modal) {
        modal.classList.remove('show');
    }
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
        sidebar.classList.toggle('collapsed');
    }
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

function showAlert(elementId, message, type) {
    const alert = document.getElementById(elementId);
    if (alert) {
        alert.className = `alert alert-${type}`;
        alert.textContent = message;
        alert.style.display = 'block';
    }
}

function showError(message) {
    document.getElementById('contentArea').innerHTML = `
        <div class="error-state">
            <i class="fas fa-exclamation-triangle"></i>
            <h3>حدث خطأ</h3>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="location.reload()">إعادة المحاولة</button>
        </div>
    `;
}
