import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import cookieParser from 'cookie-parser';
import healthRouter from './routes/health.js';
import tenantAuthRouter from './routes/auth/tenantLogin.js';
import superAdminAuthRouter from './routes/auth/superAdminLogin.js';
import superAdminLogoutRouter from './routes/auth/superAdminLogout.js';
import deviceRouter from './routes/device/index.js';
import screenRouter from './routes/device/screen.js';
import superProvisioningRouter from './routes/super/provisioning.js';
import slidesRouter from './routes/api/slides.js';
import scheduleRouter from './routes/api/schedule.js';
import messagesRouter from './routes/api/messages.js';
import settingsRouter from './routes/api/settings.js';
import uploadRouter from './routes/api/upload.js';
import devicesApiRouter from './routes/api/devices.js';
import rssFeedsRouter from './routes/api/rssfeeds.js';
import streamRouter from './routes/screen/stream.js';

const PgSession = connectPgSimple(session);

// Routes that must NOT have CSRF applied
// - Login endpoints: client has no token yet
// - Device endpoints: authenticated via HMAC or screen_token cookie (no session)
const CSRF_EXEMPT_PATHS = [
  '/api/auth/login',
  '/api/super/auth/login',
  '/api/super/auth/totp',
  '/api/device/register',
  '/api/device/refresh',
  '/api/device/heartbeat',
  '/api/stream',
];

export function createApp() {
  const app = express();

  app.use(cookieParser());
  app.use(helmet());
  app.use(cors({
    origin: process.env.ADMIN_ORIGIN || 'http://localhost:5173',
    credentials: true,
  }));
  app.use(express.json());

  const sessionStore = new PgSession({
    conString: process.env.DATABASE_URL,
    tableName: 'session',
    createTableIfMissing: true,
  });

  app.use(session({
    store: sessionStore,
    secret: process.env.SESSION_SECRET || 'dev-secret-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 4 * 60 * 60 * 1000, // 4 hours default; overridden to 2h for super admin
    },
  }));

  // Global CSRF protection — skip safe HTTP methods and login endpoints
  // (login endpoints cannot require CSRF since the client has no token yet)
  app.use((req, res, next) => {
    const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
    if (safeMethods.includes(req.method)) {
      return next();
    }
    const isExempt = CSRF_EXEMPT_PATHS.some(
      (p) => req.path === p || req.path.startsWith(p + '/'),
    );
    if (isExempt) {
      return next();
    }

    const sessionToken = req.session.csrfToken;
    const headerToken = req.headers['x-csrf-token'];

    if (!sessionToken || headerToken !== sessionToken) {
      return res.status(403).json({ error: 'Invalid CSRF token' });
    }

    next();
  });

  app.use('/health', healthRouter);
  app.use('/api/auth', tenantAuthRouter);
  app.use('/api/super/auth', superAdminAuthRouter);
  app.use('/api/super/auth', superAdminLogoutRouter);

  // Device routes — CSRF-exempt (authenticated via HMAC / screen_token cookie)
  app.use('/s', screenRouter);
  app.use('/api/device', deviceRouter);
  app.use('/api/super', superProvisioningRouter);

  // Content / admin API routes
  app.use('/api/slides', slidesRouter);
  app.use('/api/schedule', scheduleRouter);
  app.use('/api/messages', messagesRouter);
  app.use('/api/settings', settingsRouter);
  app.use('/api/upload', uploadRouter);
  app.use('/api/devices', devicesApiRouter);
  app.use('/api/rss-feeds', rssFeedsRouter);

  // SSE stream — CSRF-exempt (uses screen_token cookie, not session)
  app.use('/api/stream', streamRouter);

  return app;
}
