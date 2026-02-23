import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import OTP from '../models/OTP.js';

// Generate 4-digit OTP
const generateOTP = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

// Send OTP (for dev, just log it)
export const sendOTP = async (req, res) => {
  try {
    const { identifier, role } = req.body; // identifier can be email or phone
    
    if (!identifier || !role) {
      return res.status(400).json({ 
        success: false, 
        message: 'Identifier and role are required' 
      });
    }

    // Generate OTP
    const otp = generateOTP();
    
    // Store OTP in database (replace if exists)
    await OTP.findOneAndUpdate(
      { identifier },
      { 
        identifier, 
        otp,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000)
      },
      { upsert: true, new: true }
    );

    // For development: Log OTP to console
    console.log(`\n🔐 OTP for ${identifier}: ${otp}\n`);

    res.status(200).json({ 
      success: true, 
      message: 'OTP sent successfully (check console in dev mode)',
      identifier
    });
  } catch (error) {
    console.error('Send OTP Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send OTP' 
    });
  }
};

// Verify OTP and login/register
export const verifyOTP = async (req, res) => {
  try {
    const { identifier, otp, name, role } = req.body;
    
    if (!identifier || !otp || !role) {
      return res.status(400).json({ 
        success: false, 
        message: 'Identifier, OTP, and role are required' 
      });
    }

    // Find OTP record
    const otpRecord = await OTP.findOne({ identifier });
    
    if (!otpRecord) {
      return res.status(400).json({ 
        success: false, 
        message: 'OTP not found or expired' 
      });
    }

    // Check if OTP matches
    if (otpRecord.otp !== otp) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid OTP' 
      });
    }

    // Check if OTP expired
    if (new Date() > otpRecord.expiresAt) {
      await OTP.deleteOne({ identifier });
      return res.status(400).json({ 
        success: false, 
        message: 'OTP expired' 
      });
    }

    // Find or create user
    let user = await User.findOne({ 
      $or: [
        { email: identifier },
        { phone: identifier }
      ]
    });

    if (!user) {
      // Create new user
      user = await User.create({
        name: name || 'User',
        email: identifier.includes('@') ? identifier : `${identifier}@temp.com`,
        phone: identifier.includes('@') ? '0000000000' : identifier,
        role
      });
    }

    // Delete used OTP
    await OTP.deleteOne({ identifier });

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user._id, 
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.status(200).json({ 
      success: true, 
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Verify OTP Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to verify OTP' 
    });
  }
};

// Middleware to verify JWT token
export const verifyToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'No token provided' 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid token' 
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Token Verification Error:', error);
    res.status(401).json({ 
      success: false, 
      message: 'Invalid or expired token' 
    });
  }
};
