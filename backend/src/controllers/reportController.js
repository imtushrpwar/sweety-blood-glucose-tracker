
const pool = require("../config/db");

// Validate date in YYYY-MM-DD format
const isValidDate = (date) => {
    if (typeof date !== "string") return false;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const parsedDate = new Date(`${date}T00:00:00Z`);

    return (
        !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === date
    );
};

// Get date boundaries for reports
const getDateRanges = (date) => {
    const [year, month, day] = date.split("-").map(Number);

    const selectedDate = new Date(Date.UTC(year, month - 1, day));

    const monthStart = new Date(Date.UTC(year, month - 1, 1));

    const previousMonthStart = new Date(
        Date.UTC(year, month - 2, 1)
    );

    const previousMonthEnd = new Date(
        Date.UTC(year, month - 1, 0)
    );

    const formatDate = (date) =>
        date.toISOString().slice(0, 10);

    return {
        selectedDate: formatDate(selectedDate),
        monthStart: formatDate(monthStart),
        previousMonthStart: formatDate(previousMonthStart),
        previousMonthEnd: formatDate(previousMonthEnd)
    };
};

// Common report query
const generateReport = async (
    userId,
    startDate,
    endDate
) => {
    const result = await pool.query(
        `SELECT
            COALESCE(MAX(value), 0)::int AS highest,
            COALESCE(MIN(value), 0)::int AS lowest,
            ROUND(AVG(value), 1)::numeric AS average,
            COUNT(*)::int AS total_readings
         FROM glucose_readings
         WHERE user_id = $1
         AND reading_date >= $2
         AND reading_date <= $3`,
        [userId, startDate, endDate]
    );

    const data = result.rows[0];

    return {
        highest: data.total_readings > 0 ? data.highest : null,
        lowest: data.total_readings > 0 ? data.lowest : null,
        average: data.average !== null
            ? Number(data.average)
            : null,
        total_readings: data.total_readings
    };
};

// ================= DAILY REPORT =================

const getDailyReport = async (req, res) => {
    try {
        const userId = req.user.userId;

        const date = req.query.date;

        if (!isValidDate(date)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid date in YYYY-MM-DD format."
            });
        }

        const report = await generateReport(
            userId,
            date,
            date
        );

        // Get individual readings
        const readingsResult = await pool.query(
            `SELECT id, reading_date, time_slot, value
             FROM glucose_readings
             WHERE user_id = $1
             AND reading_date = $2
             ORDER BY
             CASE time_slot
                WHEN 'Morning' THEN 1
                WHEN 'After breakfast' THEN 2
                WHEN 'After lunch' THEN 3
                WHEN 'After dinner' THEN 4
             END`,
            [userId, date]
        );

        return res.status(200).json({
            success: true,
            report_type: "daily",
            date,
            report,
            readings: readingsResult.rows
        });

    } catch (error) {
        console.error("Daily report error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to generate daily report."
        });
    }
};

// ================= MONTH-TO-DATE REPORT =================

const getMonthToDateReport = async (req, res) => {
    try {
        const userId = req.user.userId;

        const date = req.query.date;

        if (!isValidDate(date)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid date in YYYY-MM-DD format."
            });
        }

        const ranges = getDateRanges(date);

        const report = await generateReport(
            userId,
            ranges.monthStart,
            ranges.selectedDate
        );

        return res.status(200).json({
            success: true,
            report_type: "month-to-date",
            start_date: ranges.monthStart,
            end_date: ranges.selectedDate,
            report
        });

    } catch (error) {
        console.error("Month-to-date report error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to generate month-to-date report."
        });
    }
};

// ================= PREVIOUS MONTH REPORT =================

const getMonthlyReport = async (req, res) => {
    try {
        const userId = req.user.userId;

        const date = req.query.date;

        if (!isValidDate(date)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid date in YYYY-MM-DD format."
            });
        }

        const ranges = getDateRanges(date);

        const report = await generateReport(
            userId,
            ranges.previousMonthStart,
            ranges.previousMonthEnd
        );

        return res.status(200).json({
            success: true,
            report_type: "monthly",
            start_date: ranges.previousMonthStart,
            end_date: ranges.previousMonthEnd,
            report
        });

    } catch (error) {
        console.error("Monthly report error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to generate monthly report."
        });
    }
};

module.exports = {
    getDailyReport,
    getMonthToDateReport,
    getMonthlyReport
};
