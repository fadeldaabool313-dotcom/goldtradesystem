import { Router, Request, Response } from 'express';
import { query, decrypt } from '../db/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import axios from 'axios';

const PYTHON_BRIDGE_CLOSE_URL = "http://localhost:5001/close";

const router = Router();

// GET /api/v1/trading/positions - Get user's open positions
router.get('/positions', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await query(
      `SELECT * FROM live_trades WHERE user_id = ? AND status = 'OPEN' ORDER BY created_at DESC`,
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
      `SELECT * FROM live_trades WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`,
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
    // 1. Get trade and demo account details
    const tradeResult = await query(
      `SELECT t.*, d.mt5_login, d.mt5_password, d.server_name 
       FROM live_trades t
       JOIN demo_accounts d ON t.demo_account_id = d.id
       WHERE t.id = ? AND t.user_id = ? AND t.status = 'OPEN'`,
      [req.params.id, req.user!.id]
    );

    if (tradeResult.rows.length === 0) {
      res.status(404).json({ error: 'Trade not found or already closed' });
      return;
    }

    const trade = tradeResult.rows[0];
    const decryptedPassword = decrypt(trade.mt5_password);

    // 2. Call Python bridge to close the position on MT5
    const bridgeRes = await axios.post(PYTHON_BRIDGE_CLOSE_URL, {
      login: trade.mt5_login,
      password: decryptedPassword,
      server: trade.server_name,
      ticket: trade.mt5_ticket,
      symbol: trade.symbol
    });

    const closePrice = bridgeRes.data.close_price;

    // 3. Update database
    const updateResult = await query(
      `UPDATE live_trades SET status = 'CLOSED', close_price = ?, closed_at = NOW(),
       pnl = CASE WHEN type = 'BUY' THEN (? - open_price) * volume * 100
                   ELSE (open_price - ?) * volume * 100 END
       WHERE id = ?`,
      [closePrice, closePrice, closePrice, req.params.id]
    );

    const selectResult = await query(`SELECT * FROM live_trades WHERE id = ?`, [req.params.id]);
    res.json(selectResult.rows[0]);
  } catch (err: any) {
    console.error('Close error:', err.message);
    res.status(err.response?.status || 500).json({ 
      error: err.response?.data?.error || 'Failed to close MT5 trade' 
    });
  }
});

export default router;
