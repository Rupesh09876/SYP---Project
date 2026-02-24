const { db } = require('../config/db');
const { appointmentsTable } = require('../config/schema');
const { eq } = require('drizzle-orm');

// Create Appointment
const createAppointment = async (req, res) => {
  try {
    const { patient_id, doctor_id, appointment_date, notes } = req.body;

    if (!patient_id || !doctor_id || !appointment_date) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    // Convert string to Date object
    const appointmentDateObj = new Date(appointment_date);
    if (isNaN(appointmentDateObj)) {
      return res.status(400).json({ success: false, message: 'Invalid appointment date' });
    }

    const [newAppointment] = await db.insert(appointmentsTable)
      .values({ 
        patient_id, 
        doctor_id, 
        appointment_date: appointmentDateObj, 
        notes 
      })
      .returning();

    res.status(201).json({ success: true, data: newAppointment });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Update Appointment
const updateAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { appointment_date, status, notes } = req.body;

    let updateData = {};
    if (appointment_date) {
      const appointmentDateObj = new Date(appointment_date);
      if (isNaN(appointmentDateObj)) {
        return res.status(400).json({ success: false, message: 'Invalid appointment date' });
      }
      updateData.appointment_date = appointmentDateObj;
    }
    if (status) updateData.status = status;
    if (notes) updateData.notes = notes;
    updateData.updated_at = new Date();

    const [updatedAppointment] = await db.update(appointmentsTable)
      .set(updateData)
      .where(eq(appointmentsTable.id, parseInt(id)))
      .returning();

    if (!updatedAppointment) return res.status(404).json({ success: false, message: 'Appointment not found' });

    res.json({ success: true, data: updatedAppointment });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};


// Get All Appointments
const getAppointments = async (req, res) => {
  try {
    const appointments = await db.select().from(appointmentsTable);
    res.json({ success: true, data: appointments });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Get Appointment by ID
const getAppointmentById = async (req, res) => {
  try {
    const { id } = req.params;
    const [appointment] = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, parseInt(id)));
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });
    res.json({ success: true, data: appointment });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Delete Appointment
const deleteAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    await db.delete(appointmentsTable).where(eq(appointmentsTable.id, parseInt(id)));
    res.json({ success: true, message: 'Appointment deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  createAppointment,
  getAppointments,
  getAppointmentById,
  updateAppointment,
  deleteAppointment
};
