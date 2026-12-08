require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const User = require('./models/User');
const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');

const seedData = async () => {
  try {
    await connectDB();

    // Clear existing data so re-seeding is clean and repeatable
    await Appointment.deleteMany({});
    await Doctor.deleteMany({});
    await User.deleteMany({});

    const doctorPassword = await bcrypt.hash('Doctor@123', 10);
    const patientPassword = await bcrypt.hash('Patient@123', 10);

    // Create 1 User account per Doctor + 1 Patient User account
    const doctorUsers = await User.insertMany([
      {
        name: 'Dr. Aarav Mehta',
        email: 'doctor@medislot.com',
        password: doctorPassword,
        phone: '9876543210',
        role: 'doctor',
      },
      {
        name: 'Dr. Priya Nair',
        email: 'priya@medislot.com',
        password: doctorPassword,
        phone: '9876543211',
        role: 'doctor',
      },
      {
        name: 'Dr. Rohan Kapoor',
        email: 'rohan@medislot.com',
        password: doctorPassword,
        phone: '9876543212',
        role: 'doctor',
      },
    ]);

    await User.create({
      name: 'Riya Sharma',
      email: 'patient@medislot.com',
      password: patientPassword,
      phone: '9123456789',
      role: 'patient',
    });

    // Link each Doctor profile to its own User via userId (at least one unavailable)
    const doctors = await Doctor.insertMany([
      {
        userId: doctorUsers[0]._id,
        name: 'Dr. Aarav Mehta',
        specialization: 'General Physician',
        consultationFee: 500,
        isAvailable: true,
      },
      {
        userId: doctorUsers[1]._id,
        name: 'Dr. Priya Nair',
        specialization: 'Dermatologist',
        consultationFee: 800,
        isAvailable: true,
      },
      {
        userId: doctorUsers[2]._id,
        name: 'Dr. Rohan Kapoor',
        specialization: 'Cardiologist',
        consultationFee: 1200,
        isAvailable: false,
      },
    ]);

    console.log('\n--- MediSlot Seed Complete ---');
    console.log('Doctor Logins (password: Doctor@123):');
    doctorUsers.forEach((u, idx) => {
      console.log(`  - ${u.email} -> ${doctors[idx].name} (Doctor ID: ${doctors[idx]._id})`);
    });
    console.log('Patient Login -> email: patient@medislot.com | password: Patient@123 | role: patient');

    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
};

seedData();
