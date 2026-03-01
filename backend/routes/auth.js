import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db.js';

const router = express.Router();

// POST /api/auth/login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password)
        return res.status(400).json({ message: 'กรุณากรอก username และ password' });

    try {
        const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
        if (rows.length === 0)
            return res.status(401).json({ message: 'ไม่พบผู้ใช้งาน' });

        const user = rows[0];
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch)
            return res.status(401).json({ message: 'รหัสผ่านไม่ถูกต้อง' });

        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                full_name: user.full_name,
                email: user.email,
                role: user.role
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในระบบ' });
    }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
    const { username, password, full_name, email } = req.body;
    if (!username || !password)
        return res.status(400).json({ message: 'กรุณากรอกข้อมูลให้ครบ' });

    try {
        const hashed = await bcrypt.hash(password, 10);
        await pool.query(
            'INSERT INTO users (username, password, full_name, email) VALUES (?, ?, ?, ?)',
            [username, hashed, full_name || '', email || '']
        );
        res.json({ message: 'สร้างบัญชีสำเร็จ' });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY')
            return res.status(409).json({ message: 'Username นี้ถูกใช้แล้ว' });
        console.error(err);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในระบบ' });
    }
});

// GET /api/auth/me
router.get('/me', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ message: 'Unauthorized' });

    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const [rows] = await pool.query('SELECT id, username, full_name, email, role FROM users WHERE id = ?', [decoded.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'ไม่พบผู้ใช้' });
        res.json(rows[0]);
    } catch (err) {
        res.status(401).json({ message: 'Token ไม่ถูกต้อง' });
    }
});

export default router;
