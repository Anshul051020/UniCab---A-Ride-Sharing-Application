import express from 'express';
import { 
  getProfile, 
  updateProfile, 
  toggleAvailability,
  updateLocation,
  getAvailableDrivers
} from '../controllers/userController.js';
import { verifyToken } from '../controllers/authController.js';

const router = express.Router();

router.get('/profile', verifyToken, getProfile);
router.put('/profile', verifyToken, updateProfile);
router.post('/toggle-availability', verifyToken, toggleAvailability);
router.post('/update-location', verifyToken, updateLocation);
router.get('/available-drivers', verifyToken, getAvailableDrivers);

export default router;
