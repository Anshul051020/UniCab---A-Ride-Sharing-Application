import mongoose from 'mongoose';

const rideSchema = new mongoose.Schema({
  riderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  driverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  type: {
    type: String,
    enum: ['INSTANT', 'POOL'],
    required: true
  },
  status: {
    type: String,
    enum: ['SEARCHING', 'PAYMENT_PENDING', 'CONFIRMED', 'STARTED', 'COMPLETED', 'CANCELLED'],
    default: 'SEARCHING'
  },
  source: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    name: { type: String, required: true }
  },
  destination: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    name: { type: String, required: true }
  },
  fare: {
    type: Number,
    required: true
  },
  distance: {
    type: Number,
    required: true
  },
  paymentId: {
    type: String,
    default: null
  },
  paymentLink: {
    type: String,
    default: null
  },
  otp: {
    type: String,
    default: null
  },
  scheduledTime: {
    type: Date,
    default: null
  },
  availableSeats: {
    type: Number,
    default: 1
  }
}, {
  timestamps: true
});

const Ride = mongoose.model('Ride', rideSchema);

export default Ride;
