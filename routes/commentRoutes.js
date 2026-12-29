
const express = require("express");
const mongoose = require("mongoose");

const Comment = require("../models/Comment");
const Task = require("../models/Task");
const Project = require("../models/Project");
const protect = require("../middleware/auth");

const router = express.Router();

router.use(protect);


// ADD COMMENT
router.post("/:taskId", async (req, res) => {
    try {
        const { message } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Comment cannot be empty."
            });
        }

        if (!mongoose.isValidObjectId(req.params.taskId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID."
            });
        }

        const task = await Task.findById(req.params.taskId);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found."
            });
        }

        const project = await Project.findOne({
            _id: task.project,
            members: req.user.id
        });

        if (!project) {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        const comment = await Comment.create({
            task: task._id,
            user: req.user.id,
            message: message.trim()
        });

        await comment.populate("user", "name email");

        // Notify everyone in this project's room
        req.io.to(task.project.toString()).emit("newComment", {
    taskId: task._id.toString(),
    comment
});

        res.status(201).json({
            success: true,
            message: "Comment added successfully!",
            comment
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// GET ALL COMMENTS FOR A TASK
router.get("/:taskId", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.taskId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID."
            });
        }

        const task = await Task.findById(req.params.taskId);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found."
            });
        }

        const project = await Project.findOne({
            _id: task.project,
            members: req.user.id
        });

        if (!project) {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        const comments = await Comment.find({
            task: req.params.taskId
        })
            .populate("user", "name email")
            .sort({ createdAt: 1 });

        res.json({
            success: true,
            count: comments.length,
            comments
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


 // DELETE OWN COMMENT
router.delete("/:commentId", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.commentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid comment ID."
            });
        }

        const comment = await Comment.findOne({
            _id: req.params.commentId,
            user: req.user.id
        });

        if (!comment) {
            return res.status(404).json({
                success: false,
                message: "Comment not found or you cannot delete it."
            });
        }

        const task = await Task.findById(comment.task);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Associated task not found."
            });
        }

        const project = await Project.findOne({
            _id: task.project,
            members: req.user.id
        });

        if (!project) {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        // Save IDs before deleting the comment
        const taskId = task._id.toString();
        const commentId = comment._id.toString();
        const projectId = task.project.toString();

        await comment.deleteOne();

        // Notify everyone in this project's room
        req.io.to(projectId).emit("commentDeleted", {
            taskId,
            commentId
        });

        res.json({
            success: true,
            message: "Comment deleted successfully."
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;