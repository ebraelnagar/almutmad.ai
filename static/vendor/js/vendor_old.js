// API Configuration
const API_BASE_URL = 'http://127.0.0.1:5002/api';
let authToken = localStorage.getItem('vendorToken');
let currentUser = null;
let currentSupplier = null;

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
    document.getElementById('toggleSidebar').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('show');
    });
    
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            if (!item.id || item.id !== 'logoutBtn') {
                e.preventDefault();
                const page = item.dataset.page;
                if (page) {
                    navigateTo(page);
                    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
                    item.classList.add('active');
                }
            }
        });
    });
    
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    document.getElementById('productForm')?.addEventListener('submit', handleProductSubmit);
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
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (data.success && data.data.user.role === 'vendor') {
            authToken = data.data.access_token;
            localStorage.setItem('vendorToken', authToken);
            currentUser = data.data.user;
            hideLoginModal();
            await loadSupplierProfile();
            loadDashboard();
        } else {
            showAlert(alert, 'هذا الحساب غير مخصص للموردين', 'error');
        }
    } catch (error) {
        showAlert(alert, 'حدث خطأ في الاتصال', 'error');
    }
}

async function verifyToken() {
    try {
        const response = await apiRequest('/auth/me');
        if (response.success && response.user.role === 'vendor') {
            currentUser = response.user;
            document.getElementById('userName').textContent = currentUser.full_name || currentUser.username;
            await loadSupplierProfile();
            loadDashboard();
        } else {
            localStorage.removeItem('vendorToken');
            authToken = null;
            showLoginModal();
        }
    } catch (error) {
        localStorage.removeItem('vendorToken');
        authToken = null;
        showLoginModal();
    }
}

function handleLogout() {
    localStorage.removeItem('vendorToken');
    authToken = null;
    currentUser = null;
    currentSupplier = null;
    showLoginModal();
}

async function loadSupplierProfile() {
    try {
        const response = await apiRequest(`/suppliers/?user_id=${currentUser.id}`);
        if (response.success && response.suppliers.length > 0) {
            currentSupplier = response.suppliers[0];
        }
    } catch (error) {
        console.error('Error loading supplier profile:', error);
    }
}

// API Request Helper
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const currentToken = authToken || localStorage.getItem('vendorToken');
    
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
    switch(page) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'products':
            loadProducts();
            break;
        case 'orders':
            loadOrders();
            break;
        case 'profile':
            loadProfile();
            break;
        case 'settings':
            loadSettings();
            break;
    }
}

// Dashboard
async function loadDashboard() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = '<div class="loading"><div class="spinner"></div>جاري التحميل...</div>';
    
    try {
        // Load stats
        const productsResponse = await apiRequest('/products/');
        const ordersResponse = await apiRequest('/orders/');
        
        const totalProducts = productsResponse.products?.length || 0;
        const totalOrders = ordersResponse.orders?.filter(o => o.vendor_id === currentSupplier?.id).length || 0;
        const pendingOrders = ordersResponse.orders?.filter(o => o.vendor_id === currentSupplier?.id && o.status === 'pending').length || 0;
        const totalRevenue = ordersResponse.orders?.filter(o => o.vendor_id === currentSupplier?.id)
            .reduce((sum, order) => sum + (order.total_amount || 0), 0) || 0;
        
        contentArea.innerHTML = `
            <div class="page-header">
                <h1>لوحة المعلومات</h1>
                <p>مرحباً ${currentUser?.full_name || 'المورد'}</p>
            </div>
            
            <div class="stats-grid">
                <div class="stat-card">
                    <h3>إجمالي المنتجات</h3>
                    <div class="value">${totalProducts}</div>
                </div>
                <div class="stat-card">
                    <h3>إجمالي الطلبات</h3>
                    <div class="value">${totalOrders}</div>
                </div>
                <div class="stat-card">
                    <h3>طلبات قيد المراجعة</h3>
                    <div class="value">${pendingOrders}</div>
                </div>
                <div class="stat-card">
                    <h3>إجمالي الإيرادات</h3>
                    <div class="value">${totalRevenue.toFixed(2)} ر.س</div>
                </div>
            </div>
            
            <div class="table-container">
                <div class="table-header">
                    <h2>الطلبات الأخيرة</h2>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>رقم الطلب</th>
                            <th>العميل</th>
                            <th>المبلغ</th>
                            <th>الحالة</th>
                            <th>التاريخ</th>
                        </tr>
                    </thead>
                    <tbody id="recentOrdersTable">
                        <tr><td colspan="5" style="text-align:center;">لا توجد طلبات</td></tr>
                    </tbody>
                </table>
            </div>
        `;
    } catch (error) {
        contentArea.innerHTML = '<div class="alert alert-error">حدث خطأ في تحميل البيانات</div>';
    }
}

// Products
async function loadProducts() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = '<div class="loading"><div class="spinner"></div>جاري التحميل...</div>';
    
    try {
        const response = await apiRequest('/products/');
        
        contentArea.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>إدارة المنتجات</h1>
                    <p>إدارة كتالوج المنتجات الخاص بك</p>
                </div>
                <button class="btn btn-primary" onclick="openProductModal()">
                    <i class="fas fa-plus"></i> إضافة منتج
                </button>
            </div>
            
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>اسم المنتج</th>
                            <th>SKU</th>
                            <th>السعر</th>
                            <th>الكمية</th>
                            <th>الحالة</th>
                            <th>الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody id="productsTable"></tbody>
                </table>
            </div>
        `;
        
        renderProductsTable(response.products || []);
    } catch (error) {
        contentArea.innerHTML = '<div class="alert alert-error">حدث خطأ في تحميل المنتجات</div>';
    }
}

function renderProductsTable(products) {
    const tbody = document.getElementById('productsTable');
    
    if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">لا توجد منتجات</td></tr>';
        return;
    }
    
    tbody.innerHTML = products.map(product => `
        <tr>
            <td>${product.name}</td>
            <td>${product.sku || '-'}</td>
            <td>${product.price} ر.س</td>
            <td>${product.stock || 0}</td>
            <td><span class="status-badge status-active">${product.active ? 'نشط' : 'غير نشط'}</span></td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editProduct(${product.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteProduct(${product.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function openProductModal(productId = null) {
    const modal = document.getElementById('productModal');
    modal.classList.add('show');
    
    if (productId) {
        document.getElementById('productModalTitle').textContent = 'تعديل المنتج';
        // Load product data
    } else {
        document.getElementById('productModalTitle').textContent = 'إضافة منتج جديد';
        document.getElementById('productForm').reset();
    }
}

function closeProductModal() {
    document.getElementById('productModal').classList.remove('show');
}

async function handleProductSubmit(e) {
    e.preventDefault();
    
    const productData = {
        name: document.getElementById('productName').value,
        sku: document.getElementById('productSku').value,
        description: document.getElementById('productDescription').value,
        price: parseFloat(document.getElementById('productPrice').value),
        unit: document.getElementById('productUnit').value,
        stock: parseInt(document.getElementById('productStock').value),
        min_order_qty: parseInt(document.getElementById('productMinOrder').value),
        lead_time: parseInt(document.getElementById('productLeadTime').value),
        category_id: 1,
        active: true
    };
    
    try {
        const response = await apiRequest('/products/', {
            method: 'POST',
            body: JSON.stringify(productData)
        });
        
        if (response.success) {
            closeProductModal();
            loadProducts();
            showToast('تم إضافة المنتج بنجاح', 'success');
        }
    } catch (error) {
        showToast('حدث خطأ في حفظ المنتج', 'error');
    }
}

// Orders
async function loadOrders() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = `
        <div class="page-header">
            <h1>الطلبات</h1>
            <p>إدارة الطلبات الواردة</p>
        </div>
        <div class="alert alert-info">جاري تطوير صفحة الطلبات...</div>
    `;
}

// Profile
async function loadProfile() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = `
        <div class="page-header">
            <h1>ملف المورد</h1>
            <p>إدارة معلومات المورد</p>
        </div>
        <div class="alert alert-info">جاري تطوير صفحة الملف الشخصي...</div>
    `;
}

// Settings
async function loadSettings() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = `
        <div class="page-header">
            <h1>الإعدادات</h1>
            <p>إعدادات الحساب والمتجر</p>
        </div>
        <div class="alert alert-info">جاري تطوير صفحة الإعدادات...</div>
    `;
}

// Utilities
function showLoginModal() {
    document.getElementById('loginModal').classList.add('show');
}

function hideLoginModal() {
    document.getElementById('loginModal').classList.remove('show');
}

function showAlert(element, message, type) {
    element.textContent = message;
    element.className = `alert alert-${type}`;
    element.style.display = 'block';
}

function showToast(message, type) {
    // Simple toast notification
    alert(message);
}
