
const pool = require("../config/db");

const TIME_SLOTS = [
    "Morning",
    "After breakfast",
    "After lunch",
    "After dinner"
];

// Validate date format and future dates
const isValidDate = (date) => {
    if (typeof date !== "string") return false;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;

    const parsedDate = new Date(`${date}T00:00:00Z`);

    return (
        !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === date
    );
};

const isFutureDate = async (date) => {
    const result = await pool.query(
        "SELECT $1::date > CURRENT_DATE AS future",
        [date]
    );

    return result.rows[0].future;
};

// ================= ADD READING =================

const addReading = async (req, res) => {
    try {
        const { reading_date, time_slot, value } = req.body;
        const userId = req.user.userId;

        // Value required
        if (
            value === undefined ||
            value === null ||
            value === ""
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a glucose value."
            });
        }

        // Whole number between 40 and 600
        if (
            !Number.isInteger(value) ||
            value < 40 ||
            value > 600
        ) {
            return res.status(400).json({
                success: false,
                message: "Value must be between 40 and 600 mg/dl."
            });
        }

        // Validate date
        if (!isValidDate(reading_date)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid date."
            });
        }

        if (await isFutureDate(reading_date)) {
            return res.status(400).json({
                success: false,
                message: "Date cannot be in the future."
            });
        }

        // Validate time slot
        if (!TIME_SLOTS.includes(time_slot)) {
            return res.status(400).json({
                success: false,
                message: "Please select a valid time slot."
            });
        }

        // Check duplicate slot
        const existing = await pool.query(
            `SELECT id FROM glucose_readings
             WHERE user_id = $1
             AND reading_date = $2
             AND time_slot = $3`,
            [userId, reading_date, time_slot]
        );

        if (existing.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: `You already have an ${time_slot} reading for this date.`
            });
        }

        // Check maximum 4 readings per day
        const countResult = await pool.query(
            `SELECT COUNT(*)::int AS total
             FROM glucose_readings
             WHERE user_id = $1 AND reading_date = $2`,
            [userId, reading_date]
        );

        if (countResult.rows[0].total >= 4) {
            return res.status(400).json({
                success: false,
                message: "You can add only 4 readings per day."
            });
        }

        // Insert reading
        const result = await pool.query(
            `INSERT INTO glucose_readings
             (user_id, reading_date, time_slot, value)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [userId, reading_date, time_slot, value]
        );

        return res.status(201).json({
            success: true,
            message: "Glucose reading added successfully.",
            reading: result.rows[0]
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "A reading already exists for this time slot and date."
            });
        }

        console.error("Add reading error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to add glucose reading."
        });
    }
};

// ================= GET ALL READINGS =================

const getReadings = async (req, res) => {
    try {
        const userId = req.user.userId;

        const result = await pool.query(
            `SELECT id, reading_date, time_slot, value,
                    created_at, updated_at
             FROM glucose_readings
             WHERE user_id = $1
             ORDER BY reading_date DESC,
             CASE time_slot
                 WHEN 'Morning' THEN 1
                 WHEN 'After breakfast' THEN 2
                 WHEN 'After lunch' THEN 3
                 WHEN 'After dinner' THEN 4
             END`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            readings: result.rows
        });

    } catch (error) {
        console.error("Get readings error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve readings."
        });
    }
};

// ================= GET SINGLE READING =================

const getReadingById = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { id } = req.params;

        const result = await pool.query(
            `SELECT id, reading_date, time_slot, value,
                    created_at, updated_at
             FROM glucose_readings
             WHERE id = $1 AND user_id = $2`,
            [id, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Reading not found."
            });
        }

        return res.status(200).json({
            success: true,
            reading: result.rows[0]
        });

    } catch (error) {
        console.error("Get reading error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve reading."
        });
    }
};

// ================= UPDATE READING =================

const updateReading = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { id } = req.params;
        const { reading_date, time_slot, value } = req.body;

        if (
            value === undefined ||
            value === null ||
            value === ""
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a glucose value."
            });
        }

        if (
            !Number.isInteger(value) ||
            value < 40 ||
            value > 600
        ) {
            return res.status(400).json({
                success: false,
                message: "Value must be between 40 and 600 mg/dl."
            });
        }

        if (!isValidDate(reading_date)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid date."
            });
        }

        if (await isFutureDate(reading_date)) {
            return res.status(400).json({
                success: false,
                message: "Date cannot be in the future."
            });
        }

        if (!TIME_SLOTS.includes(time_slot)) {
            return res.status(400).json({
                success: false,
                message: "Please select a valid time slot."
            });
        }

        // Confirm ownership
        const existing = await pool.query(
            `SELECT id FROM glucose_readings
             WHERE id = $1 AND user_id = $2`,
            [id, userId]
        );

        if (existing.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Reading not found."
            });
        }

        // Check duplicate slot, excluding current reading
        const duplicate = await pool.query(
            `SELECT id FROM glucose_readings
             WHERE user_id = $1
             AND reading_date = $2
             AND time_slot = $3
             AND id != $4`,
            [userId, reading_date, time_slot, id]
        );

        if (duplicate.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: `You already have an ${time_slot} reading for this date.`
            });
        }

        const result = await pool.query(
            `UPDATE glucose_readings
             SET reading_date = $1,
                 time_slot = $2,
                 value = $3,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $4 AND user_id = $5
             RETURNING *`,
            [reading_date, time_slot, value, id, userId]
        );

        return res.status(200).json({
            success: true,
            message: "Glucose reading updated successfully.",
            reading: result.rows[0]
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "A reading already exists for this time slot and date."
            });
        }

        console.error("Update reading error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update reading."
        });
    }
};

// ================= DELETE READING =================

const deleteReading = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { id } = req.params;

        const result = await pool.query(
            `DELETE FROM glucose_readings
             WHERE id = $1 AND user_id = $2
             RETURNING id`,
            [id, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Reading not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Glucose reading deleted successfully."
        });

    } catch (error) {
        console.error("Delete reading error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to delete reading."
        });
    }
};

module.exports = {
    addReading,
    getReadings,
    getReadingById,
    updateReading,
    deleteReading
};
