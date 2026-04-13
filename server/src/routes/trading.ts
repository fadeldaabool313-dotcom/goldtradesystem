import { Router, Request, Response } from 'express';
import { query } from '../db/index.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

// GET /api/v1/trading/positions - Get user's open positions
router.get('/positions', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await query(
      `SELECT * FROM trades WHERE user_id = $1 AND status = 'OPEN' ORDER BY opened_at DESC`,
      [req.user!.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Positions error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/v1/trading/history - Trade history
router.get('/history', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;
    const result = await query(
      `SELECT * FROM trades WHERE user_id = ? ORDER BY opened_at DESC LIMIT ? OFFSET ?`,
      [req.user!.id, limit, offset]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('History error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/v1/trading/order - Place a new trade
router.post('/order', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { symbol = 'XAUUSD', side, orderType, volume, price, takeProfit, stopLoss } = req.body;

    if (!side || !orderType || !volume) {
      res.status(400).json({ error: 'side, orderType, and volume are required' });
      return;
    }

    // In production, this would call MetaApi to place the order on MT5
    // For now, we record it in the database with a simulated open price
    const openPrice = price || 2350.00; // Will be replaced by live MT5 price

    const insertResult = await query(
      `INSERT INTO trades (user_id, symbol, side, order_type, volume, open_price, take_profit, stop_loss, status, opened_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'OPEN', NOW())`,
      [req.user!.id, symbol, side, orderType, volume, openPrice, takeProfit || null, stopLoss || null]
    );

    const selectResult = await query(`SELECT * FROM trades WHERE id = ?`, [insertResult.insertId]);

    res.status(201).json(selectResult.rows[0]);
  } catch (err) {
    console.error('Order error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/v1/trading/order/:id - Modify TP/SL
router.put('/order/:id', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { takeProfit, stopLoss } = req.body;
    const updateResult = await query(
      `UPDATE trades SET take_profit = COALESCE(?, take_profit), stop_loss = COALESCE(?, stop_loss)
       WHERE id = ? AND user_id = ? AND status = 'OPEN'`,
      [takeProfit, stopLoss, req.params.id, req.user!.id]
    );

    if (updateResult.rowCount === 0) {
      res.status(404).json({ error: 'Trade not found or already closed' });
      return;
    }

    const selectResult = await query(`SELECT * FROM trades WHERE id = ?`, [req.params.id]);
    res.json(selectResult.rows[0]);
  } catch (err) {
    console.error('Modify error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/v1/trading/order/:id - Close position
router.delete('/order/:id', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const closePrice = parseFloat(req.query.closePrice as string) || 2350.00;
    const updateResult = await query(
      `UPDATE trades SET status = 'CLOSED', close_price = ?, closed_at = NOW(),
       pnl = CASE WHEN side = 'BUY' THEN (? - open_price) * volume * 100
                   ELSE (open_price - ?) * volume * 100 END
       WHERE id = ? AND user_id = ? AND status = 'OPEN'`,
      [closePrice, closePrice, closePrice, req.params.id, req.user!.id]
    );

    if (updateResult.rowCount === 0) {
      res.status(404).json({ error: 'Trade not found or already closed' });
      return;
    }

    const selectResult = await query(`SELECT * FROM trades WHERE id = ?`, [req.params.id]);
    res.json(selectResult.rows[0]);
  } catch (err) {
    console.error('Close error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
