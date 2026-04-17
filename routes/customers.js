const express = require('express');
const router = express.Router();
const db = require('../config/db');

// List
router.get('/', async (req, res) => {
  try {
    const { search } = req.query;
    let query = 'SELECT * FROM customers WHERE 1=1';
    const params = [];
    if (search) {
      query += ' AND (name LIKE ? OR phone LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    query += ' ORDER BY id DESC';
    const [customers] = await db.query(query, params);
    res.render('customers/index', {
      title: 'Pelanggan', activePage: 'customers',
      customers, search: search || '',
    });
  } catch (err) { res.status(500).send('Error: ' + err.message); }
});

// Form tambah
router.get('/add', (req, res) => {
  res.render('customers/form', {
    title: 'Tambah Pelanggan', activePage: 'customers',
    customer: null, action: '/customers/add',
  });
});

// Simpan
router.post('/add', async (req, res) => {
  const { name, phone, address } = req.body;
  try {
    await db.query('INSERT INTO customers (name, phone, address) VALUES (?, ?, ?)', [name, phone, address]);
    req.flash('success', 'Pelanggan berhasil ditambahkan');
    res.redirect('/customers');
  } catch (err) {
    req.flash('error', 'Gagal menambahkan pelanggan');
    res.redirect('/customers/add');
  }
});

// Form edit
router.get('/edit/:id', async (req, res) => {
  try {
    const [[customer]] = await db.query('SELECT * FROM customers WHERE id = ?', [req.params.id]);
    if (!customer) { req.flash('error', 'Pelanggan tidak ditemukan'); return res.redirect('/customers'); }
    res.render('customers/form', {
      title: 'Edit Pelanggan', activePage: 'customers',
      customer, action: `/customers/edit/${customer.id}`,
    });
  } catch (err) { res.status(500).send('Error'); }
});

// Update
router.post('/edit/:id', async (req, res) => {
  const { name, phone, address } = req.body;
  try {
    await db.query('UPDATE customers SET name = ?, phone = ?, address = ? WHERE id = ?',
      [name, phone, address, req.params.id]);
    req.flash('success', 'Pelanggan berhasil diperbarui');
    res.redirect('/customers');
  } catch (err) {
    req.flash('error', 'Gagal memperbarui pelanggan');
    res.redirect(`/customers/edit/${req.params.id}`);
  }
});

// Hapus
router.post('/delete/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM customers WHERE id = ?', [req.params.id]);
    req.flash('success', 'Pelanggan berhasil dihapus');
  } catch (err) {
    req.flash('error', 'Gagal menghapus pelanggan');
  }
  res.redirect('/customers');
});

module.exports = router;
