import express from 'express';
import cors from 'cors';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { config } from './config/index.js';
import authRoutes from './routes/auth.js';
import tradingRoutes from './routes/trading.js';
import marketRoutes from './routes/market.js';
import adminRoutes from './routes/admin.js';
import tradeRoutes from './routes/trade.js';
import { startPriceStream, subscribe, generateHistoricalCandles, getCurrentPrice } from './services/mt5Service.js';

const app = express();
const server = http.createServer(app);

// Socket.io for real-time price streaming
const io = new SocketIOServer(server, {
  cors: {
    origin: config.clientUrl,
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(cors({ origin: config.clientUrl, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/trading', tradingRoutes);
app.use('/api/v1/market', marketRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/trade', (req, res, next) => {
  console.log('[DEBUG INDEX] Incoming request to /api/v1/trade:', req.method, req.url);
  next();
}, tradeRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Internal endpoint for MT5 bridge ticks
app.post('/api/v1/internal/tick', (req, res) => {
  const tick = req.body;
  // tick: { symbol, bid, ask, last, volume, time_msc }
  io.emit('XAUUSD_TICK', {
    ...tick,
    timestamp: tick.time_msc || Date.now(),
  });
  res.sendStatus(200);
});

// REST endpoint for historical candles
app.get('/api/v1/candles', (req, res) => {
  const count = parseInt(req.query.count as string) || 100;
  const timeframe = parseInt(req.query.timeframe as string) || 60;
  const candles = generateHistoricalCandles(count, timeframe);
  res.json(candles);
});

// REST endpoint for current price (fallback)
app.get('/api/v1/price', (_req, res) => {
  res.json(getCurrentPrice());
});

// WebSocket connections
io.on('connection', (socket) => {
  console.log(`[WS] Client connected: ${socket.id}`);

  // Subscribe this socket to price updates
  const unsubscribe = subscribe((tick) => {
    socket.emit('tick', tick);
  });

  socket.on('subscribe:candles', (data) => {
    const { timeframe = 60 } = data || {};
    const candles = generateHistoricalCandles(100, timeframe);
    socket.emit('candles', candles);
  });

  socket.on('disconnect', () => {
    console.log(`[WS] Client disconnected: ${socket.id}`);
    unsubscribe();
  });
});

// Start server
server.listen(config.port, () => {
  console.log(`\n  🏆 Gold-Lock API Server`);
  console.log(`  ➜ HTTP:  http://localhost:${config.port}`);
  console.log(`  ➜ WS:    ws://localhost:${config.port}`);
  console.log(`  ➜ Env:   ${config.nodeEnv}\n`);

  // Start the MT5 price simulation stream
  startPriceStream();
});

export { app, server };
