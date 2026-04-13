import { Router, Request, Response } from 'express';
import { query, decrypt, encrypt } from '../db/index.js';
import { authenticate } from '../middleware/auth.js';
import axios from 'axios';

const router = Router();
const PYTHON_BRIDGE_URL = "http://localhost:5001/trade";

// POST /api/v1/trade/buy
router.post('/buy', authenticate, async (req: Request, res: Response): Promise<void> => {
    try {
        const { volume, sl, tp } = req.body;
        
        // 1. Get demo account for user
        const accountResult = await query(
            'SELECT * FROM demo_accounts WHERE user_id = ? AND is_active = TRUE LIMIT 1',
            [req.user!.id]
        );
        
        if (accountResult.rows.length === 0) {
            res.status(400).json({ error: 'No active demo account found. Please request one first.' });
            return;
        }
        
        const account = accountResult.rows[0];
        const decryptedPassword = decrypt(account.mt5_password);
        
        // 2. Send request to Python bridge
        const bridgeRes = await axios.post(PYTHON_BRIDGE_URL, {
            login: account.mt5_login,
            password: decryptedPassword,
            server: account.server_name,
            type: 'BUY',
            volume,
            sl,
            tp
        });
        
        const tradeData = bridgeRes.data;
        
        // 3. Save trade to database
        const insertRes = await query(
            `INSERT INTO live_trades (user_id, demo_account_id, mt5_ticket, symbol, type, volume, open_price, sl, tp, status)
             VALUES (?, ?, ?, ?, 'BUY', ?, ?, ?, ?, 'OPEN')`,
            [req.user!.id, account.id, tradeData.ticket, 'XAUUSD', volume, tradeData.price, sl || null, tp || null]
        );
        
        res.status(201).json({ 
            message: 'BUY order executed on MT5', 
            ticket: tradeData.ticket,
            price: tradeData.price
        });
        
    } catch (err: any) {
        console.error('MT5 BUY Error:', err.message);
        res.status(err.response?.status || 500).json({ 
            error: err.response?.data?.error || 'Failed to execute MT5 BUY trade' 
        });
    }
});

// POST /api/v1/trade/sell
router.post('/sell', authenticate, async (req: Request, res: Response): Promise<void> => {
    try {
        const { volume, sl, tp } = req.body;
        
        const accountResult = await query(
            'SELECT * FROM demo_accounts WHERE user_id = ? AND is_active = TRUE LIMIT 1',
            [req.user!.id]
        );
        
        if (accountResult.rows.length === 0) {
            res.status(400).json({ error: 'No active demo account found.' });
            return;
        }
        
        const account = accountResult.rows[0];
        const decryptedPassword = decrypt(account.mt5_password);
        
        const bridgeRes = await axios.post(PYTHON_BRIDGE_URL, {
            login: account.mt5_login,
            password: decryptedPassword,
            server: account.server_name,
            type: 'SELL',
            volume,
            sl,
            tp
        });
        
        const tradeData = bridgeRes.data;
        
        const insertRes = await query(
            `INSERT INTO live_trades (user_id, demo_account_id, mt5_ticket, symbol, type, volume, open_price, sl, tp, status)
             VALUES (?, ?, ?, ?, 'SELL', ?, ?, ?, ?, 'OPEN')`,
            [req.user!.id, account.id, tradeData.ticket, 'XAUUSD', volume, tradeData.price, sl || null, tp || null]
        );
        
        res.status(201).json({ 
            message: 'SELL order executed on MT5', 
            ticket: tradeData.ticket,
            price: tradeData.price
        });
        
    } catch (err: any) {
        console.error('MT5 SELL Error:', err.message);
        res.status(err.response?.status || 500).json({ 
            error: err.response?.data?.error || 'Failed to execute MT5 SELL trade' 
        });
    }
});

// POST /api/v1/trade/request-demo
router.post('/request-demo', authenticate, async (req: Request, res: Response): Promise<void> => {
    try {
        // Option B: Auto-demo generation (mock for now, usually calls broker API)
        // In this demo, we just assign a pre-existing or generic login
        const login = 12345678; // Random mock login
        const password = "DemoPassword123";
        const encryptedPassword = encrypt(password);
        
        // Check if user already has one
        const existing = await query('SELECT id FROM demo_accounts WHERE user_id = ?', [req.user!.id]);
        if (existing.rows.length > 0) {
            res.status(400).json({ error: 'Demo account already assigned.' });
            return;
        }

        await query(
            'INSERT INTO demo_accounts (user_id, mt5_login, mt5_password) VALUES (?, ?, ?)',
            [req.user!.id, login, encryptedPassword]
        );
        
        res.status(201).json({ message: 'Demo account created successfully!', login });
    } catch (err) {
        console.error('Demo registration error:', err);
        res.status(500).json({ error: 'Failed to create demo account' });
    }
});

// GET /api/v1/trade/demo-account
router.get('/demo-account', authenticate, async (req: Request, res: Response): Promise<void> => {
    try {
        console.log('[DEBUG] Fetching demo status for user id:', req.user?.id);
        const result = await query(
            'SELECT mt5_login, server_name, balance, created_at FROM demo_accounts WHERE user_id = ? AND is_active = TRUE LIMIT 1',
            [req.user!.id]
        );
        res.json(result.rows[0] || null);
    } catch (err) {
        console.error('Demo account fetch error:', err);
        res.status(500).json({ error: 'Failed to fetch demo account status' });
    }
});

export default router;
