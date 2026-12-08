require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medislot';

const seedDatabase = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB for seeding');

    const doctorsData = [
      {
        name: 'Dr. Aarti Patel',
        specialization: 'General Medicine',
        consultationFee: 500,
        isAvailable: true
      },
      {
        name: 'Dr. Rohan Mehta',
        specialization: 'Cardiology',
        consultationFee: 1200,
        isAvailable: true
      },
      {
        name: 'Dr. Sneha Desai',
        specialization: 'Dermatology',
        consultationFee: 700,
        isAvailable: true
      },
      {
        name: 'Dr. Vikram Shah',
        specialization: 'Orthopedics',
        consultationFee: 900,
        isAvailable: false
      }
    ];

    for (const doc of doctorsData) {
      await Doctor.findOneAndUpdate({ name: doc.name }, doc, {
        upsert: true,
        new: true,
        runValidators: true
      });
    }

    // Seed one doctor login account and one sample patient account
    const doctorPassword = await bcrypt.hash('Doctor@123', 10);
    await User.findOneAndUpdate(
      { email: 'doctor@medislot.com' },
      {
        name: 'Dr. Aarti Patel',
        email: 'doctor@medislot.com',
        password: doctorPassword,
        phone: '9876543210',
        role: 'doctor'
      },
      { upsert: true, new: true, runValidators: true }
    );

    const patientPassword = await bcrypt.hash('Patient@123', 10);
    await User.findOneAndUpdate(
      { email: 'patient@medislot.com' },
      {
        name: 'Harshit Parmar',
        email: 'patient@medislot.com',
        password: patientPassword,
        phone: '9876501234',
        role: 'patient'
      },
      { upsert: true, new: true, runValidators: true }
    );

    console.log('Seed completed successfully (4 doctors, 1 doctor user, 1 patient user)');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seedDatabase();
