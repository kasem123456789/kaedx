import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth, API_BASE } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { MdRestaurant, MdHistory } from 'react-icons/md';

const AMOUNTS = [25, 50, 75, 100, 150, 200];

export default function FeedControl() {
    const { token } = useAuth();
    const [amount, setAmount] = useState(50);
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState([]);
    const [feeding, setFeeding] = useState(false);

    const fetchHistory = async () => {
        try {
            const res = await axios.get(`${API_BASE}/feed/history?limit=15`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setHistory(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => { fetchHistory(); }, []);

    const handleFeed = async () => {
        setLoading(true);
        setFeeding(true);
        try {
            const res = await axios.post(`${API_BASE}/feed/manual`, { amount }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success(`✅ ปล่อยอาหาร ${amount}g สำเร็จ!`);
            fetchHistory();
        } catch (err) {
            toast.error(err.response?.data?.message || 'เกิดข้อผิดพลาด');
        } finally {
            setLoading(false);
            setTimeout(() => setFeeding(false), 2000);
        }
    };

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">🍽️ สั่งให้อาหาร</h1>
                    <p className="page-subtitle">สั่งปล่อยอาหารด้วยตนเอง</p>
                </div>
            </div>

            <div className="feed-control-grid">
                {/* Control Panel */}
                <div className="card feed-card">
                    <div className={`feed-bowl ${feeding ? 'feeding' : ''}`}>
                        <div className="bowl-icon">🥣</div>
                        {feeding && <div className="food-particles">
                            {[...Array(8)].map((_, i) => (
                                <div key={i} className="particle" style={{ '--delay': `${i * 0.1}s`, '--angle': `${i * 45}deg` }} />
                            ))}
                        </div>}
                    </div>

                    <h3 className="amount-label">ปริมาณอาหาร: <span>{amount}g</span></h3>

                    <div className="amount-grid">
                        {AMOUNTS.map(a => (
                            <button
                                key={a}
                                className={`amount-btn ${amount === a ? 'selected' : ''}`}
                                onClick={() => setAmount(a)}
                            >
                                {a}g
                            </button>
                        ))}
                    </div>

                    <div className="slider-wrap">
                        <input
                            type="range"
                            min="10"
                            max="300"
                            step="5"
                            value={amount}
                            onChange={e => setAmount(parseInt(e.target.value))}
                            className="feed-slider"
                        />
                        <div className="slider-labels">
                            <span>10g</span>
                            <span>300g</span>
                        </div>
                    </div>

                    <button
                        className={`feed-btn-main ${loading ? 'loading' : ''}`}
                        onClick={handleFeed}
                        disabled={loading}
                    >
                        {loading ? (
                            <><span className="spinner-sm" /> กำลังปล่อยอาหาร...</>
                        ) : (
                            <><MdRestaurant size={22} /> ปล่อยอาหาร {amount}g</>
                        )}
                    </button>
                </div>

                {/* History */}
                <div className="card">
                    <h3 className="card-title"><MdHistory size={20} /> ประวัติการให้อาหาร</h3>
                    <div className="history-list">
                        {history.length === 0 ? (
                            <div className="empty-state">ยังไม่มีประวัติ</div>
                        ) : history.map(h => (
                            <div key={h.id} className="history-item">
                                <div className="history-icon" style={{ background: h.feed_type === 'manual' ? '#f97316' : '#8b5cf6' }}>
                                    {h.feed_type === 'manual' ? '✋' : '⏰'}
                                </div>
                                <div className="history-info">
                                    <div className="history-label">
                                        {h.feed_type === 'manual' ? 'สั่งปล่อยเอง' : 'ตามกำหนด'} — {h.amount}g
                                    </div>
                                    <div className="history-time">{h.note}</div>
                                    <div className="history-time">{new Date(h.created_at).toLocaleString('th-TH')}</div>
                                </div>
                                <div className={`history-status ${h.status}`}>
                                    {h.status === 'success' ? '✓' : '✗'}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
