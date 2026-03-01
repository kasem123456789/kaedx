import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { WebSocketServer } from 'ws';
import http from 'http';

import authRoutes from './routes/auth.js';
import feedRoutes from './routes/feed.js';
import schedulesRoutes from './routes/schedules.js';
import statusRoutes from './routes/status.js';
import { loadSchedules } from './routes/schedules.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

// WebSocket Server for real-time status updates
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
    console.log('WebSocket client connected');
    ws.on('close', () => console.log('WebSocket client disconnected'));
});

// Export broadcast function for other modules
export function broadcast(data) {
    wss.clients.forEach(client => {
        if (client.readyState === 1) {
            client.send(JSON.stringify(data));
        }
    });
}

// Middleware
app.use(cors({
    origin: ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true
}));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/feed', feedRoutes);
app.use('/api/schedules', schedulesRoutes);
app.use('/api/status', statusRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, async () => {
    console.log(`🚀 Pet Feeder Backend running on port ${PORT}`);
    await loadSchedules();
});
