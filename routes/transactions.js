const express = require('express');
const router = express.Router();
const db = require('../config/db');

// ── Riwayat Transaksi ─────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { from, to } = req.query;
    let query = `
      SELECT t.id, t.total_price, t.payment, t.\`change\`, t.created_at,
             u.name as kasir_name,
             COALESCE(c.name, 'Umum') as customer_name,
             COUNT(td.id) as item_count
      FROM transactions t
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN customers c ON t.customer_id = c.id
      LEFT JOIN transaction_details td ON td.transaction_id = t.id
      WHERE 1=1
    `;
    const params = [];
    if (from) { query += ' AND DATE(t.created_at) >= ?'; params.push(from); }
    if (to)   { query += ' AND DATE(t.created_at) <= ?'; params.push(to); }
    query += ' GROUP BY t.id ORDER BY t.created_at DESC';

    const [transactions] = await db.query(query, params);

    let totalQuery = 'SELECT COALESCE(SUM(total_price), 0) as grand_total FROM transactions WHERE 1=1';
    const totalParams = [];
    if (from) { totalQuery += ' AND DATE(created_at) >= ?'; totalParams.push(from); }
    if (to)   { totalQuery += ' AND DATE(created_at) <= ?'; totalParams.push(to); }
    const [[totals]] = await db.query(totalQuery, totalParams);

    res.render('transactions/index', {
      title: 'Riwayat Transaksi', activePage: 'transactions',
      transactions, grand_total: totals.grand_total,
      from: from || '', to: to || '',
    });
  } catch (err) { res.status(500).send('Error: ' + err.message); }
});

// ── Halaman Kasir (POS) ───────────────────────────────────
router.get('/kasir', async (req, res) => {
  try {
    const [products] = await db.query(`
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.stock > 0
      ORDER BY c.name, p.name
    `);

    const [customers] = await db.query('SELECT id, name, phone FROM customers ORDER BY name');
    const [users]     = await db.query('SELECT id, name, role FROM users ORDER BY name');
    const [categories] = await db.query('SELECT * FROM categories ORDER BY name');

    res.render('transactions/kasir', {
      title: 'Kasir — POS Terminal',
      activePage: 'kasir',
      layout: 'layouts/kasir',
      products,
      customers,
      users,
      categories,
    });
  } catch (err) { res.status(500).send('Error: ' + err.message); }
});

// ── Proses Transaksi ─────────────────────────────────────
router.post('/kasir', async (req, res) => {
  const { user_id, customer_id, payment, cart } = req.body;

  if (!cart || !user_id || !payment) {
    req.flash('error', 'Data transaksi tidak lengkap');
    return res.redirect('/transactions/kasir');
  }

  let cartItems;
  try { cartItems = JSON.parse(cart); } catch {
    req.flash('error', 'Data keranjang tidak valid');
    return res.redirect('/transactions/kasir');
  }

  if (!cartItems || cartItems.length === 0) {
    req.flash('error', 'Keranjang belanja kosong');
    return res.redirect('/transactions/kasir');
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const total_price = cartItems.reduce((sum, item) => sum + Number(item.subtotal), 0);
    const change = parseFloat(payment) - total_price;

    const [txResult] = await conn.query(
      'INSERT INTO transactions (user_id, customer_id, total_price, payment, `change`) VALUES (?, ?, ?, ?, ?)',
      [user_id, customer_id || null, total_price, parseFloat(payment), change]
    );
    const tx_id = txResult.insertId;

    for (const item of cartItems) {
      await conn.query(
        'INSERT INTO transaction_details (transaction_id, product_id, quantity, price, subtotal) VALUES (?, ?, ?, ?, ?)',
        [tx_id, item.id, item.quantity, item.price, item.subtotal]
      );
      await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [item.quantity, item.id]);
    }

    await conn.commit();
    conn.release();
    req.flash('success', `Transaksi #${tx_id} berhasil disimpan!`);
    res.redirect(`/transactions/${tx_id}`);
  } catch (err) {
    await conn.rollback();
    conn.release();
    req.flash('error', 'Gagal memproses transaksi: ' + err.message);
    res.redirect('/transactions/kasir');
  }
});

// ── Detail Transaksi ──────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const [[transaction]] = await db.query(`
      SELECT t.*, u.name as kasir_name,
             COALESCE(c.name, 'Umum') as customer_name,
             c.phone as customer_phone
      FROM transactions t
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN customers c ON t.customer_id = c.id
      WHERE t.id = ?
    `, [req.params.id]);

    if (!transaction) {
      req.flash('error', 'Transaksi tidak ditemukan');
      return res.redirect('/transactions');
    }

    const [details] = await db.query(`
      SELECT td.*, p.name as product_name
      FROM transaction_details td
      LEFT JOIN products p ON td.product_id = p.id
      WHERE td.transaction_id = ?
    `, [req.params.id]);

    res.render('transactions/detail', {
      title: `Transaksi #${transaction.id}`,
      activePage: 'transactions',
      transaction,
      details,
    });
  } catch (err) { res.status(500).send('Error: ' + err.message); }
});

module.exports = router;
