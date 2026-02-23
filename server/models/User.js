import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  role: {
    type: String,
    enum: ['rider', 'driver'],
    required: true
  },
  isAvailable: {
    type: Boolean,
    default: false
  },
  socketId: {
    type: String,
    default: null
  },
  currentLocation: {
    lat: Number,
    lng: Number
  }
}, {
  timestamps: true
});

const User = mongoose.model('User', userSchema);

export default User;
