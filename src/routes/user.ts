import { Router } from 'express';
import { searchUsers } from '../controllers/userController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/search', authenticateToken, searchUsers);

export default router;
