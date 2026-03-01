import express from 'express';
import fetch from 'node:http';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import dotenv from 'dotenv';
dotenv.config();

const router = express.Router();

// Helper: send HTTP command to ESP32
async function sendEsp32Command(path) {
    return new Promise((resolve, reject) => {
        const ip = process.env.ESP32_IP || '192.168.1.100';
        const options = {
            hostname: ip,
            port: 80,
            path: path,
            method: 'GET',
            timeout: 5000
        };
        const req = fetch.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => resolve(data));
        });
        req.on('error', reject);
        req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
        req.end();
    });
}

// POST /api/feed/manual - สั่งปล่อยอาหาร
router.post('/manual', authMiddleware, async (req, res) => {
    const { amount = 50 } = req.body;

    try {
        // Send command to ESP32
        let esp32Status = 'success';
        try {
            await sendEsp32Command(`/feed?amount=${amount}`);
        } catch (e) {
            esp32Status = 'esp32_offline';
            console.warn('ESP32 offline, logging feed anyway:', e.message);
        }

        // Log to DB
        await pool.query(
            'INSERT INTO feed_history (user_id, amount, feed_type, status, note) VALUES (?, ?, "manual", ?, ?)',
            [req.user.id, amount, esp32Status === 'success' ? 'success' : 'failed', esp32Status === 'success' ? 'ปล่อยอาหารสำเร็จ' : 'ESP32 ออฟไลน์']
        );

        res.json({ message: 'ส่งคำสั่งปล่อยอาหารแล้ว', amount, status: esp32Status });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

// GET /api/feed/history - ประวัติการให้อาหาร
router.get('/history', authMiddleware, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 20;
        const [rows] = await pool.query(
            `SELECT fh.*, u.username FROM feed_history fh 
       LEFT JOIN users u ON fh.user_id = u.id 
       ORDER BY fh.created_at DESC LIMIT ?`,
            [limit]
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

export default router;
