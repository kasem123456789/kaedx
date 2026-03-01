import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { MdPets, MdLock, MdPerson, MdEmail, MdBadge, MdVisibility, MdVisibilityOff } from 'react-icons/md';
import { API_BASE } from '../context/AuthContext';

export default function Register() {
    const [form, setForm] = useState({
        username: '',
        password: '',
        confirmPassword: '',
        full_name: '',
        email: ''
    });
    const [showPass, setShowPass] = useState(false);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const { username, password, confirmPassword, full_name, email } = form;

        if (!username || !password || !confirmPassword) {
            return toast.error('กรุณากรอกข้อมูลที่จำเป็นให้ครบ');
        }

        if (password !== confirmPassword) {
            return toast.error('รหัสผ่านไม่ตรงกัน');
        }

        setLoading(true);
        try {
            await axios.post(`${API_BASE}/auth/register`, {
                username,
                password,
                full_name,
                email
            });
            toast.success('สมัครสมาชิกสำเร็จ! กรุณาเข้าสู่ระบบ');
            navigate('/login');
        } catch (err) {
            toast.error(err.response?.data?.message || 'การสมัครสมาชิกล้มเหลว');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-bg">
                <div className="login-orb orb1" />
                <div className="login-orb orb2" />
                <div className="login-orb orb3" />
            </div>

            <div className="login-card" style={{ maxWidth: '480px' }}>
                <div className="login-header">
                    <div className="login-icon-wrap">
                        <MdPets size={36} className="login-icon" />
                    </div>
                    <h1>สมัครสมาชิก</h1>
                    <p>สร้างบัญชีเพื่อเริ่มต้นใช้งานระบบ</p>
                </div>

                <form onSubmit={handleSubmit} className="login-form">
                    <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div className="form-group">
                            <label>ชื่อ-นามสกุล</label>
                            <div className="input-wrap">
                                <MdBadge className="input-icon" />
                                <input
                                    name="full_name"
                                    type="text"
                                    placeholder="ชื่อของคุณ"
                                    value={form.full_name}
                                    onChange={handleChange}
                                    style={{ paddingLeft: '44px' }}
                                />
                            </div>
                        </div>
                        <div className="form-group">
                            <label>ชื่อผู้ใช้ *</label>
                            <div className="input-wrap">
                                <MdPerson className="input-icon" />
                                <input
                                    name="username"
                                    type="text"
                                    placeholder="Username"
                                    value={form.username}
                                    onChange={handleChange}
                                    style={{ paddingLeft: '44px' }}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="form-group">
                        <label>อีเมล</label>
                        <div className="input-wrap">
                            <MdEmail className="input-icon" />
                            <input
                                name="email"
                                type="email"
                                placeholder="example@mail.com"
                                value={form.email}
                                onChange={handleChange}
                                style={{ paddingLeft: '44px' }}
                            />
                        </div>
                    </div>

                    <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div className="form-group">
                            <label>รหัสผ่าน *</label>
                            <div className="input-wrap">
                                <MdLock className="input-icon" />
                                <input
                                    name="password"
                                    type={showPass ? 'text' : 'password'}
                                    placeholder="Password"
                                    value={form.password}
                                    onChange={handleChange}
                                    style={{ paddingLeft: '44px' }}
                                />
                            </div>
                        </div>
                        <div className="form-group">
                            <label>ยืนยันรหัสผ่าน *</label>
                            <div className="input-wrap">
                                <MdLock className="input-icon" />
                                <input
                                    name="confirmPassword"
                                    type={showPass ? 'text' : 'password'}
                                    placeholder="Confirm"
                                    value={form.confirmPassword}
                                    onChange={handleChange}
                                    style={{ paddingLeft: '44px' }}
                                />
                                <button type="button" className="eye-btn" onClick={() => setShowPass(!showPass)}>
                                    {showPass ? <MdVisibilityOff /> : <MdVisibility />}
                                </button>
                            </div>
                        </div>
                    </div>

                    <button type="submit" className="login-btn" disabled={loading} style={{ marginTop: '10px' }}>
                        {loading ? <span className="spinner-sm" /> : 'สร้างบัญชีสมาชิก'}
                    </button>
                </form>

                <div className="login-hint">
                    <span>มีบัญชีอยู่แล้ว? </span>
                    <Link to="/login" style={{ color: 'var(--orange)', textDecoration: 'none', fontWeight: '600' }}>เข้าสู่ระบบที่นี่</Link>
                </div>
            </div>
        </div>
    );
}
