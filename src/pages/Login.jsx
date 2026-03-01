import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { MdPets, MdLock, MdPerson, MdVisibility, MdVisibilityOff } from 'react-icons/md';

export default function Login() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!username || !password) return toast.error('กรุณากรอกข้อมูลให้ครบ');
        setLoading(true);
        try {
            await login(username, password);
            toast.success('เข้าสู่ระบบสำเร็จ!');
            navigate('/');
        } catch (err) {
            toast.error(err.response?.data?.message || 'เข้าสู่ระบบไม่สำเร็จ');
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

            <div className="login-card">
                <div className="login-header">
                    <div className="login-icon-wrap">
                        <MdPets size={36} className="login-icon" />
                    </div>
                    <h1>Pet Feeder</h1>
                    <p>ระบบให้อาหารสัตว์เลี้ยงอัตโนมัติ</p>
                </div>

                <form onSubmit={handleSubmit} className="login-form">
                    <div className="form-group">
                        <label>ชื่อผู้ใช้</label>
                        <div className="input-wrap">
                            <MdPerson className="input-icon" />
                            <input
                                type="text"
                                placeholder="กรอก username"
                                value={username}
                                onChange={e => setUsername(e.target.value)}
                                autoComplete="username"
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>รหัสผ่าน</label>
                        <div className="input-wrap">
                            <MdLock className="input-icon" />
                            <input
                                type={showPass ? 'text' : 'password'}
                                placeholder="กรอก password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                autoComplete="current-password"
                            />
                            <button type="button" className="eye-btn" onClick={() => setShowPass(!showPass)}>
                                {showPass ? <MdVisibilityOff /> : <MdVisibility />}
                            </button>
                        </div>
                    </div>

                    <button type="submit" className="login-btn" disabled={loading}>
                        {loading ? <span className="spinner-sm" /> : 'เข้าสู่ระบบ'}
                    </button>
                </form>

                <div className="login-hint">
                    <small>ค่าเริ่มต้น: admin / password</small>
                    <div style={{ marginTop: '12px' }}>
                        <span>ยังไม่มีบัญชี? </span>
                        <Link to="/register" style={{ color: 'var(--orange)', textDecoration: 'none', fontWeight: '600' }}>สมัครสมาชิกที่นี่</Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
