const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = 'apollo2026';
const DB_FILE = path.join(__dirname, 'database.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Dữ liệu gốc 18 sản phẩm (sửa trực tiếp tên, giá, ảnh tại đây)
const seedProducts = [
  { id: 1, name: 'Hoodie Helios', category: 'CLOTHING', price: 790000, image: './images/01_Hoodie_Helios.png', description: 'Áo hoodie nỉ chân cua 450gsm màu đen washed, in lụa mặt trời cổ đại.', stock: 15 },
  { id: 2, name: 'Áo Thun Dawn', category: 'CLOTHING', price: 390000, image: './images/02_Ao_thun_Dawn.png', description: 'Áo thun cotton 2 chiều phom boxy rộng rãi, cổ bo dày dặn.', stock: 25 },
  { id: 3, name: 'Nhẫn Halo', category: 'JEWELRY', price: 450000, image: './images/03_Nhan_Halo.png', description: 'Nhẫn hợp kim bạc không gỉ đúc nguyên khối, xử lý oxy hóa cổ điển.', stock: 18 },
  { id: 4, name: 'Dây Chuyền Lunar', category: 'JEWELRY', price: 520000, image: './images/04_Day_chuyen_Lunar.png', description: 'Dây chuyền mắt xích bản vừa kèm mặt trăng khuyết khắc nổi.', stock: 20 },
  { id: 5, name: 'Mũ Lưỡi Trai Dusk', category: 'ACCESSORY', price: 320000, image: './images/05_Mu_luoi_trai_Dusk.png', description: 'Mũ kaki wash bạc màu bụi bặm, thêu nổi biểu tượng Apollo.', stock: 22 },
  { id: 6, name: 'Mặt Dây Sol', category: 'JEWELRY', price: 420000, image: './images/06_Mat_day_Sol.png', description: 'Mặt dây chuyền biểu tượng nhật thần chạm khắc tinh xảo.', stock: 15 },
  { id: 7, name: 'Vòng Tay Delphi', category: 'JEWELRY', price: 480000, image: './images/07_Vong_tay_Delphi.png', description: 'Vòng tay xích dày kèm khóa bấm chắc chắn phong cách Gothic.', stock: 16 },
  { id: 8, name: 'Quần Boxer Nyx', category: 'CLOTHING', price: 220000, image: './images/08_Quan_boxer_Nyx.png', description: 'Quần boxer cotton co giãn thoáng mát, cạp thun dệt chữ Apollo.', stock: 30 },
  { id: 9, name: 'Quần Short Erebus', category: 'CLOTHING', price: 460000, image: './images/09_Quan_short_Erebus.png', description: 'Quần short nỉ cắt gấu thô phóng khoáng, túi hộp hai bên.', stock: 20 },
  { id: 10, name: 'Balo Python', category: 'ACCESSORY', price: 890000, image: './images/10_Balo_Python.png', description: 'Balo da PU vân rắn chống thấm nước, ngăn laptop 15.6 inch.', stock: 10 },
  { id: 11, name: 'Kính Pythia', category: 'ACCESSORY', price: 650000, image: './images/11_Kinh_Pythia.png', description: 'Kính mát gọng acetate đen dày bản, tròng chống tia UV400.', stock: 12 },
  { id: 12, name: 'Kính Argus', category: 'ACCESSORY', price: 680000, image: './images/12_Kinh_Argus.png', description: 'Kính dáng mắt mèo sắc sảo kết hợp chi tiết kim loại hai bên.', stock: 12 },
  { id: 13, name: 'Nhẫn Olympus', category: 'JEWELRY', price: 550000, image: './images/13_Nhan_Olympus.png', description: 'Nhẫn bản lớn khắc họa tiết đền đài cổ đại, hoàn thiện mờ.', stock: 14 },
  { id: 14, name: 'Bông Tai Astra', category: 'JEWELRY', price: 290000, image: './images/14_Bong_tai_Astra.png', description: 'Khuyên tai dáng thả hình ngôi sao bốn cánh thép không gỉ.', stock: 25 },
  { id: 15, name: 'Bông Tai Vesper', category: 'JEWELRY', price: 310000, image: './images/15_Bong_tai_Vesper.png', description: 'Khuyên tai khoen tròn đính charm thánh giá cách điệu.', stock: 25 },
  { id: 16, name: 'Bộ Xí Ngầu Moira', category: 'ACCESSORY', price: 350000, image: './images/16_Bo_xi_ngau_Moira.png', description: 'Bộ 5 viên xí ngầu kim loại nguyên khối kèm hộp thiếc.', stock: 10 },
  { id: 17, name: 'Zippo Hestia', category: 'ACCESSORY', price: 750000, image: './images/17_Zippo_Hestia.png', description: 'Vỏ bật lửa kim loại chạm khắc nổi hai mặt phong cách cổ điển.', stock: 8 },
  { id: 18, name: 'Túi Xách Lyra', category: 'ACCESSORY', price: 820000, image: './images/18_Tui_xach_Lyra.png', description: 'Túi đeo vai da tổng hợp cao cấp kèm dây xích tháo rời.', stock: 12 }
];

const readDB = () => {
  if (!fs.existsSync(DB_FILE)) {
    const init = { products: seedProducts, orders: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(init, null, 2), 'utf8');
    return init;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
};
const writeDB = (data) => fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
readDB();

const requireAdmin = (req, res, next) =>
  req.headers['x-admin-key'] === ADMIN_KEY ? next() : res.status(401).json({ error: 'Sai mật khẩu quản trị!' });

// API Công khai
app.get('/api/products', (req, res) => res.json(readDB().products));

app.post('/api/orders', (req, res) => {
  const { customer_name, phone, address, payment_method, items } = req.body;
  if (!customer_name || !phone || !address || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: 'Vui lòng điền đủ thông tin nhận hàng!' });
  }

  const db = readDB();
  let total = 0;
  const verified = [];

  for (const item of items) {
    const p = db.products.find((x) => x.id === Number(item.id));
    if (!p) return res.status(400).json({ error: `Sản phẩm ID ${item.id} không tồn tại.` });
    if (p.stock < item.qty) return res.status(400).json({ error: `"${p.name}" chỉ còn ${p.stock} sản phẩm.` });
    total += p.price * item.qty;
    verified.push({ product_id: p.id, name: p.name, quantity: item.qty, unit_price: p.price });
  }

  verified.forEach((v) => { db.products.find((p) => p.id === v.product_id).stock -= v.quantity; });

  const orderId = db.orders.length ? Math.max(...db.orders.map((o) => o.id)) + 1 : 1;
  db.orders.push({
    id: orderId, customer_name, phone, address,
    payment_method: payment_method || 'COD',
    total_amount: total, status: 'PENDING',
    created_at: new Date().toISOString(), items: verified
  });

  writeDB(db);
  res.status(201).json({ success: true, orderId });
});

app.get('/api/orders/lookup', (req, res) => {
  const phone = (req.query.phone || '').trim();
  res.json(readDB().orders.filter((o) => o.phone === phone).sort((a, b) => b.id - a.id));
});

// API Quản trị
app.post('/api/admin/login', (req, res) =>
  req.body.password === ADMIN_KEY ? res.json({ success: true }) : res.status(401).json({ error: 'Sai mật khẩu!' })
);

app.get('/api/orders', requireAdmin, (req, res) =>
  res.json([...readDB().orders].sort((a, b) => b.id - a.id))
);

app.patch('/api/orders/:id/status', requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!['PENDING', 'SHIPPING', 'COMPLETED', 'CANCELLED'].includes(status)) {
    return res.status(400).json({ error: 'Trạng thái không hợp lệ!' });
  }
  const db = readDB();
  const order = db.orders.find((o) => o.id === Number(req.params.id));
  if (!order) return res.status(404).json({ error: 'Không tìm thấy đơn hàng!' });

  if (status === 'CANCELLED' && order.status !== 'CANCELLED') {
    order.items.forEach((i) => {
      const p = db.products.find((x) => x.id === i.product_id);
      if (p) p.stock += i.quantity;
    });
  }
  order.status = status;
  writeDB(db);
  res.json({ success: true });
});

app.post('/api/products', requireAdmin, (req, res) => {
  const { name, category, price, image, description, stock } = req.body;
  if (!name || !category || price == null || !image) {
    return res.status(400).json({ error: 'Thiếu thông tin sản phẩm!' });
  }
  const db = readDB();
  const id = db.products.length ? Math.max(...db.products.map((p) => p.id)) + 1 : 1;
  db.products.push({ id, name: name.trim(), category, price: Number(price), image: image.trim(), description: (description || '').trim(), stock: Number(stock) || 10 });
  writeDB(db);
  res.status(201).json({ success: true });
});

app.delete('/api/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const db = readDB();
  if (db.orders.some((o) => o.items.some((i) => i.product_id === id))) {
    return res.status(400).json({ error: 'Không thể xóa sản phẩm đã có người đặt mua!' });
  }
  const len = db.products.length;
  db.products = db.products.filter((p) => p.id !== id);
  if (db.products.length === len) return res.status(404).json({ error: 'Không tìm thấy sản phẩm!' });
  writeDB(db);
  res.json({ success: true });
});
// API nhận và xem tin nhắn liên hệ
app.post('/api/contacts', (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ thông tin!' });
  }
  const db = readDB();
  if (!Array.isArray(db.contacts)) db.contacts = [];
  db.contacts.unshift({
    id: db.contacts.length + 1,
    name: name.trim(),
    email: email.trim(),
    message: message.trim(),
    created_at: new Date().toLocaleString('vi-VN')
  });
  writeDB(db);
  res.status(201).json({ success: true });
});

app.get('/api/contacts', requireAdmin, (req, res) => {
  const db = readDB();
  res.json(db.contacts || []);
});

app.listen(PORT, () => console.log(`Apollo Store running on port ${PORT}`));
// Hàm đổi mật khẩu chuẩn SHA-256 (không lưu mật khẩu thô)
const hashPw = (pw) => crypto.createHash('sha256').update(String(pw) + 'apollo_salt_2026').digest('hex');

// API Đăng ký tài khoản khách hàng
app.post('/api/auth/register', (req, res) => {
  const { name, phone, address, password } = req.body;
  if (!name || !phone || !address || !password) {
    return res.status(400).json({ error: 'Vui lòng điền đầy đủ thông tin!' });
  }
  if (!/^0\d{9}$/.test(phone.trim())) {
    return res.status(400).json({ error: 'Số điện thoại phải gồm 10 chữ số bắt đầu bằng 0!' });
  }
  if (password.length < 4) {
    return res.status(400).json({ error: 'Mật khẩu phải từ 4 ký tự trở lên!' });
  }

  const db = readDB();
  if (!Array.isArray(db.users)) db.users = [];
  if (db.users.some((u) => u.phone === phone.trim())) {
    return res.status(400).json({ error: 'Số điện thoại này đã được đăng ký!' });
  }

  const newUser = {
    id: db.users.length ? Math.max(...db.users.map((u) => u.id)) + 1 : 1,
    name: name.trim(),
    phone: phone.trim(),
    address: address.trim(),
    password: hashPw(password),
    created_at: new Date().toISOString()
  };
  db.users.push(newUser);
  writeDB(db);

  res.status(201).json({
    success: true,
    user: { id: newUser.id, name: newUser.name, phone: newUser.phone, address: newUser.address }
  });
});

// API Đăng nhập khách hàng
app.post('/api/auth/login', (req, res) => {
  const { phone, password } = req.body;
  if (!phone || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập SĐT và mật khẩu!' });
  }
  const db = readDB();
  const user = (db.users || []).find((u) => u.phone === phone.trim() && u.password === hashPw(password));
  if (!user) {
    return res.status(401).json({ error: 'Sai số điện thoại hoặc mật khẩu!' });
  }
  res.json({
    success: true,
    user: { id: user.id, name: user.name, phone: user.phone, address: user.address }
  });
});
