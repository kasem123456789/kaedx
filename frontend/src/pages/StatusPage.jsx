import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth, API_BASE } from '../context/AuthContext';
import { MdRestaurant, MdWater, MdThermostat, MdWaterDrop } from 'react-icons/md';

function GaugeCircle({ value, max = 100, color, label, icon: Icon, unit }) {
    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    const percent = Math.min(value / max, 1);
    const offset = circumference * (1 - percent);

    return (
        <div className="gauge-card">
            <div className="gauge-wrap">
                <svg width="130" height="130" viewBox="0 0 130 130">
                    <circle cx="65" cy="65" r={radius} fill="none" stroke="#1e293b" strokeWidth="12" />
                    <circle
                        cx="65" cy="65" r={radius}
                        fill="none"
                        stroke={color}
                        strokeWidth="12"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        transform="rotate(-90 65 65)"
                        style={{ transition: 'stroke-dashoffset 1s ease' }}
                    />
                </svg>
                <div className="gauge-center">
                    <Icon size={22} style={{ color }} />
                    <div className="gauge-value" style={{ color }}>{value}<span className="gauge-unit">{unit}</span></div>
                </div>
            </div>
            <div className="gauge-label">{label}</div>
            <div className="gauge-bar-wrap">
                <div className="gauge-bar" style={{ background: `${color}30` }}>
                    <div className="gauge-bar-fill" style={{ width: `${percent * 100}%`, background: color }} />
                </div>
                <div className="gauge-bar-labels">
                    <span>ต่ำ</span><span>สูง</span>
                </div>
            </div>
        </div>
    );
}

export default function StatusPage() {
    const { token } = useAuth();
    const [status, setStatus] = useState({ food_level: 0, water_level: 0, food_kg: 0, water_ml: 0, temperature: null, humidity: null });
    const [lastUpdated, setLastUpdated] = useState(null);
    const wsRef = useRef(null);

    const fetchStatus = async () => {
        try {
            const res = await axios.get(`${API_BASE}/status`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setStatus(res.data);
            setLastUpdated(new Date());
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchStatus();
        const interval = setInterval(fetchStatus, 10000); // Poll every 10s

        // WebSocket for real-time
        try {
            const ws = new WebSocket('ws://localhost:5000/ws');
            ws.onmessage = (e) => {
                const data = JSON.parse(e.data);
                if (data.type === 'status') {
                    setStatus(data.payload);
                    setLastUpdated(new Date());
                }
            };
            wsRef.current = ws;
        } catch (e) {
            console.warn('WebSocket not available');
        }

        return () => {
            clearInterval(interval);
            wsRef.current?.close();
        };
    }, [token]);

    const getAlertLevel = (level) => {
        if (level < 20) return 'critical';
        if (level < 40) return 'warning';
        return 'ok';
    };

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">📊 สถานะอาหารและน้ำ</h1>
                    <p className="page-subtitle">
                        อัพเดทล่าสุด: {lastUpdated ? lastUpdated.toLocaleTimeString('th-TH') : 'กำลังโหลด...'}
                    </p>
                </div>
                <button className="btn-secondary" onClick={fetchStatus}>
                    🔄 รีเฟรช
                </button>
            </div>

            {/* Alert Banners */}
            {getAlertLevel(status.food_level) === 'critical' && (
                <div className="alert-banner critical">
                    ⚠️ <strong>อาหารหมดแล้ว!</strong> กรุณาเติมอาหารด่วน (เหลือ {status.food_level}%)
                </div>
            )}
            {getAlertLevel(status.water_level) === 'critical' && (
                <div className="alert-banner critical">
                    💧 <strong>น้ำหมดแล้ว!</strong> กรุณาเติมน้ำด่วน (เหลือ {status.water_level}%)
                </div>
            )}
            {getAlertLevel(status.food_level) === 'warning' && (
                <div className="alert-banner warning">
                    ⚠️ อาหารใกล้หมด (เหลือ {status.food_level}%)
                </div>
            )}
            {getAlertLevel(status.water_level) === 'warning' && (
                <div className="alert-banner warning">
                    💧 น้ำใกล้หมด (เหลือ {status.water_level}%)
                </div>
            )}

            {/* Gauges */}
            <div className="gauge-grid">
                <GaugeCircle
                    value={status.food_level} max={100}
                    color={status.food_level < 20 ? '#ef4444' : status.food_level < 40 ? '#f97316' : '#10b981'}
                    label="ระดับอาหาร"
                    icon={MdRestaurant}
                    unit="%"
                />
                <GaugeCircle
                    value={status.water_level} max={100}
                    color={status.water_level < 20 ? '#ef4444' : status.water_level < 40 ? '#f97316' : '#3b82f6'}
                    label="ระดับน้ำ"
                    icon={MdWater}
                    unit="%"
                />
                {status.temperature !== null && (
                    <GaugeCircle
                        value={parseFloat(status.temperature)} max={50}
                        color="#f59e0b"
                        label="อุณหภูมิ"
                        icon={MdThermostat}
                        unit="°C"
                    />
                )}
                {status.humidity !== null && (
                    <GaugeCircle
                        value={parseFloat(status.humidity)} max={100}
                        color="#8b5cf6"
                        label="ความชื้น"
                        icon={MdWaterDrop}
                        unit="%"
                    />
                )}
            </div>

            {/* Detail Cards */}
            <div className="detail-grid">
                <div className="card detail-card">
                    <div className="detail-icon" style={{ background: 'linear-gradient(135deg, #f97316, #ea580c)' }}>
                        <MdRestaurant size={28} />
                    </div>
                    <div className="detail-info">
                        <div className="detail-title">อาหารคงเหลือ</div>
                        <div className="detail-main">{status.food_level}%</div>
                        <div className="detail-sub">{status.food_kg ? `${(status.food_kg * 1000).toFixed(0)}g` : '—'}</div>
                    </div>
                    <div className={`detail-status-dot ${getAlertLevel(status.food_level)}`} />
                </div>

                <div className="card detail-card">
                    <div className="detail-icon" style={{ background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)' }}>
                        <MdWater size={28} />
                    </div>
                    <div className="detail-info">
                        <div className="detail-title">น้ำคงเหลือ</div>
                        <div className="detail-main">{status.water_level}%</div>
                        <div className="detail-sub">{status.water_ml ? `${status.water_ml}ml` : '—'}</div>
                    </div>
                    <div className={`detail-status-dot ${getAlertLevel(status.water_level)}`} />
                </div>
            </div>

            {/* ESP32 Setup Info */}
            <div className="card tips-card">
                <h3 className="card-title">🔧 การเชื่อมต่อ ESP32</h3>
                <p className="tips-desc">ESP32 ส่งข้อมูลเซ็นเซอร์มาที่ Backend ทุกๆ 30 วินาที</p>
                <code className="code-block">
                    POST http://[SERVER_IP]:5000/api/status<br />
                    {`{ "food_level": 75, "water_level": 60, "food_kg": 0.5, "water_ml": 300 }`}
                </code>
            </div>
        </div>
    );
}
