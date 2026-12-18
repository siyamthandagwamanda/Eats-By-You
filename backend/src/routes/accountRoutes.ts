import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getAddresses, getCards, postAddress, postCard, removeAddress, removeCard } from '../controllers/accountControllers';


const router = Router();

router.get('/addresses', requireAuth, getAddresses);
router.post('/addresses', requireAuth, postAddress);
router.delete('/addresses/:id', requireAuth, removeAddress);

router.get('/cards', requireAuth, getCards);
router.post('/cards', requireAuth, postCard);
router.delete('/cards/:id', requireAuth, removeCard);

export default router;