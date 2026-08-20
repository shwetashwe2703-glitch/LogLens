const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const logRoutes = require("./routes/logRoutes");
const jobRoutes = require("./routes/jobRoutes");

const app = express();

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

// Home route
app.get("/", (req, res) => {
    res.json({
        name: "LogLens",
        message: "Security Log Analysis API",
        status: "running"
    });
});

// Health check
app.get("/health", (req, res) => {
    res.json({
        status: "OK"
    });
});
app.use("/api/logs", logRoutes);
app.use("/api/jobs", jobRoutes);

// Start server
app.listen(PORT, () => {
    console.log(`LogLens backend running on http://localhost:${PORT}`);
});