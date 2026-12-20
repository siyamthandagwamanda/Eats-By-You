import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth';
import {
  addCategory,
  addMenuItem,
  editMenuItem,
  editRestaurant,
  menu,
  orderStatus,
  orders,
  removeCategory,
  removeMenuItem,
  stats,
} from '../controllers/adminController';


const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/stats', stats);

router.get('/orders', orders);
router.patch('/orders/:reference/status', orderStatus);

router.get('/menu', menu);
router.post('/menu/items', addMenuItem);
router.patch('/menu/items/:id', editMenuItem);
router.delete('/menu/items/:id', removeMenuItem);
router.post('/categories', addCategory);
router.delete('/categories/:id', removeCategory);

router.patch('/restaurant', editRestaurant);

export default router;