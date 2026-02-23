import User from '../models/User.js';

// Get user profile
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-socketId');
    
    res.status(200).json({ 
      success: true, 
      user
    });
  } catch (error) {
    console.error('Get Profile Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch profile' 
    });
  }
};

// Update user profile
export const updateProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;
    
    const updates = {};
    if (name) updates.name = name;
    if (phone) updates.phone = phone;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    ).select('-socketId');

    res.status(200).json({ 
      success: true, 
      message: 'Profile updated successfully',
      user
    });
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update profile' 
    });
  }
};

// Toggle driver availability
export const toggleAvailability = async (req, res) => {
  try {
    if (req.user.role !== 'driver') {
      return res.status(403).json({ 
        success: false, 
        message: 'Only drivers can toggle availability' 
      });
    }

    const user = await User.findById(req.user._id);
    user.isAvailable = !user.isAvailable;
    await user.save();

    // Emit availability status via Socket.IO
    if (global.io) {
      global.io.emit('driver-availability-changed', {
        driverId: user._id,
        isAvailable: user.isAvailable
      });
    }

    res.status(200).json({ 
      success: true, 
      message: `You are now ${user.isAvailable ? 'online' : 'offline'}`,
      isAvailable: user.isAvailable
    });
  } catch (error) {
    console.error('Toggle Availability Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to toggle availability' 
    });
  }
};

// Update driver location
export const updateLocation = async (req, res) => {
  try {
    const { lat, lng } = req.body;
    
    if (!lat || !lng) {
      return res.status(400).json({ 
        success: false, 
        message: 'Latitude and longitude are required' 
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { 
        currentLocation: { lat, lng }
      },
      { new: true }
    );

    // Emit location update via Socket.IO
    if (global.io && user.role === 'driver' && user.isAvailable) {
      global.io.emit('driver-location-update', {
        driverId: user._id,
        location: { lat, lng }
      });
    }

    res.status(200).json({ 
      success: true, 
      message: 'Location updated'
    });
  } catch (error) {
    console.error('Update Location Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update location' 
    });
  }
};

// Get available drivers
export const getAvailableDrivers = async (req, res) => {
  try {
    const drivers = await User.find({ 
      role: 'driver', 
      isAvailable: true 
    }).select('name currentLocation');

    res.status(200).json({ 
      success: true, 
      drivers
    });
  } catch (error) {
    console.error('Get Available Drivers Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch drivers' 
    });
  }
};
