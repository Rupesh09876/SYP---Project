const bcrypt = require('bcryptjs');
const { db } = require('../config/db');
const { usersTable } = require('../config/schema');
const { eq } = require('drizzle-orm');
const { generateToken } = require('../utils/jwt');
const {
    validateEmail,
    validateNepaliPhone,
    validatePassword,
    validateName,
    validateRole,
    formatPhoneNumber
} = require('../utils/validation');

const register = async (req, res) => {
    try {
        const { email, password, role, first_name, last_name, phone } = req.body;

        // Validation
        if (!email || !password || !role || !first_name || !last_name) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required (email, password, role, first_name, last_name)'
            });
        }

        // Email validation
        if (!validateEmail(email)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid email address'
            });
        }

        // Role validation
        if (!validateRole(role)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid role. Must be admin, doctor, or patient'
            });
        }

        // Name validation
        if (!validateName(first_name) || !validateName(last_name)) {
            return res.status(400).json({
                success: false,
                message: 'First name and last name must be between 2 and 100 characters'
            });
        }

        // Password validation
        if (!validatePassword(password)) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 6 characters long'
            });
        }

        // Phone validation and formatting
        let formattedPhone = null;
        if (phone) {
            formattedPhone = formatPhoneNumber(phone);
            if (!validateNepaliPhone(formattedPhone)) {
                return res.status(400).json({
                    success: false,
                    message: 'Phone number must be a valid Nepali number starting with +9779 followed by 9 digits (e.g., +9779804077492)'
                });
            }
        }

        // Check if user already exists
        const existingUsers = await db.select().from(usersTable).where(eq(usersTable.email, email));

        if (existingUsers.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'User with this email already exists'
            });
        }

        // Check if phone already exists (if provided)
        if (formattedPhone) {
            const existingPhones = await db.select().from(usersTable).where(eq(usersTable.phone, formattedPhone));

            if (existingPhones.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'User with this phone number already exists'
                });
            }
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create user
        const [newUser] = await db.insert(usersTable).values({
            email,
            password_hash: hashedPassword,
            role,
            first_name,
            last_name,
            phone: formattedPhone
        }).returning();

        // Generate token
        const token = generateToken(newUser.id);

        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            data: {
                user: {
                    id: newUser.id,
                    email: newUser.email,
                    role: newUser.role,
                    first_name: newUser.first_name,
                    last_name: newUser.last_name,
                    phone: newUser.phone,
                    created_at: newUser.created_at
                },
                token
            }
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error during registration'
        });
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }

        // Find user
        const users = await db.select().from(usersTable).where(eq(usersTable.email, email));

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const user = users[0];

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // Generate token
        const token = generateToken(user.id);

        // Remove password from user object
        const { password_hash, ...userWithoutPassword } = user;

        res.json({
            success: true,
            message: 'Login successful',
            data: {
                user: userWithoutPassword,
                token
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error during login'
        });
    }
};

const getProfile = async (req, res) => {
    try {
        const users = await db.select({
            id: usersTable.id,
            email: usersTable.email,
            role: usersTable.role,
            first_name: usersTable.first_name,
            last_name: usersTable.last_name,
            phone: usersTable.phone,
            created_at: usersTable.created_at
        }).from(usersTable).where(eq(usersTable.id, req.user.id));

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            data: {
                user: users[0]
            }
        });

    } catch (error) {
        console.error('Profile fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update profile with phone validation
const updateProfile = async (req, res) => {
    try {
        const { first_name, last_name, phone } = req.body;
        const userId = req.user.id;

        // Validation
        if (!first_name || !last_name) {
            return res.status(400).json({
                success: false,
                message: 'First name and last name are required'
            });
        }

        if (!validateName(first_name) || !validateName(last_name)) {
            return res.status(400).json({
                success: false,
                message: 'First name and last name must be between 2 and 100 characters'
            });
        }

        // Phone validation and formatting
        let formattedPhone = null;
        if (phone) {
            formattedPhone = formatPhoneNumber(phone);
            if (!validateNepaliPhone(formattedPhone)) {
                return res.status(400).json({
                    success: false,
                    message: 'Phone number must be a valid Nepali number starting with +9779 followed by 9 digits (e.g., +9779804077492)'
                });
            }

            // Check if phone is already used by another user
            // Note: Drizzle doesn't support complex queries like "where phone = ? AND id != ?" easily in one go without `and` and `ne` operators
            // We can fetch by phone and check ID in JS or use advanced operators
            const { and, ne } = require('drizzle-orm');
            const existingPhones = await db.select().from(usersTable).where(
                and(
                    eq(usersTable.phone, formattedPhone),
                    ne(usersTable.id, userId)
                )
            );

            if (existingPhones.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'This phone number is already registered with another account'
                });
            }
        }

        // Update user
        const [updatedUser] = await db.update(usersTable)
            .set({
                first_name,
                last_name,
                phone: formattedPhone,
                updated_at: new Date()
            })
            .where(eq(usersTable.id, userId))
            .returning();

        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            message: 'Profile updated successfully',
            data: {
                user: {
                    id: updatedUser.id,
                    email: updatedUser.email,
                    role: updatedUser.role,
                    first_name: updatedUser.first_name,
                    last_name: updatedUser.last_name,
                    phone: updatedUser.phone,
                    created_at: updatedUser.created_at
                }
            }
        });

    } catch (error) {
        console.error('Profile update error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error during profile update'
        });
    }
};

module.exports = { register, login, getProfile, updateProfile };