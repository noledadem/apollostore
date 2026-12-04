const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const db = new Database('apollo.db');
const ADMIN_KEY = 'apollo2026';

db.pragma('foreign_keys = ON');
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 1. Tạo 3 bảng chuẩn quan hệ
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price INTEGER NOT NULL CHECK(price >= 0),
    image TEXT NOT NULL,
    description TEXT,
    stock INTEGER NOT NULL DEFAULT 0 CHECK(stock >= 0)
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    address TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    total_amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    unit_price INTEGER NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
  );
`);

// Nạp 18 sản phẩm mẫu nếu DB trống
const count = db.prepare('SELECT COUNT(*) AS total FROM products').get().total;
if (count === 0) {
  const seedProducts = [
    ['Hoodie Helios', 'CLOTHING', 790000, './images/01_Hoodie_Helios.png', 'Áo hoodie nỉ chân cua dày dặn, form rộng in họa tiết Helios.', 15],
    ['Áo Thun Dawn', 'CLOTHING', 390000, './images/02_Ao_thun_Dawn.png', 'Áo thun cotton 2 chiều định lượng cao, thoáng mát, bền form.', 25],
    ['Nhẫn Halo', 'JEWELRY', 450000, './images/03_Nhan_Halo.png', 'Nhẫn chế tác hợp kim bạc chống gỉ, khắc nổi biểu tượng Halo.', 18],
    ['Dây Chuyền Lunar', 'JEWELRY', 520000, './images/04_Day_chuyen_Lunar.png', 'Dây chuyền mặt trăng khuyết phong cách tối giản cổ điển.', 20],
    ['Mũ Lưỡi Trai Dusk', 'ACCESSORY', 320000, './images/05_Mu_luoi_trai_Dusk.png', 'Mũ lưỡi trai vải kaki wash đen nhám, thêu nổi logo tinh xảo.', 22],
    ['Mặt Dây Sol', 'JEWELRY', 420000, './images/06_Mat_day_Sol.png', 'Mặt dây chuyền biểu tượng mặt trời Sol chạm khắc sắc nét.', 15],
    ['Vòng Tay Delphi', 'JEWELRY', 480000, './images/07_Vong_tay_Delphi.png', 'Vòng tay mắt xích kim loại tông tối, khóa bấm chắc chắn.', 16],
    ['Quần Boxer Nyx', 'CLOTHING', 220000, './images/08_Quan_boxer_Nyx.png', 'Quần boxer chất liệu thun lạnh co giãn 4 chiều, đai dệt Apollo.', 30],
    ['Quần Short Erebus', 'CLOTHING', 460000, './images/09_Quan_short_Erebus.png', 'Quần short dáng suông thoải mái, túi sâu tiện dụng.', 20],
    ['Balo Python', 'ACCESSORY', 890000, './images/10_Balo_Python.png', 'Balo chống thấm nước, ngăn chống sốc laptop 15.6 inch.', 10],
    ['Kính Pythia', 'ACCESSORY', 650000, './images/11_Kinh_Pythia.png', 'Kính gọng dày phong cách cổ điển, tròng chống tia UV400.', 12],
    ['Kính Argus', 'ACCESSORY', 680000, './images/12_Kinh_Argus.png', 'Kính mắt dáng thanh mảnh góc cạnh, gọng kim loại chắc chắn.', 12],
    ['Nhẫn Olympus', 'JEWELRY', 550000, './images/13_Nhan_Olympus.png', 'Nhẫn bản dày khắc họa tiết đỉnh Olympus dành cho nam & nữ.', 14],
    ['Bông Tai Astra', 'JEWELRY', 290000, './images/14_Bong_tai_Astra.png', 'Bông tai dáng thả tạo hình ngôi sao Astra, chất liệu an toàn cho da.', 25],
    ['Bông Tai Vesper', 'JEWELRY', 310000, './images/15_Bong_tai_Vesper.png', 'Bông tai thiết kế tối giản sắc sảo, dễ phối đồ hằng ngày.', 25],
    ['Bộ Xí Ngầu Moira', 'ACCESSORY', 350000, './images/16_Bo_xi_ngau_Moira.png', 'Bộ xí ngầu sưu tầm đúc nguyên khối kèm hộp đựng phiên bản Moira.', 10],
    ['Zippo Hestia', 'ACCESSORY', 750000, './images/17_Zippo_Hestia.png', 'Bật lửa vỏ kim loại khắc chìm họa tiết ngọn lửa Hestia.', 8],
    ['Túi Xách Lyra', 'ACCESSORY', 820000, './images/18_Tui_xach_Lyra.png', 'Túi xách đeo chéo chất liệu da PU cao cấp chống trầy xước.', 12]
  ];

  const insert = db.prepare('INSERT INTO products (name, category, price, image, description, stock) VALUES (?, ?, ?, ?, ?, ?)');
  db.transaction((items) => { for (const item of items) insert.run(...item); })(seedProducts);
}

// Middleware kiểm tra quyền Admin
function requireAdmin(req, res, next) {
  if (req.headers['x-admin-key'] !== ADMIN_KEY) {
    return res.status(401).json({ error: 'Sai mật khẩu quản trị!' });
  }
  next();
}

// --- API CÔNG KHAI (KHÁCH HÀNG) ---
app.get('/api/products', (req, res) => {
  const rows = db.prepare('SELECT * FROM products ORDER BY id ASC').all();
  res.json(rows);
});

app.post('/api/orders', (req, res) => {
  const { customer_name, phone, address, payment_method, items } = req.body;
  if (!customer_name || !phone || !address || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Vui lòng điền đầy đủ thông tin nhận hàng!' });
  }

  const createOrderTx = db.transaction(() => {
    let totalAmount = 0;
    const verifiedItems = [];
    const getProduct = db.prepare('SELECT * FROM products WHERE id = ?');
    const updateStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

    for (const item of items) {
      const dbProduct = getProduct.get(item.id);
      if (!dbProduct) throw new Error(`Sản phẩm ID ${item.id} không tồn tại.`);
      if (dbProduct.stock < item.qty) throw new Error(`"${dbProduct.name}" chỉ còn ${dbProduct.stock} sản phẩm.`);

      totalAmount += dbProduct.price * item.qty;
      verifiedItems.push({ product_id: dbProduct.id, quantity: item.qty, unit_price: dbProduct.price });
      updateStock.run(item.qty, dbProduct.id);
    }

    const orderInfo = db.prepare(
      'INSERT INTO orders (customer_name, phone, address, payment_method, total_amount) VALUES (?, ?, ?, ?, ?)'
    ).run(customer_name, phone, address, payment_method || 'COD', totalAmount);

    const orderId = orderInfo.lastInsertRowid;
    const insertItem = db.prepare('INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)');
    for (const vi of verifiedItems) insertItem.run(orderId, vi.product_id, vi.quantity, vi.unit_price);

    return orderId;
  });

  try {
    const orderId = createOrderTx();
    res.status(201).json({ success: true, orderId });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Tra cứu đơn hàng theo Số điện thoại
app.get('/api/orders/lookup', (req, res) => {
  const phone = (req.query.phone || '').trim();
  if (!phone) return res.status(400).json({ error: 'Vui lòng nhập số điện thoại!' });

  const orders = db.prepare('SELECT * FROM orders WHERE phone = ? ORDER BY id DESC').all(phone);
  const getItems = db.prepare(`
    SELECT p.name, oi.quantity, oi.unit_price
    FROM order_items oi JOIN products p ON oi.product_id = p.id
    WHERE oi.order_id = ?
  `);

  res.json(orders.map((o) => ({ ...o, items: getItems.all(o.id) })));
});

// --- API QUẢN TRỊ (ADMIN) ---
app.post('/api/admin/login', (req, res) => {
  if (req.body.password === ADMIN_KEY) return res.json({ success: true });
  res.status(401).json({ error: 'Mật khẩu không chính xác!' });
});

app.get('/api/orders', requireAdmin, (req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
  const getItems = db.prepare(`
    SELECT oi.product_id, p.name, oi.quantity, oi.unit_price
    FROM order_items oi JOIN products p ON oi.product_id = p.id
    WHERE oi.order_id = ?
  `);
  res.json(orders.map((o) => ({ ...o, items: getItems.all(o.id) })));
});

app.patch('/api/orders/:id/status', requireAdmin, (req, res) => {
  const { status } = req.body;
  const valid = ['PENDING', 'SHIPPING', 'COMPLETED', 'CANCELLED'];
  if (!valid.includes(status)) return res.status(400).json({ error: 'Trạng thái không hợp lệ!' });

  const tx = db.transaction(() => {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!order) throw new Error('Không tìm thấy đơn hàng!');

    if (status === 'CANCELLED' && order.status !== 'CANCELLED') {
      const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
      const restore = db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
      for (const item of items) restore.run(item.quantity, item.product_id);
    }
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, order.id);
  });

  try {
    tx();
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/products', requireAdmin, (req, res) => {
  const { name, category, price, image, description, stock } = req.body;
  if (!name || !category || price == null || !image) {
    return res.status(400).json({ error: 'Thiếu thông tin sản phẩm!' });
  }
  const info = db.prepare(
    'INSERT INTO products (name, category, price, image, description, stock) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(name, category, Number(price), image, description || '', Number(stock) || 0);
  res.status(201).json({ success: true, id: info.lastInsertRowid });
});

app.delete('/api/products/:id', requireAdmin, (req, res) => {
  try {
    const info = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    if (info.changes === 0) return res.status(404).json({ error: 'Không tìm thấy sản phẩm!' });
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: 'Không thể xóa sản phẩm đã có người đặt mua!' });
  }
});

const PORT = 3000;
app.listen(PORT, () => console.log(`Apollo Store chạy tại: http://localhost:${PORT}`));