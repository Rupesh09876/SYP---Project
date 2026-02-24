const { integer, pgTable, varchar, text, timestamp } = require("drizzle-orm/pg-core");

const usersTable = pgTable("users", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  first_name: varchar({ length: 100 }).notNull(),
  last_name: varchar({ length: 100 }).notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
  password_hash: text().notNull(),
  phone: varchar({ length: 20 }),
  role: varchar({ length: 20 }).default('patient'), // patient, doctor, admin
  created_at: timestamp().defaultNow(),
  updated_at: timestamp().defaultNow()
});

const doctorsTable = pgTable("doctors", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  first_name: varchar({ length: 100 }).notNull(),
  last_name: varchar({ length: 100 }).notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
  password_hash: text().notNull(),
  phone: varchar({ length: 20 }),
  address: varchar({ length: 255 }),
  category: varchar({ length: 100 }), // Dermatologist, Neurologist, etc.
  created_at: timestamp().defaultNow(),
  updated_at: timestamp().defaultNow()
});

const appointmentsTable = pgTable("appointments", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  patient_id: integer().notNull(),
  doctor_id: integer().notNull(),
  appointment_date: timestamp().notNull(),
  status: varchar({ length: 50 }).default('Scheduled'), // Scheduled, Completed, Cancelled
  notes: text(),
  created_at: timestamp().defaultNow(),
  updated_at: timestamp().defaultNow()
});

module.exports = { usersTable, doctorsTable, appointmentsTable };
