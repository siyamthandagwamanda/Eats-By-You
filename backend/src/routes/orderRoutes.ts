import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { myOrders, oneOrder, payOrder, placeOrder, verifyOrderPayment } from '../controllers/orderControllers';


const router = Router();
router.use(requireAuth);

router.post('/', placeOrder);
router.get('/', myOrders);
router.get('/:reference', oneOrder);
router.post('/:reference/pay', payOrder);
router.post('/:reference/verify', verifyOrderPayment);

export default router;