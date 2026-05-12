import express from 'express';
import cors from 'cors';
import path from 'path';
import * as fs from 'fs';
import * as dotenv from 'dotenv';
import { createProxyMiddleware } from 'http-proxy-middleware';
import routes from './routes';
import { AddressInfo } from 'net';

dotenv.config();

const app = express();
const basePort = parseInt(process.env.PORT || '4000', 10);
const isProduction = process.env.NODE_ENV === 'production';

// ─────────────────────────────────────────────────
// Middleware
// ─────────────────────────────────────────────────
app.use(cors({
  origin: true,
  credentials: true,
}));

// API Routes ຈັດການກ່ອນ (ຖ້າຂຶ້ນຕົ້ນດ້ວຍ /api)
app.use('/api', express.json({ limit: '50mb' }));
app.use('/api', express.urlencoded({ limit: '50mb', extended: true }));
app.use('/api', routes);
app.get('/api/health-check', (req, res) => res.json({ success: true, message: 'Backend is running correctly' }));

// ─────────────────────────────────────────────────
// Static Files & Frontend Integration
// ─────────────────────────────────────────────────

// Serve Uploads (Logo, Material Images, etc.)
const uploadsDir = path.join(process.cwd(), 'public/uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

if (!isProduction) {
  // ໃນ Development: ສົ່ງຕໍ່ທຸກຢ່າງທີ່ບໍ່ແມ່ນ /api ໄປຫາ Nuxt (Port 3000)
  app.use('/', (req, res, next) => {
    if (req.url.startsWith('/api') || req.url.startsWith('/uploads')) return next();
    
    return createProxyMiddleware({
      target: 'http://localhost:3000',
      changeOrigin: true,
      ws: true,
    })(req, res, next);
  });
} else {
  // ໃນ Production: ສົ່ງໄຟລ໌ static ໂດຍກົງ
  const publicDir = path.join(__dirname, 'public');
  app.use(express.static(publicDir));

  app.get('*', (req: any, res: any) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return res.status(404).json({ success: false, message: 'Resource not found' });
    }
    res.sendFile(path.join(publicDir, 'index.html'));
  });
}

// ─────────────────────────────────────────────────
// Start Integrated Server
// ─────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  const startServer = (portToUse: number) => {
    const server = app.listen(portToUse, () => {
      const address = server.address() as AddressInfo | null;
      const activePort = address?.port ?? portToUse;
      console.log(`\n🚀 WMS Integrated Server: http://localhost:${activePort}`);
      console.log(`📡 API Status: http://localhost:${activePort}/api/auth/me (Check if running)`);
      if (!isProduction) {
        console.log(`🔧 Mode: Development (Backend ${activePort} proxies to Nuxt 3000)`);
      } else {
        console.log(`🌐 Mode: Production (Serving built files)`);
      }
      console.log('');
    });

    server.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE') {
        const nextPort = portToUse + 1;
        console.warn(`⚠️ Port ${portToUse} is already in use. Retrying on ${nextPort}...`);
        startServer(nextPort);
        return;
      }

      console.error('❌ Failed to start server:', err);
      process.exit(1);
    });
  };

  startServer(basePort);
}

export default app;
