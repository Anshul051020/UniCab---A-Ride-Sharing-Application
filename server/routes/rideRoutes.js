import express from 'express';
import { 
  bookInstantRide, 
  acceptRide, 
  confirmPayment,
  startRide, 
  completeRide, 
  getUserRides,
  getRideDetails,
  paymentWebhook
} from '../controllers/rideController.js';
import { verifyToken } from '../controllers/authController.js';

const router = express.Router();

// Protected routes
router.post('/book', verifyToken, bookInstantRide);
router.post('/accept', verifyToken, acceptRide);
router.post('/confirm-payment', verifyToken, confirmPayment);
router.post('/start', verifyToken, startRide);
router.post('/complete', verifyToken, completeRide);
router.get('/my-rides', verifyToken, getUserRides);
router.get('/:rideId', verifyToken, getRideDetails);

// Webhook (no auth required)
router.post('/payment-webhook', paymentWebhook);

export default router;
