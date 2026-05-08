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
        const { login, password, server } = req.body;

        if (!login || !password || !server) {
            res.status(400).json({ error: 'MT5 login, password, and server are required.' });
            return;
        }

        const encryptedPassword = encrypt(String(password));

        // Check if user already has an active account
        const existing = await query('SELECT id FROM demo_accounts WHERE user_id = ? AND is_active = TRUE', [req.user!.id]);
        if (existing.rows.length > 0) {
            res.status(400).json({ error: 'Demo account already assigned.' });
            return;
        }

        await query(
            'INSERT INTO demo_accounts (user_id, mt5_login, mt5_password, server_name) VALUES (?, ?, ?, ?)',
            [req.user!.id, parseInt(login), encryptedPassword, server]
        );

        res.status(201).json({ message: 'MT5 demo account linked successfully!', login });
    } catch (err) {
        console.error('Demo registration error:', err);
        res.status(500).json({ error: 'Failed to link demo account' });
    }
});

// GET /api/v1/trade/demo-account
router.get('/demo-account', authenticate, async (req: Request, res: Response): Promise<void> => {
    try {
        const result = await query(
            'SELECT id, mt5_login, server_name, balance, created_at FROM demo_accounts WHERE user_id = ? AND is_active = TRUE LIMIT 1',
            [req.user!.id]
        );
        res.json(result.rows[0] || null);
    } catch (err) {
        console.error('Demo account fetch error:', err);
        res.status(500).json({ error: 'Failed to fetch demo account status' });
    }
});

// GET /api/v1/trade/account-info
router.get('/account-info', authenticate, async (req: Request, res: Response): Promise<void> => {
    try {
        const accountResult = await query(
            'SELECT * FROM demo_accounts WHERE user_id = ? AND is_active = TRUE LIMIT 1',
            [req.user!.id]
        );
        
        if (accountResult.rows.length === 0) {
            res.status(404).json({ error: 'No active demo account found' });
            return;
        }

        const account = accountResult.rows[0];
        const decryptedPassword = decrypt(account.mt5_password);

        const bridgeRes = await axios.post("http://localhost:5001/account", {
            login: account.mt5_login,
            password: decryptedPassword,
            server: account.server_name
        });

        res.json(bridgeRes.data);
    } catch (err: any) {
        console.error('Account info fetch error:', err.message);
        res.status(500).json({ error: 'Failed to fetch real-time account info' });
    }
});

// DELETE /api/v1/trade/demo-account  — disconnect/remove the demo account
router.delete('/demo-account', authenticate, async (req: Request, res: Response): Promise<void> => {
    try {
        const existing = await query(
            'SELECT id FROM demo_accounts WHERE user_id = ? AND is_active = TRUE LIMIT 1',
            [req.user!.id]
        );
        if (existing.rows.length === 0) {
            res.status(404).json({ error: 'No active demo account found.' });
            return;
        }
        await query(
            'UPDATE demo_accounts SET is_active = FALSE WHERE user_id = ? AND is_active = TRUE',
            [req.user!.id]
        );
        res.json({ message: 'Demo account disconnected successfully.' });
    } catch (err) {
        console.error('Demo account disconnect error:', err);
        res.status(500).json({ error: 'Failed to disconnect demo account' });
    }
});

export default router;
