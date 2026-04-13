import { Router, Request, Response } from 'express';
import { query } from '../db/index.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

// GET /api/v1/admin/users - List all users
router.get('/users', authenticate, authorize('ADMIN'), async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await query(
      `SELECT id, email, first_name, last_name, phone, company_name, location, role, kyc_status, is_active, created_at
       FROM users ORDER BY created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Admin users error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/v1/admin/kyc-pending - KYC pending users
router.get('/kyc-pending', authenticate, authorize('ADMIN'), async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.company_name, u.kyc_status, u.created_at,
              JSON_ARRAYAGG(JSON_OBJECT('id', kd.id, 'type', kd.document_type, 'url', kd.file_url, 'status', kd.status)) as documents
       FROM users u
       LEFT JOIN kyc_documents kd ON u.id = kd.user_id
       WHERE u.kyc_status = 'PENDING'
       GROUP BY u.id
       ORDER BY u.created_at ASC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('KYC pending error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/v1/admin/kyc-approve/:userId
router.put('/kyc-approve/:userId', authenticate, authorize('ADMIN'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const result = await query(
      `UPDATE users SET kyc_status = 'APPROVED', role = 'PARTNER', updated_at = NOW() WHERE id = ?`,
      [userId]
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const selectRes = await query(`SELECT id, email, kyc_status, role FROM users WHERE id = ?`, [userId]);

    // Create notification for user
    await query(
      `INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'KYC Approved', 'Your KYC verification has been approved. You now have Partner access.', 'success')`,
      [userId]
    );

    res.json(selectRes.rows[0]);
  } catch (err) {
    console.error('KYC approve error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/v1/admin/kyc-reject/:userId
router.put('/kyc-reject/:userId', authenticate, authorize('ADMIN'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;
    const result = await query(
      `UPDATE users SET kyc_status = 'REJECTED', updated_at = NOW() WHERE id = ?`,
      [userId]
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const selectRes = await query(`SELECT id, email, kyc_status FROM users WHERE id = ?`, [userId]);

    await query(
      `INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'KYC Rejected', ?, 'error')`,
      [userId, reason || 'Your KYC verification was rejected. Please resubmit your documents.']
    );

    res.json(selectRes.rows[0]);
  } catch (err) {
    console.error('KYC reject error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/v1/admin/stats - Dashboard stats
router.get('/stats', authenticate, authorize('ADMIN'), async (req: Request, res: Response): Promise<void> => {
  try {
    const [usersCount, listingsCount, tradesCount, pendingKyc] = await Promise.all([
      query('SELECT COUNT(*) as count FROM users'),
      query("SELECT COUNT(*) as count FROM physical_listings WHERE status = 'ACTIVE'"),
      query('SELECT COUNT(*) as count FROM trades'),
      query("SELECT COUNT(*) as count FROM users WHERE kyc_status = 'PENDING'"),
    ]);

    res.json({
      totalUsers: parseInt(usersCount.rows[0].count),
      activeListings: parseInt(listingsCount.rows[0].count),
      totalTrades: parseInt(tradesCount.rows[0].count),
      pendingKyc: parseInt(pendingKyc.rows[0].count),
    });
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/v1/admin/trades - Monitor all live trades
router.get('/trades', authenticate, authorize('ADMIN'), async (req: Request, res: Response): Promise<void> => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;
    
    const result = await query(
      `SELECT lt.*, u.email as user_email, u.first_name, u.last_name 
       FROM live_trades lt
       JOIN users u ON lt.user_id = u.id
       ORDER BY lt.open_time DESC
       LIMIT ? OFFSET ?`,
      [limit, offset]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Admin trades fetch error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
