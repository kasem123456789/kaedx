import express from 'express';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// GET /api/status - ดูสถานะอาหารและน้ำ
router.get('/', authMiddleware, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM sensor_status ORDER BY id DESC LIMIT 1');
        if (rows.length === 0) {
            return res.json({ food_level: 0, water_level: 0, food_kg: 0, water_ml: 0 });
        }
        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

// POST /api/status - ESP32 อัพเดทสถานะ (ไม่ต้อง auth สำหรับ ESP32)
router.post('/', async (req, res) => {
    const { food_level, water_level, food_kg, water_ml, temperature, humidity } = req.body;

    try {
        const [rows] = await pool.query('SELECT id FROM sensor_status LIMIT 1');

        if (rows.length === 0) {
            await pool.query(
                'INSERT INTO sensor_status (food_level, water_level, food_kg, water_ml, temperature, humidity) VALUES (?, ?, ?, ?, ?, ?)',
                [food_level ?? 0, water_level ?? 0, food_kg ?? 0, water_ml ?? 0, temperature ?? null, humidity ?? null]
            );
        } else {
            await pool.query(
                'UPDATE sensor_status SET food_level=?, water_level=?, food_kg=?, water_ml=?, temperature=?, humidity=? WHERE id=?',
                [food_level ?? 0, water_level ?? 0, food_kg ?? 0, water_ml ?? 0, temperature ?? null, humidity ?? null, rows[0].id]
            );
        }

        res.json({ message: 'อัพเดทสถานะสำเร็จ' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

export default router;
