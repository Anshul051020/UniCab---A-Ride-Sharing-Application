import Ride from '../models/Ride.js';
import User from '../models/User.js';
import axios from 'axios';

// Calculate fare based on distance
const calculateFare = (distanceKm) => {
  return Math.round(distanceKm * 20);
};

// Generate 4-digit OTP for ride start
const generateRideOTP = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

// Create payment link with Instamojo
const createPaymentLink = async (amount, purpose, buyerName, email, phone, rideId) => {
  try {
    const response = await axios.post(
      'https://test.instamojo.com/api/1.1/payment-requests/',
      {
        purpose: purpose,
        amount: amount,
        buyer_name: buyerName,
        email: email,
        phone: phone,
        redirect_url: `${process.env.CLIENT_URL_RIDER}/payment-success?rideId=${rideId}`,
        webhook: `${process.env.SERVER_URL || 'http://localhost:5000'}/api/rides/payment-webhook`,
        send_email: false,
        send_sms: false,
        allow_repeated_payments: false
      },
      {
        headers: {
          'X-Api-Key': process.env.INSTAMOJO_API_KEY,
          'X-Auth-Token': process.env.INSTAMOJO_AUTH_TOKEN
        }
      }
    );

    return response.data.payment_request;
  } catch (error) {
    console.error('Instamojo Error:', error.response?.data || error.message);
    throw new Error('Failed to create payment link');
  }
};

// Book an instant ride
export const bookInstantRide = async (req, res) => {
  try {
    const { source, destination, distance } = req.body;
    const riderId = req.user._id;

    if (!source || !destination || !distance) {
      return res.status(400).json({ 
        success: false, 
        message: 'Source, destination, and distance are required' 
      });
    }

    // Calculate fare
    const fare = calculateFare(distance);

    // Create ride
    const ride = await Ride.create({
      riderId,
      type: 'INSTANT',
      status: 'SEARCHING',
      source,
      destination,
      fare,
      distance
    });

    // Emit to all available drivers via Socket.IO
    // This will be handled in the socket.io setup
    global.io.emit('new-ride-request', {
      rideId: ride._id,
      riderId,
      riderName: req.user.name,
      source,
      destination,
      fare,
      distance
    });

    res.status(201).json({ 
      success: true, 
      message: 'Ride request created',
      ride
    });
  } catch (error) {
    console.error('Book Instant Ride Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to book ride' 
    });
  }
};

// Driver accepts ride
export const acceptRide = async (req, res) => {
  try {
    const { rideId } = req.body;
    const driverId = req.user._id;

    const ride = await Ride.findById(rideId).populate('riderId');
    
    if (!ride) {
      return res.status(404).json({ 
        success: false, 
        message: 'Ride not found' 
      });
    }

    if (ride.status !== 'SEARCHING') {
      return res.status(400).json({ 
        success: false, 
        message: 'Ride already accepted or completed' 
      });
    }

    // Create payment link
    const paymentLink = await createPaymentLink(
      ride.fare,
      `UniRide - ${ride.source.name} to ${ride.destination.name}`,
      ride.riderId.name,
      ride.riderId.email,
      ride.riderId.phone,
      ride._id
    );

    // Update ride
    ride.driverId = driverId;
    ride.status = 'PAYMENT_PENDING';
    ride.paymentId = paymentLink.id;
    ride.paymentLink = paymentLink.longurl;
    await ride.save();

    // Emit to rider
    global.io.emit('ride-accepted', {
      rideId: ride._id,
      driverId,
      driverName: req.user.name,
      paymentLink: paymentLink.longurl
    });

    res.status(200).json({ 
      success: true, 
      message: 'Ride accepted',
      ride,
      paymentLink: paymentLink.longurl
    });
  } catch (error) {
    console.error('Accept Ride Error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Failed to accept ride' 
    });
  }
};

// Confirm payment (called after Instamojo redirect)
export const confirmPayment = async (req, res) => {
  try {
    const { rideId, paymentId } = req.body;

    const ride = await Ride.findById(rideId);
    
    if (!ride) {
      return res.status(404).json({ 
        success: false, 
        message: 'Ride not found' 
      });
    }

    // Generate OTP for ride start
    const otp = generateRideOTP();

    // Update ride status
    ride.status = 'CONFIRMED';
    ride.otp = otp;
    await ride.save();

    console.log(`\n🎫 Ride OTP for ${rideId}: ${otp}\n`);

    // Emit to both rider and driver
    global.io.emit('ride-confirmed', {
      rideId: ride._id,
      otp
    });

    res.status(200).json({ 
      success: true, 
      message: 'Payment confirmed',
      ride,
      otp
    });
  } catch (error) {
    console.error('Confirm Payment Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to confirm payment' 
    });
  }
};

// Start ride (driver enters OTP)
export const startRide = async (req, res) => {
  try {
    const { rideId, otp } = req.body;

    const ride = await Ride.findById(rideId);
    
    if (!ride) {
      return res.status(404).json({ 
        success: false, 
        message: 'Ride not found' 
      });
    }

    if (ride.otp !== otp) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid OTP' 
      });
    }

    ride.status = 'STARTED';
    await ride.save();

    global.io.emit('ride-started', {
      rideId: ride._id
    });

    res.status(200).json({ 
      success: true, 
      message: 'Ride started',
      ride
    });
  } catch (error) {
    console.error('Start Ride Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to start ride' 
    });
  }
};

// Complete ride
export const completeRide = async (req, res) => {
  try {
    const { rideId } = req.body;

    const ride = await Ride.findById(rideId);
    
    if (!ride) {
      return res.status(404).json({ 
        success: false, 
        message: 'Ride not found' 
      });
    }

    ride.status = 'COMPLETED';
    await ride.save();

    global.io.emit('ride-completed', {
      rideId: ride._id
    });

    res.status(200).json({ 
      success: true, 
      message: 'Ride completed',
      ride
    });
  } catch (error) {
    console.error('Complete Ride Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to complete ride' 
    });
  }
};

// Get user's rides
export const getUserRides = async (req, res) => {
  try {
    const userId = req.user._id;
    const { role } = req.user;

    let rides;
    if (role === 'rider') {
      rides = await Ride.find({ riderId: userId })
        .populate('driverId', 'name phone')
        .sort({ createdAt: -1 });
    } else {
      rides = await Ride.find({ driverId: userId })
        .populate('riderId', 'name phone')
        .sort({ createdAt: -1 });
    }

    res.status(200).json({ 
      success: true, 
      rides
    });
  } catch (error) {
    console.error('Get User Rides Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch rides' 
    });
  }
};

// Get ride details
export const getRideDetails = async (req, res) => {
  try {
    const { rideId } = req.params;

    const ride = await Ride.findById(rideId)
      .populate('riderId', 'name phone')
      .populate('driverId', 'name phone');
    
    if (!ride) {
      return res.status(404).json({ 
        success: false, 
        message: 'Ride not found' 
      });
    }

    res.status(200).json({ 
      success: true, 
      ride
    });
  } catch (error) {
    console.error('Get Ride Details Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch ride details' 
    });
  }
};

// Payment webhook (for Instamojo)
export const paymentWebhook = async (req, res) => {
  try {
    const paymentData = req.body;
    console.log('Payment webhook received:', paymentData);

    // In production, verify the webhook signature
    // For now, just acknowledge receipt
    res.status(200).send('OK');
  } catch (error) {
    console.error('Payment Webhook Error:', error);
    res.status(500).send('Error');
  }
};
