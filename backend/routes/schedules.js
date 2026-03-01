import express from 'express';
import cron from 'node-cron';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// Store active cron jobs in memory
const activeCronJobs = new Map();

// Build cron expression from time & days
function buildCronExpression(timeStr, daysOfWeek) {
    const [hours, minutes] = timeStr.split(':');
    // Convert day numbers: 1=Mon->1, 7=Sun->0 in cron
    const days = daysOfWeek.split(',').map(d => {
        const n = parseInt(d);
        return n === 7 ? 0 : n;
    }).join(',');
    return `${minutes} ${hours} * * ${days}`;
}

// Load and register all active schedules
export async function loadSchedules() {
    try {
        // Stop existing jobs
        activeCronJobs.forEach(job => job.stop());
        activeCronJobs.clear();

        const [schedules] = await pool.query('SELECT * FROM schedules WHERE is_active = true');
        schedules.forEach(schedule => {
            registerCronJob(schedule);
        });
        console.log(`Loaded ${schedules.length} active schedules`);
    } catch (err) {
        console.error('Failed to load schedules:', err.message);
    }
}

function registerCronJob(schedule) {
    try {
        const cronExpr = schedule.cron_time;
        const job = cron.schedule(cronExpr, async () => {
            console.log(`Running schedule: ${schedule.label} - Amount: ${schedule.amount}g`);
            // Try send to ESP32
            try {
                const http = await import('node:http');
                const ip = process.env.ESP32_IP || '192.168.1.100';
                const req = http.default.request({ hostname: ip, port: 80, path: `/feed?amount=${schedule.amount}`, method: 'GET', timeout: 5000 });
                req.end();
            } catch (e) {
                console.warn('ESP32 offline during scheduled feed');
            }

            // Log to DB
            await pool.query(
                'INSERT INTO feed_history (user_id, amount, feed_type, status, note) VALUES (?, ?, "scheduled", "success", ?)',
                [schedule.user_id, schedule.amount, `ตามกำหนด: ${schedule.label}`]
            );
        });

        activeCronJobs.set(schedule.id, job);
    } catch (err) {
        console.error(`Failed to register job ${schedule.id}:`, err.message);
    }
}

// GET /api/schedules - ดูตารางทั้งหมด
router.get('/', authMiddleware, async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM schedules WHERE user_id = ? ORDER BY feed_time',
            [req.user.id]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

// POST /api/schedules - เพิ่มตาราง
router.post('/', authMiddleware, async (req, res) => {
    const { label, feed_time, amount, days_of_week = '1,2,3,4,5,6,7' } = req.body;
    if (!feed_time || !amount)
        return res.status(400).json({ message: 'กรุณากรอกข้อมูลให้ครบ' });

    try {
        const cronExpr = buildCronExpression(feed_time, days_of_week);
        const [result] = await pool.query(
            'INSERT INTO schedules (user_id, label, cron_time, feed_time, amount, days_of_week) VALUES (?, ?, ?, ?, ?, ?)',
            [req.user.id, label || 'ให้อาหาร', cronExpr, feed_time, amount, days_of_week]
        );

        // Register the new cron job
        const newSchedule = { id: result.insertId, user_id: req.user.id, label, cron_time: cronExpr, amount };
        registerCronJob(newSchedule);

        res.json({ message: 'เพิ่มตารางให้อาหารสำเร็จ', id: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

// PATCH /api/schedules/:id/toggle - เปิด/ปิด
router.patch('/:id/toggle', authMiddleware, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM schedules WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'ไม่พบตาราง' });

        const schedule = rows[0];
        const newStatus = !schedule.is_active;
        await pool.query('UPDATE schedules SET is_active = ? WHERE id = ?', [newStatus, schedule.id]);

        if (newStatus) {
            registerCronJob({ ...schedule, is_active: true });
        } else {
            const job = activeCronJobs.get(schedule.id);
            if (job) { job.stop(); activeCronJobs.delete(schedule.id); }
        }

        res.json({ message: newStatus ? 'เปิดใช้งานแล้ว' : 'ปิดใช้งานแล้ว', is_active: newStatus });
    } catch (err) {
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

// DELETE /api/schedules/:id - ลบตาราง
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const job = activeCronJobs.get(parseInt(req.params.id));
        if (job) { job.stop(); activeCronJobs.delete(parseInt(req.params.id)); }

        await pool.query('DELETE FROM schedules WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
        res.json({ message: 'ลบตารางสำเร็จ' });
    } catch (err) {
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

export default router;
