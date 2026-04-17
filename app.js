const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const bodyParser = require('body-parser');
const session = require('express-session');
const flash = require('connect-flash');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Session & Flash
app.use(session({
  secret: 'pos-sederhana-2024',
  resave: false,
  saveUninitialized: true,
  cookie: { maxAge: 24 * 60 * 60 * 1000 },
}));
app.use(flash());

// Helper function untuk generate warna berdasarkan ID
const getColor = (id) => {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8',
    '#F7DC6F', '#BB8FCE', '#85C1E2', '#F8B739', '#52C0A1',
    '#FF8C94', '#A8D8EA', '#FFD3B6', '#FFAAA5', '#FF8B94'
  ];
  return colors[(id - 1) % colors.length];
};

// Global locals
app.use((req, res, next) => {
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  res.locals.getColor = getColor;
  next();
});

// Routes
app.use('/', require('./routes/dashboard'));
app.use('/categories', require('./routes/categories'));
app.use('/products', require('./routes/products'));
app.use('/customers', require('./routes/customers'));
app.use('/transactions', require('./routes/transactions'));

// 404
app.use((req, res) => {
  res.status(404).render('404', { title: 'Halaman Tidak Ditemukan', activePage: '' });
});

app.listen(PORT, () => {
  console.log(`\n✅  POS Sederhana berjalan di → http://localhost:${PORT}\n`);
});
