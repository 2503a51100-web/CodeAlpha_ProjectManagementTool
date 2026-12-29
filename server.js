
require("dotenv").config();

const express = require("express");
const http = require("http");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

const connectDB = require("./config/db");

const app = express();
const server = http.createServer(app);

// Socket.IO configuration
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST", "PUT", "DELETE"]
    }
});

// Authenticate Socket.IO connections
io.use((socket, next) => {
    try {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error("Authentication required"));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        socket.data.userId = decoded.id;

        next();

    } catch (error) {
        next(new Error("Invalid or expired token"));
    }
});

// Make Socket.IO accessible inside API routes
app.set("io", io);

// Middleware
app.use(cors());
app.use(express.json());

// Attach Socket.IO to every request
app.use((req, res, next) => {
    req.io = io;
    next();
});

// Serve frontend files
app.use(express.static("public"));

// Database connection
connectDB();

// API routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/projects", require("./routes/projectRoutes"));
app.use("/api/tasks", require("./routes/taskRoutes"));
app.use("/api/comments", require("./routes/commentRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));

// API information
app.get("/api", (req, res) => {
    res.json({
        success: true,
        message: "Welcome to Planora API!",
        status: "Server is running"
    });
});

// Socket.IO connection
io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    // Join the user's private notification room
    socket.join(`user:${socket.data.userId}`);

    socket.on("joinProject", (projectId) => {
        socket.join(projectId);
    });

    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.id);
    });
});

// Start server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`Planora server running on port ${PORT}`);
    console.log(`Open Planora: http://localhost:${PORT}`);
});
