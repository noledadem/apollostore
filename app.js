let products = [];
let cart = JSON.parse(localStorage.getItem('apollo_cart')) || [];
let currentCategory = 'ALL';
let searchKeyword = '';

const formatVND = (num) => Number(num).toLocaleString('vi-VN') + ' ₫';

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// 1. Lấy danh sách sản phẩm từ API
async function loadProducts() {
  try {
    const res = await fetch('/api/products');
    products = await res.json();
    renderProducts();
  } catch (err) {
    showToast('Không thể tải danh sách sản phẩm!');
  }
}

// 2. Hiển thị danh sách sản phẩm (kèm lọc danh mục & tìm kiếm)
function renderProducts() {
  const grid = document.getElementById('product-grid');

  const filtered = products.filter((p) => {
    const matchCat = currentCategory === 'ALL' || p.category === currentCategory;
    const matchSearch = p.name.toLowerCase().includes(searchKeyword.toLowerCase());
    return matchCat && matchSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = '<p style="color:#888;grid-column:1/-1;text-align:center;padding:40px 0;">Không tìm thấy sản phẩm phù hợp.</p>';
    return;
  }

  grid.innerHTML = filtered.map((p) => `
    <article class="card">
      <div style="background:#0f0f0f;height:270px;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;" onclick="openModal(${p.id})">
        <img src="${p.image}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;" />
      </div>
      <div style="padding:16px;flex:1;display:flex;flex-direction:column;justify-content:space-between;">
        <div>
          <h3 style="margin:0 0 6px;font-size:1.1rem;color:#fff;">${p.name}</h3>
          <p style="color:#c2283b;font-weight:700;font-size:1.05rem;margin:0 0 14px;">${formatVND(p.price)}</p>
        </div>
        <div style="display:flex;gap:8px;">
          <button onclick="openModal(${p.id})" style="flex:1;padding:9px;background:transparent;border:1px solid #444;color:#ddd;border-radius:4px;cursor:pointer;">
            Chi tiết
          </button>
          <button onclick="addToCart(${p.id})" ${p.stock <= 0 ? 'disabled' : ''} style="flex:1;padding:9px;background:${p.stock > 0 ? '#9b1c2c' : '#333'};border:none;color:#fff;border-radius:4px;cursor:${p.stock > 0 ? 'pointer' : 'not-allowed'};font-weight:500;">
            ${p.stock > 0 ? '+ Thêm giỏ' : 'Hết hàng'}
          </button>
        </div>
      </div>
    </article>
  `).join('');
}

// 3. Xem chi tiết sản phẩm trong Modal
window.openModal = (id) => {
  const p = products.find((item) => item.id === id);
  if (!p) return;
  document.getElementById('modal-body').innerHTML = `
    <img src="${p.image}" alt="${p.name}" style="width:100%;max-height:320px;object-fit:contain;background:#0a0a0a;border-radius:6px;margin-bottom:16px;" />
    <h2 style="margin:0 0 8px;font-size:1.4rem;">${p.name}</h2>
    <p style="color:#c2283b;font-size:1.3rem;font-weight:700;margin:0 0 12px;">${formatVND(p.price)}</p>
    <p style="color:#bbb;line-height:1.6;margin:0 0 14px;">${p.description}</p>
    <p style="font-size:0.9rem;color:#888;margin:0 0 18px;">Kho còn: <strong style="color:#fff;">${p.stock}</strong> sản phẩm</p>
    <button onclick="addToCart(${p.id}); closeModal();" ${p.stock <= 0 ? 'disabled' : ''} style="width:100%;padding:12px;background:#9b1c2c;color:#fff;border:none;border-radius:4px;font-weight:600;cursor:pointer;">
      ${p.stock > 0 ? 'Thêm vào giỏ hàng' : 'Hết hàng'}
    </button>
  `;
  document.getElementById('product-modal').classList.add('open');
};

window.closeModal = () => document.getElementById('product-modal').classList.remove('open');

// 4. Quản lý Giỏ hàng (Lưu LocalStorage)
function saveCart() {
  localStorage.setItem('apollo_cart', JSON.stringify(cart));
  renderCart();
}

window.addToCart = (id) => {
  const product = products.find((p) => p.id === id);
  if (!product || product.stock <= 0) return;

  const existing = cart.find((item) => item.id === id);
  if (existing) {
    if (existing.qty >= product.stock) {
      showToast('Đã đạt số lượng tối đa trong kho!');
      return;
    }
    existing.qty += 1;
  } else {
    cart.push({ id: product.id, name: product.name, price: product.price, image: product.image, qty: 1 });
  }
  saveCart();
  showToast(`Đã thêm "${product.name}" vào giỏ`);
};

window.updateQty = (id, delta) => {
  const item = cart.find((i) => i.id === id);
  const product = products.find((p) => p.id === id);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter((i) => i.id !== id);
  } else if (product && item.qty > product.stock) {
    item.qty = product.stock;
    showToast('Vượt quá số lượng tồn kho!');
  }
  saveCart();
};

function renderCart() {
  const container = document.getElementById('cart-items');
  const countEl = document.getElementById('cart-count');
  const totalEl = document.getElementById('cart-total');

  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  countEl.textContent = totalQty;
  totalEl.textContent = formatVND(totalPrice);

  if (cart.length === 0) {
    container.innerHTML = '<p style="color:#777;text-align:center;margin-top:40px;">Giỏ hàng của bạn đang trống.</p>';
    return;
  }

  container.innerHTML = cart.map((item) => `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #222;">
      <img src="${item.image}" alt="${item.name}" style="width:48px;height:48px;object-fit:cover;border-radius:4px;background:#0a0a0a;" />
      <div style="flex:1;">
        <div style="font-weight:500;font-size:0.95rem;">${item.name}</div>
        <div style="color:#c2283b;font-size:0.88rem;font-weight:600;">${formatVND(item.price)}</div>
      </div>
      <div style="display:flex;align-items:center;gap:6px;">
        <button onclick="updateQty(${item.id}, -1)" style="width:26px;height:26px;background:#222;color:#fff;border:none;border-radius:4px;cursor:pointer;">-</button>
        <span style="min-width:18px;text-align:center;">${item.qty}</span>
        <button onclick="updateQty(${item.id}, 1)" style="width:26px;height:26px;background:#222;color:#fff;border:none;border-radius:4px;cursor:pointer;">+</button>
      </div>
    </div>
  `).join('');
}

// 5. Gửi đơn hàng lên Server
document.getElementById('checkout-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (cart.length === 0) {
    showToast('Giỏ hàng trống, hãy chọn sản phẩm trước!');
    return;
  }

  const formData = new FormData(e.target);
  const phone = formData.get('phone').trim();
  if (!/^0\d{9}$/.test(phone)) {
    showToast('Số điện thoại phải gồm 10 chữ số và bắt đầu bằng số 0!');
    return;
  }

  const payload = {
    customer_name: formData.get('customer_name').trim(),
    phone,
    address: formData.get('address').trim(),
    payment_method: formData.get('payment_method'),
    items: cart
  };

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (!res.ok) {
      showToast(data.error || 'Đặt hàng thất bại!');
      return;
    }

    cart = [];
    saveCart();
    e.target.reset();
    document.getElementById('cart-drawer').classList.remove('open');
    showToast(`Đặt hàng thành công! Mã đơn: #${data.orderId}`);
    loadProducts();
  } catch (err) {
    showToast('Lỗi kết nối máy chủ!');
  }
});

// Sự kiện lọc danh mục, tìm kiếm & đóng mở UI
document.querySelectorAll('.filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentCategory = btn.dataset.cat;
    renderProducts();
  });
});

document.getElementById('search-input').addEventListener('input', (e) => {
  searchKeyword = e.target.value;
  renderProducts();
});

document.getElementById('open-cart-btn').onclick = () => document.getElementById('cart-drawer').classList.add('open');
document.getElementById('close-cart-btn').onclick = () => document.getElementById('cart-drawer').classList.remove('open');
document.getElementById('close-modal-btn').onclick = closeModal;
document.getElementById('product-modal').addEventListener('click', (e) => {
  if (e.target.id === 'product-modal') closeModal();
});

// Khởi chạy
renderCart();
loadProducts();
// --- TÍNH NĂNG TRA CỨU ĐƠN HÀNG ---
const statusMap = {
  PENDING: 'Chờ xác nhận',
  SHIPPING: 'Đang giao hàng',
  COMPLETED: 'Đã giao thành công',
  CANCELLED: 'Đã hủy đơn'
};

document.getElementById('open-lookup-btn').onclick = () => {
  document.getElementById('lookup-modal').classList.add('open');
};
document.getElementById('close-lookup-btn').onclick = () => {
  document.getElementById('lookup-modal').classList.remove('open');
};

document.getElementById('lookup-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const phone = document.getElementById('lookup-phone').value.trim();
  const box = document.getElementById('lookup-results');
  box.innerHTML = '<p style="color:#888;">Đang tìm kiếm...</p>';

  try {
    const res = await fetch(`/api/orders/lookup?phone=${encodeURIComponent(phone)}`);
    const orders = await res.json();
    if (!orders.length) {
      box.innerHTML = '<p style="color:#888;text-align:center;">Không tìm thấy đơn hàng nào với số điện thoại này.</p>';
      return;
    }

    box.innerHTML = orders.map((o) => `
      <div style="background:#0a0a0a;border:1px solid #262626;border-radius:6px;padding:14px;margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
          <strong style="color:#c2283b;">Đơn hàng #${o.id}</strong>
          <span style="background:#222;padding:2px 8px;border-radius:4px;font-size:0.82rem;">${statusMap[o.status] || o.status}</span>
        </div>
        <div style="font-size:0.88rem;color:#aaa;margin-bottom:8px;">Người nhận: ${o.customer_name} | ${o.address}</div>
        <div style="font-size:0.88rem;border-top:1px dashed #222;padding-top:6px;">
          ${o.items.map((i) => `<div>• ${i.name} x${i.quantity} (${formatVND(i.unit_price * i.quantity)})</div>`).join('')}
        </div>
        <div style="text-align:right;font-weight:700;margin-top:8px;">Tổng: ${formatVND(o.total_amount)}</div>
      </div>
    `).join('');
  } catch (err) {
    box.innerHTML = '<p style="color:#c2283b;">Lỗi tra cứu đơn hàng!</p>';
  }
});
