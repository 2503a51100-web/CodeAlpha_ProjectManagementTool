
const express = require("express");
const mongoose = require("mongoose");

const Task = require("../models/Task");
const Project = require("../models/Project");
const Comment = require("../models/Comment");
const Notification = require("../models/Notification");
const protect = require("../middleware/auth");

const router = express.Router();

router.use(protect);

// ======================================
// CREATE TASK
// ======================================

router.post("/", async (req, res) => {
    try {
        const {
            title,
            description,
            project,
            assignedTo,
            priority,
            dueDate
        } = req.body;

        if (!title || !title.trim() || !project) {
            return res.status(400).json({
                success: false,
                message: "Task title and project ID are required."
            });
        }

        if (!mongoose.isValidObjectId(project)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID."
            });
        }

        const projectData = await Project.findOne({
            _id: project,
            members: req.user.id
        });

        if (!projectData) {
            return res.status(404).json({
                success: false,
                message: "Project not found or access denied."
            });
        }

        if (assignedTo) {
            if (!mongoose.isValidObjectId(assignedTo)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid assignee ID."
                });
            }

            const isMember = projectData.members.some(
                member => member.toString() === assignedTo
            );

            if (!isMember) {
                return res.status(400).json({
                    success: false,
                    message: "Assignee must be a project member."
                });
            }
        }

        const task = await Task.create({
            title: title.trim(),
            description,
            project,
            assignedTo: assignedTo || null,
            createdBy: req.user.id,
            priority: priority || "Medium",
            dueDate: dueDate || null
        });

        // CREATE ASSIGNMENT NOTIFICATION
        if (
            assignedTo &&
            assignedTo.toString() !== req.user.id.toString()
        ) {
            const notification = await Notification.create({
                recipient: assignedTo,
                sender: req.user.id,
                project: projectData._id,
                task: task._id,
                message: `You have been assigned a new task: ${task.title}`
            });

            const populatedNotification = await Notification.findById(
                notification._id
            )
                .populate("sender", "name email")
                .populate("recipient", "name email")
                .populate("task", "title");

            // Send notification ONLY to the assigned user
            req.io.to(`user:${assignedTo}`).emit(
                "newNotification",
                populatedNotification
            );
        }

        res.status(201).json({
            success: true,
            message: "Task created successfully!",
            task
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// ======================================
// GET ALL TASKS IN A PROJECT
// ======================================

router.get("/project/:projectId", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.projectId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID."
            });
        }

        const project = await Project.findOne({
            _id: req.params.projectId,
            members: req.user.id
        });

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found or access denied."
            });
        }

        const tasks = await Task.find({
            project: req.params.projectId
        })
            .populate("assignedTo", "name email")
            .populate("createdBy", "name email")
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: tasks.length,
            tasks
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// ======================================
// GET SINGLE TASK
// ======================================

router.get("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID."
            });
        }

        const task = await Task.findById(req.params.id)
            .populate("assignedTo", "name email")
            .populate("createdBy", "name email");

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

        res.json({
            success: true,
            task
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// ======================================
// UPDATE TASK
// ======================================

router.put("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID."
            });
        }

        const task = await Task.findById(req.params.id);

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

        const previousStatus = task.status;

        const previousAssignee = task.assignedTo
            ? task.assignedTo.toString()
            : null;

        const {
            title,
            description,
            assignedTo,
            status,
            priority,
            dueDate
        } = req.body;

        if (title !== undefined) {
            if (!title.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Task title cannot be empty."
                });
            }

            task.title = title.trim();
        }

        if (description !== undefined) task.description = description;
        if (status !== undefined) task.status = status;
        if (priority !== undefined) task.priority = priority;
        if (dueDate !== undefined) task.dueDate = dueDate || null;

        if (assignedTo !== undefined) {
            if (assignedTo === null || assignedTo === "") {
                task.assignedTo = null;
            } else {
                if (!mongoose.isValidObjectId(assignedTo)) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid assignee ID."
                    });
                }

                const isMember = project.members.some(
                    member => member.toString() === assignedTo
                );

                if (!isMember) {
                    return res.status(400).json({
                        success: false,
                        message: "Assignee must be a project member."
                    });
                }

                task.assignedTo = assignedTo;
            }
        }

        await task.save();

        // CREATE NOTIFICATION ONLY WHEN ASSIGNEE CHANGES
        const newAssignee = task.assignedTo
            ? task.assignedTo.toString()
            : null;

        if (
            newAssignee &&
            newAssignee !== previousAssignee &&
            newAssignee !== req.user.id.toString()
        ) {
            const notification = await Notification.create({
                recipient: newAssignee,
                sender: req.user.id,
                project: project._id,
                task: task._id,
                message: `You have been assigned a task: ${task.title}`
            });

            const populatedNotification = await Notification.findById(
                notification._id
            )
                .populate("sender", "name email")
                .populate("recipient", "name email")
                .populate("task", "title");

            // Send notification ONLY to the newly assigned user
            req.io.to(`user:${newAssignee}`).emit(
                "newNotification",
                populatedNotification
            );
        }

        // REAL-TIME TASK STATUS UPDATE
        if (status !== undefined && previousStatus !== task.status) {
            req.io.to(task.project.toString()).emit("taskUpdated", {
                taskId: task._id.toString(),
                projectId: task.project.toString(),
                status: task.status
            });
        }

        res.json({
            success: true,
            message: "Task updated successfully!",
            task
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// ======================================
// DELETE TASK
// ======================================

router.delete("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID."
            });
        }

        const task = await Task.findById(req.params.id);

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

        await Comment.deleteMany({ task: task._id });
        await task.deleteOne();

        res.json({
            success: true,
            message: "Task and its comments deleted successfully."
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;
