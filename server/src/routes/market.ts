import { Router, Request, Response } from 'express';
import { query } from '../db/index.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

// GET /api/v1/market/listings - All active listings
router.get('/listings', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const purity = req.query.purity as string;
    const minQty = req.query.minQty as string;
    const sortBy = req.query.sortBy as string || 'created_at';

    let sql = `
      SELECT pl.*, u.first_name as seller_first_name, u.last_name as seller_last_name, u.company_name as seller_company
      FROM physical_listings pl
      JOIN users u ON pl.seller_id = u.id
      WHERE pl.status = 'ACTIVE' AND pl.available_quantity_grams > 0
    `;
    const params: unknown[] = [];
    let paramIndex = 1;

    if (purity) {
      sql += ` AND pl.purity >= $${paramIndex++}`;
      params.push(parseFloat(purity));
    }
    if (minQty) {
      sql += ` AND pl.available_quantity_grams >= $${paramIndex++}`;
      params.push(parseFloat(minQty));
    }

    sql += ` ORDER BY pl.${sortBy === 'premium' ? 'premium_per_gram' : 'created_at'} DESC`;
    sql += ' LIMIT 50';

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Listings error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/v1/market/listings - Create a listing
router.post('/listings', authenticate, authorize('PARTNER', 'ADMIN'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, description, purity, totalQuantityGrams, premiumPerGram, location, deliveryTerms } = req.body;

    if (!title || !purity || !totalQuantityGrams) {
      res.status(400).json({ error: 'Title, purity, and quantity are required' });
      return;
    }

    const insertResult = await query(
      `INSERT INTO physical_listings (seller_id, title, description, purity, total_quantity_grams, available_quantity_grams, premium_per_gram, location, delivery_terms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user!.id, title, description, purity, totalQuantityGrams, totalQuantityGrams, premiumPerGram || 0, location, deliveryTerms]
    );

    const selectResult = await query(`SELECT * FROM physical_listings WHERE id = ?`, [insertResult.insertId]);

    res.status(201).json(selectResult.rows[0]);
  } catch (err) {
    console.error('Create listing error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/v1/market/my-listings - Get user's own listings
router.get('/my-listings', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await query(
      'SELECT * FROM physical_listings WHERE seller_id = $1 ORDER BY created_at DESC',
      [req.user!.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('My listings error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/v1/market/reserve - Reserve from a listing
router.post('/reserve', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { listingId, quantityGrams, notes } = req.body;

    if (!listingId || !quantityGrams) {
      res.status(400).json({ error: 'listingId and quantityGrams are required' });
      return;
    }

    // Check listing availability
    const listing = await query(
      'SELECT * FROM physical_listings WHERE id = $1 AND status = \'ACTIVE\'',
      [listingId]
    );

    if (listing.rows.length === 0) {
      res.status(404).json({ error: 'Listing not found or not active' });
      return;
    }

    const l = listing.rows[0];
    if (parseFloat(l.available_quantity_grams) < quantityGrams) {
      res.status(400).json({ error: 'Insufficient available quantity' });
      return;
    }

    // Create reservation and reduce available quantity
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h expiry

    const insertResult = await query(
      `INSERT INTO reservations (listing_id, buyer_id, seller_id, reserved_quantity_grams, premium_per_gram, notes, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [listingId, req.user!.id, l.seller_id, quantityGrams, l.premium_per_gram, notes || null, expiresAt]
    );

    const selectResult = await query(`SELECT * FROM reservations WHERE id = ?`, [insertResult.insertId]);

    // Update listing available quantity
    await query(
      'UPDATE physical_listings SET available_quantity_grams = available_quantity_grams - ? WHERE id = ?',
      [quantityGrams, listingId]
    );

    res.status(201).json(selectResult.rows[0]);
  } catch (err) {
    console.error('Reserve error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/v1/market/reservations - Get user's reservations
router.get('/reservations', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await query(
      `SELECT r.*, pl.title as listing_title, pl.purity
       FROM reservations r
       JOIN physical_listings pl ON r.listing_id = pl.id
       WHERE r.buyer_id = $1 OR r.seller_id = $1
       ORDER BY r.created_at DESC`,
      [req.user!.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Reservations error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
