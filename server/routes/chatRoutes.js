import express from 'express';
import { handleChat } from '../controllers/chatController.js';
import { verifyToken } from '../controllers/authController.js';

const router = express.Router();

router.post('/chat', verifyToken, handleChat);

export default router;
