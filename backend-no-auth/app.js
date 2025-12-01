require("dotenv").config();
const express = require("express");
const app = express();

const jobRouter = require("./routes/jobRouter");
const { unknownEndpoint, errorHandler } = require("./middleware/customMiddleware");
const connectDB = require("./config/db");
const cors = require("cors");

// Middleware
app.use(cors());
app.use(express.json());

// Connect to DB
connectDB();

// Routes
app.use("/api/jobs", jobRouter);

// Error handlers
app.use(unknownEndpoint);
app.use(errorHandler);

module.exports = app;
