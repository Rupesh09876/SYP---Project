const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { db } = require('../config/db'); // your database connection
const { doctorsTable } = require('../config/schema');
const { adminAuth } = require('../middleware/auth'); // admin-only middleware

// Create a doctor (admin only)
router.post('/', adminAuth, async (req, res) => {
  try {
    const { first_name, last_name, email, password, phone, address, specialization } = req.body;

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert into DB (adjust according to your Drizzle ORM setup)
    const newDoctor = await db.insert(doctorsTable).values({
      first_name,
      last_name,
      email,
      password_hash: hashedPassword,
      phone,
      address,
      specialization
    }).returning();

    res.json({ success: true, doctor: newDoctor });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to add doctor' });
  }
});

module.exports = router;
