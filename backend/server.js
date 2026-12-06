
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const authMiddleware = require("./middleware/authMiddleware");
const storyRoutes = require("./routes/storyRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());

app.use(cors({
    origin: [
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json({ limit: "10kb" }));

app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-7",
    legacyHeaders: false
}));
app.use("/api/stories", storyRoutes);

app.get("/", (req, res) => {
    res.json({
        message: "Welcome to StoryForge AI Backend!"
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        status: "OK",
        message: "StoryForge AI backend is running"
    });
});

app.get("/api/protected", authMiddleware, (req, res) => {
    res.json({
        message: "Authentication successful!",
        user: {
            id: req.user.id,
            email: req.user.email
        }
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
