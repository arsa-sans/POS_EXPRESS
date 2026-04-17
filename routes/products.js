const express = require('express');
const router = express.Router();
const db = require('../config/db');

// List dengan search & filter kategori
router.get('/', async (req, res) => {
  try {
    const { search, category } = req.query;
    let query = `
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE 1=1
    `;
    const params = [];
    if (search) { query += ' AND p.name LIKE ?'; params.push(`%${search}%`); }
    if (category) { query += ' AND p.category_id = ?'; params.push(category); }
    query += ' ORDER BY p.id DESC';

    const [products] = await db.query(query, params);
    const [categories] = await db.query('SELECT * FROM categories ORDER BY name');

    res.render('products/index', {
      title: 'Produk', activePage: 'products',
      products, categories,
      search: search || '',
      selectedCategory: category || '',
    });
  } catch (err) {
    res.status(500).send('Error: ' + err.message);
  }
});

// Form tambah
router.get('/add', async (req, res) => {
  const [categories] = await db.query('SELECT * FROM categories ORDER BY name');
  res.render('products/form', {
    title: 'Tambah Produk', activePage: 'products',
    product: null, categories, action: '/products/add',
  });
});

// Simpan
router.post('/add', async (req, res) => {
  const { name, price, stock, category_id } = req.body;
  try {
    await db.query(
      'INSERT INTO products (name, price, stock, category_id) VALUES (?, ?, ?, ?)',
      [name, price, stock || 0, category_id || null]
    );
    req.flash('success', 'Produk berhasil ditambahkan');
    res.redirect('/products');
  } catch (err) {
    req.flash('error', 'Gagal menambahkan produk: ' + err.message);
    res.redirect('/products/add');
  }
});

// Form edit
router.get('/edit/:id', async (req, res) => {
  try {
    const [[product]] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (!product) { req.flash('error', 'Produk tidak ditemukan'); return res.redirect('/products'); }
    const [categories] = await db.query('SELECT * FROM categories ORDER BY name');
    res.render('products/form', {
      title: 'Edit Produk', activePage: 'products',
      product, categories, action: `/products/edit/${product.id}`,
    });
  } catch (err) { res.status(500).send('Error'); }
});

// Update
router.post('/edit/:id', async (req, res) => {
  const { name, price, stock, category_id } = req.body;
  try {
    await db.query(
      'UPDATE products SET name = ?, price = ?, stock = ?, category_id = ? WHERE id = ?',
      [name, price, stock, category_id || null, req.params.id]
    );
    req.flash('success', 'Produk berhasil diperbarui');
    res.redirect('/products');
  } catch (err) {
    req.flash('error', 'Gagal memperbarui produk');
    res.redirect(`/products/edit/${req.params.id}`);
  }
});

// Hapus
router.post('/delete/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    req.flash('success', 'Produk berhasil dihapus');
  } catch (err) {
    req.flash('error', 'Gagal menghapus produk');
  }
  res.redirect('/products');
});

module.exports = router;
