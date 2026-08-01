import { Router } from 'express';
import { getChats, getMessages, createChat } from '../controllers/chatController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/', authenticateToken, getChats);
router.get('/:chatId/messages', authenticateToken, getMessages);
router.post('/create', authenticateToken, createChat);

export default router;
