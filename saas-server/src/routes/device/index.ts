import { Router } from 'express';
import registerRouter from './register.js';
import refreshRouter from './refresh.js';
import heartbeatRouter from './heartbeat.js';

const router = Router();

router.use('/register', registerRouter);
router.use('/refresh', refreshRouter);
router.use('/heartbeat', heartbeatRouter);

export default router;
