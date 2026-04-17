const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.get('/', async (req, res) => {
  try {
    // Statistik hari ini
    const [[todayStats]] = await db.query(`
      SELECT
        COUNT(*) as tx_count,
        COALESCE(SUM(total_price), 0) as tx_total
      FROM transactions
      WHERE DATE(created_at) = CURDATE()
    `);

    const [[{ total_products }]] = await db.query('SELECT COUNT(*) as total_products FROM products');
    const [[{ total_customers }]] = await db.query('SELECT COUNT(*) as total_customers FROM customers');
    const [[{ total_categories }]] = await db.query('SELECT COUNT(*) as total_categories FROM categories');

    // Penjualan 7 hari terakhir
    const [weeklySales] = await db.query(`
      SELECT
        DATE(created_at) as date,
        COALESCE(SUM(total_price), 0) as total
      FROM transactions
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `);

    // 5 Transaksi terakhir
    const [recentTx] = await db.query(`
      SELECT t.id, t.total_price, t.payment, t.\`change\`, t.created_at,
             u.name as kasir_name,
             COALESCE(c.name, 'Umum') as customer_name
      FROM transactions t
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN customers c ON t.customer_id = c.id
      ORDER BY t.created_at DESC
      LIMIT 5
    `);

    // Stok menipis
    const [lowStock] = await db.query(`
      SELECT p.*, cat.name as category_name
      FROM products p
      LEFT JOIN categories cat ON p.category_id = cat.id
      WHERE p.stock <= 5
      ORDER BY p.stock ASC
      LIMIT 5
    `);

    res.render('dashboard/index', {
      title: 'Dashboard',
      activePage: 'dashboard',
      todayStats,
      total_products,
      total_customers,
      total_categories,
      weeklySales: JSON.stringify(weeklySales),
      recentTx,
      lowStock,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Database Error: ' + err.message);
  }
});

module.exports = router;
