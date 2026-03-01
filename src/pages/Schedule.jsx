import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth, API_BASE } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { MdAdd, MdDelete, MdToggleOn, MdToggleOff, MdSchedule } from 'react-icons/md';

const DAYS = [
    { value: '1', label: 'จ' },
    { value: '2', label: 'อ' },
    { value: '3', label: 'พ' },
    { value: '4', label: 'พฤ' },
    { value: '5', label: 'ศ' },
    { value: '6', label: 'ส' },
    { value: '7', label: 'อา' },
];

export default function Schedule() {
    const { token } = useAuth();
    const [schedules, setSchedules] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({
        label: '',
        feed_time: '08:00',
        amount: 50,
        days_of_week: '1,2,3,4,5,6,7',
    });
    const [selectedDays, setSelectedDays] = useState(['1', '2', '3', '4', '5', '6', '7']);
    const [loading, setLoading] = useState(false);

    const fetchSchedules = async () => {
        try {
            const res = await axios.get(`${API_BASE}/schedules`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setSchedules(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => { fetchSchedules(); }, []);

    const toggleDay = (d) => {
        setSelectedDays(prev =>
            prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]
        );
    };

    const handleAdd = async () => {
        if (!form.feed_time || !form.amount) return toast.error('กรุณากรอกข้อมูลให้ครบ');
        if (selectedDays.length === 0) return toast.error('กรุณาเลือกวันอย่างน้อย 1 วัน');
        setLoading(true);
        try {
            await axios.post(`${API_BASE}/schedules`, {
                ...form,
                days_of_week: selectedDays.sort().join(','),
            }, { headers: { Authorization: `Bearer ${token}` } });
            toast.success('เพิ่มกำหนดการสำเร็จ!');
            setShowForm(false);
            setForm({ label: '', feed_time: '08:00', amount: 50, days_of_week: '1,2,3,4,5,6,7' });
            setSelectedDays(['1', '2', '3', '4', '5', '6', '7']);
            fetchSchedules();
        } catch (err) {
            toast.error(err.response?.data?.message || 'เกิดข้อผิดพลาด');
        } finally {
            setLoading(false);
        }
    };

    const toggleSchedule = async (id) => {
        try {
            const res = await axios.patch(`${API_BASE}/schedules/${id}/toggle`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success(res.data.message);
            fetchSchedules();
        } catch (err) {
            toast.error('เกิดข้อผิดพลาด');
        }
    };

    const deleteSchedule = async (id) => {
        if (!confirm('ต้องการลบกำหนดการนี้ใช่ไหม?')) return;
        try {
            await axios.delete(`${API_BASE}/schedules/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('ลบสำเร็จ');
            fetchSchedules();
        } catch (err) {
            toast.error('เกิดข้อผิดพลาด');
        }
    };

    const formatDays = (daysStr) => {
        if (!daysStr) return '';
        const dayMap = { '1': 'จ', '2': 'อ', '3': 'พ', '4': 'พฤ', '5': 'ศ', '6': 'ส', '7': 'อา' };
        return daysStr.split(',').map(d => dayMap[d]).join(' ');
    };

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">⏰ ตั้งเวลาให้อาหาร</h1>
                    <p className="page-subtitle">จัดการกำหนดการอาหารอัตโนมัติ</p>
                </div>
                <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
                    <MdAdd size={20} /> เพิ่มกำหนดการ
                </button>
            </div>

            {/* Add Form */}
            {showForm && (
                <div className="card form-card animate-in">
                    <h3 className="card-title">📋 กำหนดการใหม่</h3>
                    <div className="form-row">
                        <div className="form-group">
                            <label>ชื่อกำหนดการ</label>
                            <input
                                type="text"
                                placeholder="เช่น มื้อเช้า"
                                value={form.label}
                                onChange={e => setForm({ ...form, label: e.target.value })}
                                className="form-input"
                            />
                        </div>
                        <div className="form-group">
                            <label>เวลา</label>
                            <input
                                type="time"
                                value={form.feed_time}
                                onChange={e => setForm({ ...form, feed_time: e.target.value })}
                                className="form-input"
                            />
                        </div>
                        <div className="form-group">
                            <label>ปริมาณ (กรัม)</label>
                            <input
                                type="number"
                                min="10"
                                max="500"
                                value={form.amount}
                                onChange={e => setForm({ ...form, amount: parseInt(e.target.value) })}
                                className="form-input"
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>วันที่ให้อาหาร</label>
                        <div className="day-picker">
                            {DAYS.map(d => (
                                <button
                                    key={d.value}
                                    type="button"
                                    className={`day-btn ${selectedDays.includes(d.value) ? 'selected' : ''}`}
                                    onClick={() => toggleDay(d.value)}
                                >
                                    {d.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="form-actions">
                        <button className="btn-secondary" onClick={() => setShowForm(false)}>ยกเลิก</button>
                        <button className="btn-primary" onClick={handleAdd} disabled={loading}>
                            {loading ? <span className="spinner-sm" /> : '💾 บันทึก'}
                        </button>
                    </div>
                </div>
            )}

            {/* Schedules List */}
            <div className="schedules-list">
                {schedules.length === 0 ? (
                    <div className="card empty-card">
                        <MdSchedule size={48} className="empty-icon" />
                        <p>ยังไม่มีกำหนดการ กดปุ่ม "เพิ่มกำหนดการ" เพื่อเริ่มต้น</p>
                    </div>
                ) : schedules.map(s => (
                    <div key={s.id} className={`card schedule-item ${!s.is_active ? 'inactive' : ''}`}>
                        <div className="schedule-info">
                            <div className="schedule-time">{s.feed_time?.slice(0, 5)}</div>
                            <div>
                                <div className="schedule-label">{s.label || 'ให้อาหาร'}</div>
                                <div className="schedule-days">{formatDays(s.days_of_week)} · {s.amount}g</div>
                            </div>
                        </div>
                        <div className="schedule-actions">
                            <button
                                className="toggle-btn"
                                onClick={() => toggleSchedule(s.id)}
                                title={s.is_active ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}
                            >
                                {s.is_active
                                    ? <MdToggleOn size={32} style={{ color: '#10b981' }} />
                                    : <MdToggleOff size={32} style={{ color: '#64748b' }} />
                                }
                            </button>
                            <button className="delete-btn" onClick={() => deleteSchedule(s.id)}>
                                <MdDelete size={20} />
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
