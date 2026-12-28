const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const readingRoutes = require("./routes/readingRoutes");

const app = express();

app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to Sweety Blood Glucose Tracker API"
    });
});

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/readings", readingRoutes);


module.exports = app;