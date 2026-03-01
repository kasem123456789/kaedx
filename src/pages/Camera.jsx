import { useState, useRef, useEffect } from 'react';
import { MdVideocam, MdVideocamOff, MdFullscreen, MdRefresh } from 'react-icons/md';

const ESP32_CAM_IP = import.meta.env.VITE_ESP32_CAM_IP || '192.168.1.101';

export default function Camera() {
    const [streamUrl, setStreamUrl] = useState('');
    const [connected, setConnected] = useState(false);
    const [loading, setLoading] = useState(false);
    const [camIp, setCamIp] = useState(ESP32_CAM_IP);
    const imgRef = useRef(null);

    const connect = () => {
        setLoading(true);
        const url = `http://${camIp}/stream`;
        setStreamUrl(url);
        setConnected(true);
        setLoading(false);
    };

    const disconnect = () => {
        setStreamUrl('');
        setConnected(false);
    };

    const handleFullscreen = () => {
        if (imgRef.current) {
            imgRef.current.requestFullscreen?.();
        }
    };

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">📷 กล้อง ESP32-CAM</h1>
                    <p className="page-subtitle">ดูสัตว์เลี้ยงแบบ Real-time</p>
                </div>
            </div>

            {/* Camera Config */}
            <div className="card camera-config">
                <div className="cam-ip-row">
                    <label>IP ของ ESP32-CAM</label>
                    <div className="cam-ip-input">
                        <input
                            type="text"
                            value={camIp}
                            onChange={e => setCamIp(e.target.value)}
                            placeholder="192.168.1.101"
                            className="form-input"
                        />
                    </div>
                    {!connected ? (
                        <button className="btn-primary" onClick={connect} disabled={loading}>
                            <MdVideocam /> เชื่อมต่อกล้อง
                        </button>
                    ) : (
                        <button className="btn-danger" onClick={disconnect}>
                            <MdVideocamOff /> ตัดการเชื่อมต่อ
                        </button>
                    )}
                </div>
            </div>

            {/* Camera View */}
            <div className="card camera-card">
                <div className="camera-viewport">
                    {connected && streamUrl ? (
                        <>
                            <img
                                ref={imgRef}
                                src={streamUrl}
                                alt="ESP32-CAM Stream"
                                className="camera-stream"
                                onError={() => {
                                    setConnected(false);
                                    setStreamUrl('');
                                }}
                            />
                            <div className="camera-overlay">
                                <div className="cam-badge">
                                    <span className="live-dot" /> LIVE
                                </div>
                                <div className="cam-controls">
                                    <button className="cam-btn" onClick={handleFullscreen} title="เต็มจอ">
                                        <MdFullscreen size={20} />
                                    </button>
                                    <button className="cam-btn" onClick={() => { disconnect(); setTimeout(connect, 200); }} title="รีเฟรช">
                                        <MdRefresh size={20} />
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="camera-placeholder">
                            <MdVideocamOff size={64} className="placeholder-icon" />
                            <p>กล้องยังไม่ได้เชื่อมต่อ</p>
                            <small>กรอก IP ของ ESP32-CAM แล้วกด "เชื่อมต่อกล้อง"</small>
                        </div>
                    )}
                </div>

                {/* Info */}
                <div className="camera-info-row">
                    <div className="cam-info-item">
                        <span className="cam-info-label">สถานะ</span>
                        <span className={`cam-status-badge ${connected ? 'on' : 'off'}`}>
                            {connected ? '🟢 เชื่อมต่อแล้ว' : '🔴 ไม่ได้เชื่อมต่อ'}
                        </span>
                    </div>
                    <div className="cam-info-item">
                        <span className="cam-info-label">URL กล้อง</span>
                        <code className="cam-url">{connected ? `http://${camIp}/stream` : '-'}</code>
                    </div>
                </div>
            </div>

            {/* Tips */}
            <div className="card tips-card">
                <h3 className="card-title">💡 วิธีตั้งค่า ESP32-CAM</h3>
                <ul className="tips-list">
                    <li>อัพโหลด firmware ESP32-CAM สำหรับ MJPEG stream</li>
                    <li>ESP32-CAM ต้องเชื่อมต่อ WiFi เดียวกันกับ server</li>
                    <li>Stream endpoint ค่าเริ่มต้น: <code>http://[IP]/stream</code></li>
                    <li>Snapshot endpoint: <code>http://[IP]/capture</code></li>
                </ul>
            </div>
        </div>
    );
}
