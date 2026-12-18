import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { requireAuth } from '../middleware/auth';
import { editProfile, loginAdmin, loginUser, me, registerUser } from '../controllers/authControllers';

const router = Router();


const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'TOO_MANY_REQUESTS', message: 'Too many attempts. Try again in 15 minutes.' } },
});

router.post('/register', authLimiter, registerUser);
router.post('/login', authLimiter, loginUser);
router.post('/admin/login', authLimiter, loginAdmin);

router.get('/me', requireAuth, me);
router.patch('/profile', requireAuth, editProfile);

export default router;