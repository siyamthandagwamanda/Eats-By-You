import { Router } from 'express';
import { menu, menuItem, restaurant } from '../controllers/menuControllers';


const router = Router();

router.get('/restaurant', restaurant);
router.get('/menu', menu);
router.get('/menu/items/:id', menuItem);

export default router;