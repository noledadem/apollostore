(function initCustomerAuth() {
  const user = JSON.parse(localStorage.getItem('apollo_user') || 'null');

  // 1. Tự động thêm nút Đăng nhập / Tên khách vào thanh menu trên cùng
  const nav = document.querySelector('header nav');
  if (nav && !document.getElementById('nav-auth-link')) {
    const adminLink = nav.querySelector('a[href="./admin.html"]');
    const authLink = document.createElement('a');
    authLink.id = 'nav-auth-link';
    authLink.href = './account.html';

    if (user) {
      const shortName = user.name.split(' ').slice(-2).join(' ');
      authLink.textContent = `👤 ${shortName}`;
      authLink.style.cssText = 'color:#e5a93c;font-weight:600;';
    } else {
      authLink.textContent = 'Đăng nhập';
    }

    if (adminLink) nav.insertBefore(authLink, adminLink);
    else nav.appendChild(authLink);
  }

  // 2. Tự động điền sẵn Họ tên, SĐT, Địa chỉ vào form đặt hàng nếu đã đăng nhập
  if (user) {
    ['#checkout-form', '#page-checkout-form'].forEach((selector) => {
      const form = document.querySelector(selector);
      if (!form) return;
      const nameInput = form.querySelector('input[name="customer_name"]');
      const phoneInput = form.querySelector('input[name="phone"]');
      const addrInput = form.querySelector('input[name="address"]');
      if (nameInput && !nameInput.value) nameInput.value = user.name;
      if (phoneInput && !phoneInput.value) phoneInput.value = user.phone;
      if (addrInput && !addrInput.value) addrInput.value = user.address;
    });

    // Tự động điền SĐT ở trang Tra cứu đơn
    const trackPhone = document.getElementById('track-phone');
    if (trackPhone && !trackPhone.value) trackPhone.value = user.phone;
  }
})();