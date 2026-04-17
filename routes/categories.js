const express = require('express');
const router = express.Router();
const db = require('../config/db');

// List
router.get('/', async (req, res) => {
  try {
    const [categories] = await db.query(`
      SELECT c.*, COUNT(p.id) as product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY c.id DESC
    `);
    res.render('categories/index', { title: 'Kategori', activePage: 'categories', categories });
  } catch (err) {
    res.status(500).send('Error: ' + err.message);
  }
});

// Form tambah
router.get('/add', (req, res) => {
  res.render('categories/form', {
    title: 'Tambah Kategori', activePage: 'categories',
    category: null, action: '/categories/add',
  });
});

// Simpan
router.post('/add', async (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    req.flash('error', 'Nama kategori wajib diisi');
    return res.redirect('/categories/add');
  }
  try {
    await db.query('INSERT INTO categories (name) VALUES (?)', [name.trim()]);
    req.flash('success', 'Kategori berhasil ditambahkan');
    res.redirect('/categories');
  } catch (err) {
    req.flash('error', 'Gagal menambahkan kategori: ' + err.message);
    res.redirect('/categories/add');
  }
});

// Form edit
router.get('/edit/:id', async (req, res) => {
  try {
    const [[category]] = await db.query('SELECT * FROM categories WHERE id = ?', [req.params.id]);
    if (!category) { req.flash('error', 'Kategori tidak ditemukan'); return res.redirect('/categories'); }
    res.render('categories/form', {
      title: 'Edit Kategori', activePage: 'categories',
      category, action: `/categories/edit/${category.id}`,
    });
  } catch (err) { res.status(500).send('Error'); }
});

// Update
router.post('/edit/:id', async (req, res) => {
  const { name } = req.body;
  try {
    await db.query('UPDATE categories SET name = ? WHERE id = ?', [name, req.params.id]);
    req.flash('success', 'Kategori berhasil diperbarui');
    res.redirect('/categories');
  } catch (err) {
    req.flash('error', 'Gagal memperbarui kategori');
    res.redirect(`/categories/edit/${req.params.id}`);
  }
});

// Hapus
router.post('/delete/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
    req.flash('success', 'Kategori berhasil dihapus');
  } catch (err) {
    req.flash('error', 'Gagal menghapus. Pastikan tidak ada produk yang menggunakan kategori ini.');
  }
  res.redirect('/categories');
});

module.exports = router;
