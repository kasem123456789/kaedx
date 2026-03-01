import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth, API_BASE } from '../context/AuthContext';
import { MdPets, MdRestaurant, MdSchedule, MdVideocam, MdWater, MdBolt } from 'react-icons/md';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const dummyChartData = [
    { time: '06:00', amount: 50 },
    { time: '09:00', amount: 0 },
    { time: '12:00', amount: 75 },
    { time: '15:00', amount: 0 },
    { time: '18:00', amount: 80 },
    { time: '21:00', amount: 0 },
];

export default function Dashboard() {
    const { user, token } = useAuth();
    const [status, setStatus] = useState(null);
    const [history, setHistory] = useState([]);
    const [schedules, setSchedules] = useState([]);

    useEffect(() => {
        const headers = { Authorization: `Bearer ${token}` };
        Promise.all([
            axios.get(`${API_BASE}/status`, { headers }),
            axios.get(`${API_BASE}/feed/history?limit=5`, { headers }),
            axios.get(`${API_BASE}/schedules`, { headers }),
        ]).then(([s, h, sc]) => {
            setStatus(s.data);
            setHistory(h.data);
            setSchedules(sc.data);
        }).catch(console.error);
    }, [token]);

    const StatCard = ({ icon: Icon, label, value, unit, color, percent }) => (
        <div className="stat-card">
            <div className="stat-icon" style={{ background: color }}>
                <Icon size={24} />
            </div>
            <div className="stat-info">
                <div className="stat-label">{label}</div>
                <div className="stat-value">{value} <span className="stat-unit">{unit}</span></div>
                {percent !== undefined && (
                    <div className="stat-bar">
                        <div className="stat-bar-fill" style={{ width: `${percent}%`, background: color }} />
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">สวัสดี, {user?.full_name || user?.username} 👋</h1>
                    <p className="page-subtitle">ภาพรวมระบบให้อาหารสัตว์เลี้ยง</p>
                </div>
                <div className="live-badge">
                    <span className="live-dot" />
                    LIVE
                </div>
            </div>

            {/* Stat Cards */}
            <div className="stat-grid">
                <StatCard
                    icon={MdRestaurant} label="อาหารคงเหลือ"
                    value={status?.food_level ?? '--'} unit="%"
                    color="linear-gradient(135deg, #f97316, #ea580c)"
                    percent={status?.food_level}
                />
                <StatCard
                    icon={MdWater} label="น้ำคงเหลือ"
                    value={status?.water_level ?? '--'} unit="%"
                    color="linear-gradient(135deg, #3b82f6, #1d4ed8)"
                    percent={status?.water_level}
                />
                <StatCard
                    icon={MdBolt} label="ให้อาหารวันนี้"
                    value={history.filter(h => new Date(h.created_at).toDateString() === new Date().toDateString()).length}
                    unit="ครั้ง"
                    color="linear-gradient(135deg, #8b5cf6, #6d28d9)"
                />
                <StatCard
                    icon={MdSchedule} label="กำหนดการ"
                    value={schedules.filter(s => s.is_active).length} unit="รายการ"
                    color="linear-gradient(135deg, #10b981, #059669)"
                />
            </div>

            {/* Chart + History */}
            <div className="dashboard-grid">
                <div className="card">
                    <h3 className="card-title">📊 ปริมาณอาหารรายวัน</h3>
                    <ResponsiveContainer width="100%" height={200}>
                        <AreaChart data={dummyChartData}>
                            <defs>
                                <linearGradient id="feedGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.4} />
                                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <XAxis dataKey="time" stroke="#64748b" fontSize={12} />
                            <YAxis stroke="#64748b" fontSize={12} />
                            <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }} />
                            <Area type="monotone" dataKey="amount" stroke="#f97316" fill="url(#feedGrad)" strokeWidth={2} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                <div className="card">
                    <h3 className="card-title">🕐 ประวัติล่าสุด</h3>
                    <div className="history-list">
                        {history.length === 0 ? (
                            <div className="empty-state">ยังไม่มีประวัติ</div>
                        ) : history.map(h => (
                            <div key={h.id} className="history-item">
                                <div className="history-icon" style={{ background: h.feed_type === 'manual' ? '#f97316' : '#8b5cf6' }}>
                                    {h.feed_type === 'manual' ? '✋' : '⏰'}
                                </div>
                                <div className="history-info">
                                    <div className="history-label">{h.feed_type === 'manual' ? 'สั่งปล่อย' : 'ตามกำหนด'} - {h.amount}g</div>
                                    <div className="history-time">{new Date(h.created_at).toLocaleString('th-TH')}</div>
                                </div>
                                <div className={`history-status ${h.status}`}>{h.status === 'success' ? '✓' : '✗'}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Active Schedules */}
            {schedules.filter(s => s.is_active).length > 0 && (
                <div className="card">
                    <h3 className="card-title">⏰ กำหนดการที่ใช้งาน</h3>
                    <div className="schedule-chips">
                        {schedules.filter(s => s.is_active).map(s => (
                            <div key={s.id} className="schedule-chip">
                                <span className="chip-dot" />
                                {s.label} · {s.feed_time?.slice(0, 5)} · {s.amount}g
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
