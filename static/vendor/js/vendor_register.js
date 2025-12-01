document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('vendorRegistrationForm');
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalBtnText = submitBtn.innerHTML;
        
        // Show loading state
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="loading-spinner me-2"></span> جارِ التسجيل...';
        
        // Collect form data
        const formData = new FormData(form);
        const data = {
            username: formData.get('username'),
            password: formData.get('password'),
            email: formData.get('email'),
            company_name: formData.get('company_name_ar'),
            company_name_en: formData.get('company_name_en'),
            contact_person: formData.get('full_name_ar'),
            phone: '+966' + formData.get('mobile'),
            business_phone: formData.get('business_phone') ? '+966' + formData.get('business_phone') : null,
            city: formData.get('city'),
            business_type: formData.get('business_type'),
            has_commercial_registration: formData.get('has_cr') === 'yes',
            branches_count: parseInt(formData.get('branches')),
            first_name: formData.get('first_name'),
            last_name: formData.get('last_name')
        };
        
        try {
            const response = await fetch('http://127.0.0.1:5002/api/auth/register-vendor', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });
            
            const result = await response.json();
            
            if (response.ok) {
                // Show success message
                showMessage('success', 'تم التسجيل بنجاح! جارِ تحويلك إلى لوحة التحكم...');
                
                // Store the token
                localStorage.setItem('vendorToken', result.token);
                
                // Redirect to vendor dashboard after 2 seconds
                setTimeout(() => {
                    window.location.href = 'http://127.0.0.1:5002';
                }, 2000);
                
            } else {
                // Show error message
                showMessage('error', result.message || 'حدث خطأ أثناء التسجيل. يرجى المحاولة مرة أخرى.');
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnText;
            }
            
        } catch (error) {
            console.error('Registration error:', error);
            showMessage('error', 'حدث خطأ في الاتصال بالخادم. يرجى المحاولة مرة أخرى.');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnText;
        }
    });
    
    function showMessage(type, message) {
        // Remove any existing messages
        const existingAlert = document.querySelector('.alert');
        if (existingAlert) {
            existingAlert.remove();
        }
        
        // Create new message
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type === 'success' ? 'success' : 'danger'} mb-3`;
        alertDiv.innerHTML = `
            <i class="bi bi-${type === 'success' ? 'check-circle' : 'exclamation-triangle'} me-2"></i>
            ${message}
        `;
        
        // Insert before form
        form.parentNode.insertBefore(alertDiv, form);
        
        // Scroll to message
        alertDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        
        // Auto remove error messages after 5 seconds
        if (type === 'error') {
            setTimeout(() => {
                alertDiv.remove();
            }, 5000);
        }
    }
    
    // Phone number validation
    const phoneInputs = document.querySelectorAll('input[type="tel"]');
    phoneInputs.forEach(input => {
        input.addEventListener('input', function(e) {
            // Remove any non-digit characters
            this.value = this.value.replace(/\D/g, '');
            
            // Limit to 9 digits
            if (this.value.length > 9) {
                this.value = this.value.slice(0, 9);
            }
        });
    });
    
    // Username validation (no spaces)
    const usernameInput = document.querySelector('input[name="username"]');
    if (usernameInput) {
        usernameInput.addEventListener('input', function(e) {
            this.value = this.value.replace(/\s/g, '').toLowerCase();
        });
    }
    
    // Real-time form validation feedback
    const inputs = form.querySelectorAll('input[required], select[required]');
    inputs.forEach(input => {
        input.addEventListener('blur', function() {
            if (this.value.trim() === '') {
                this.classList.add('is-invalid');
            } else {
                this.classList.remove('is-invalid');
                this.classList.add('is-valid');
            }
        });
        
        input.addEventListener('input', function() {
            if (this.classList.contains('is-invalid') && this.value.trim() !== '') {
                this.classList.remove('is-invalid');
                this.classList.add('is-valid');
            }
        });
    });
    
    // Password strength indicator
    const passwordInput = document.querySelector('input[name="password"]');
    if (passwordInput) {
        passwordInput.addEventListener('input', function() {
            const strength = calculatePasswordStrength(this.value);
            updatePasswordStrengthIndicator(strength);
        });
    }
    
    function calculatePasswordStrength(password) {
        let strength = 0;
        if (password.length >= 6) strength++;
        if (password.length >= 10) strength++;
        if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
        if (/\d/.test(password)) strength++;
        if (/[^a-zA-Z\d]/.test(password)) strength++;
        return strength;
    }
    
    function updatePasswordStrengthIndicator(strength) {
        // You can add a visual indicator here if needed
        const passwordInput = document.querySelector('input[name="password"]');
        const colors = ['#dc3545', '#fd7e14', '#ffc107', '#28a745', '#00a651'];
        const labels = ['ضعيفة جداً', 'ضعيفة', 'متوسطة', 'قوية', 'قوية جداً'];
        
        if (strength > 0) {
            passwordInput.style.borderColor = colors[strength - 1];
        }
    }
});
