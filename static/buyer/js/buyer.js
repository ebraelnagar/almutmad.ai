// Buyer Portal JavaScript
const API_BASE_URL = 'http://127.0.0.1:5003/api';
let authToken = localStorage.getItem('buyerToken');
let cart = JSON.parse(localStorage.getItem('cart') || '[]');

document.addEventListener('DOMContentLoaded', () => {
    if (authToken) {
        loadMarketplace();
    } else {
        showLoginModal();
    }
    
    document.getElementById('loginForm')?.addEventListener('submit', handleLogin);
    updateCartCount();
});

async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (data.success && data.data.user.role === 'buyer') {
            authToken = data.data.access_token;
            localStorage.setItem('buyerToken', authToken);
            hideLoginModal();
            loadMarketplace();
        } else {
            alert('هذا الحساب غير مخصص للمنشآت');
        }
    } catch (error) {
        alert('حدث خطأ في تسجيل الدخول');
    }
}

async function loadMarketplace() {
    try {
        const response = await fetch(`${API_BASE_URL}/products/`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const data = await response.json();
        
        renderProducts(data.products || []);
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

function renderProducts(products) {
    const grid = document.getElementById('productsGrid');
    
    if (products.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 60px;">لا توجد منتجات متاحة</p>';
        return;
    }
    
    grid.innerHTML = products.map(product => `
        <div class="product-card">
            <div class="product-image">
                <i class="fas fa-box"></i>
            </div>
            <div class="product-info">
                <div class="product-name">${product.name}</div>
                <div class="product-vendor"><i class="fas fa-store"></i> مورد معتمد</div>
                <div class="product-price">${product.price} ر.س / ${product.unit || 'قطعة'}</div>
                <div class="product-actions">
                    <button class="btn btn-primary" onclick="addToCart(${product.id}, '${product.name}', ${product.price})">
                        <i class="fas fa-cart-plus"></i> أضف للسلة
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function addToCart(productId, productName, price) {
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        existingItem.qty += 1;
    } else {
        cart.push({ id: productId, name: productName, price: price, qty: 1 });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    updateCartDisplay();
    
    // Show feedback
    const btn = event.target.closest('button');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-check"></i> تمت الإضافة';
    btn.style.background = '#10b981';
    setTimeout(() => {
        btn.innerHTML = originalText;
        btn.style.background = '';
    }, 1000);
}

function updateCartCount() {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    document.getElementById('cartCount').textContent = count;
}

function updateCartDisplay() {
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p style="text-align: center; color: #64748b; padding: 40px 0;">السلة فارغة</p>';
        cartTotal.textContent = '0 ر.س';
        return;
    }
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    
    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div style="flex: 1;">
                <div style="font-weight: 600; margin-bottom: 4px;">${item.name}</div>
                <div style="color: #64748b; font-size: 14px;">${item.price} ر.س × ${item.qty}</div>
            </div>
            <div style="font-weight: 600; color: #2563eb;">${(item.price * item.qty).toFixed(2)} ر.س</div>
            <button onclick="removeFromCart(${item.id})" style="background: none; border: none; color: #ef4444; cursor: pointer;">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `).join('');
    
    cartTotal.textContent = `${total.toFixed(2)} ر.س`;
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    updateCartDisplay();
}

function toggleCart() {
    const sidebar = document.getElementById('cartSidebar');
    sidebar.classList.toggle('show');
    updateCartDisplay();
}

function showMarketplace() {
    loadMarketplace();
}

function showAIDashboard() {
    document.getElementById('mainContent').innerHTML = `
        <div class="page-header">
            <h1><i class="fas fa-brain"></i> لوحة الذكاء الاصطناعي</h1>
            <p>توقعات الطلب والتحليلات الذكية</p>
        </div>
        <div style="background: white; border-radius: 12px; padding: 40px; text-align: center;">
            <i class="fas fa-chart-line" style="font-size: 64px; color: #667eea; margin-bottom: 16px;"></i>
            <h2 style="margin-bottom: 16px;">جاري تطوير لوحة الذكاء الاصطناعي</h2>
            <p style="color: #64748b;">ستتضمن: تحليل الاستهلاك، التنبؤ بالطلب، التنبيهات الذكية</p>
        </div>
    `;
}

function showOrders() {
    document.getElementById('mainContent').innerHTML = `
        <div class="page-header">
            <h1><i class="fas fa-receipt"></i> طلباتي</h1>
            <p>تتبع وإدارة طلباتك</p>
        </div>
        <div style="background: white; border-radius: 12px; padding: 40px; text-align: center;">
            <i class="fas fa-shopping-bag" style="font-size: 64px; color: #2563eb; margin-bottom: 16px;"></i>
            <h2 style="margin-bottom: 16px;">لا توجد طلبات بعد</h2>
            <p style="color: #64748b;">ابدأ بإضافة منتجات إلى السلة وإنشاء طلبك الأول!</p>
            <button class="btn btn-primary" onclick="showMarketplace()" style="margin-top: 16px;">
                <i class="fas fa-store"></i> تصفح المتجر
            </button>
        </div>
    `;
}

function handleLogout() {
    localStorage.removeItem('buyerToken');
    localStorage.removeItem('cart');
    authToken = null;
    cart = [];
    showLoginModal();
}

function showLoginModal() {
    document.getElementById('loginModal').classList.add('show');
}

function hideLoginModal() {
    document.getElementById('loginModal').classList.remove('show');
}
