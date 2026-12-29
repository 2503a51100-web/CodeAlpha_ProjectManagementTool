
const express = require("express");
const mongoose = require("mongoose");

const Project = require("../models/Project");
const Task = require("../models/Task");
const Comment = require("../models/Comment");
const User = require("../models/User");
const protect = require("../middleware/auth");

const router = express.Router();

// All project routes require login
router.use(protect);

// CREATE PROJECT
router.post("/", async (req, res) => {
    try {
        const { name, description, members, dueDate } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Project name is required."
            });
        }

        const projectMembers = [
            req.user.id,
            ...(Array.isArray(members) ? members : [])
        ];

        const project = await Project.create({
            name: name.trim(),
            description,
            owner: req.user.id,
            members: [...new Set(projectMembers.map(String))],
            dueDate: dueDate || null
        });

        res.status(201).json({
            success: true,
            message: "Project created successfully!",
            project
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// ADD TEAM MEMBER
router.post("/:id/members", async (req, res) => {
    try {
        const { email } = req.body;

        if (!email || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: "Member email is required."
            });
        }

        const project = await Project.findOne({
            _id: req.params.id,
            owner: req.user.id
        });

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found or you are not the owner."
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "No Planora account found with this email."
            });
        }

        if (project.members.some(member => member.toString() === user._id.toString())) {
            return res.status(400).json({
                success: false,
                message: "This user is already a project member."
            });
        }

        project.members.push(user._id);
        await project.save();

        res.json({
            success: true,
            message: `${user.name} added to the project successfully!`
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// GET ALL MY PROJECTS
router.get("/", async (req, res) => {
    try {
        const projects = await Project.find({
            members: req.user.id
        })
            .populate("owner", "name email")
            .populate("members", "name email")
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: projects.length,
            projects
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// GET SINGLE PROJECT
router.get("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID."
            });
        }

        const project = await Project.findOne({
            _id: req.params.id,
            members: req.user.id
        })
            .populate("owner", "name email")
            .populate("members", "name email");

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found or access denied."
            });
        }

        res.json({
            success: true,
            project
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// UPDATE PROJECT
router.put("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID."
            });
        }

        const project = await Project.findById(req.params.id);

        console.log("JWT USER ID:", req.user.id);
        console.log("PROJECT OWNER ID:", project?.owner);
        console.log("PROJECT ID:", req.params.id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found or you are not the owner."
            });
        }

        const { name, description, status, dueDate } = req.body;

        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Project name cannot be empty."
                });
            }
            project.name = name.trim();
        }

        if (description !== undefined) project.description = description;
        if (status !== undefined) project.status = status;
        if (dueDate !== undefined) project.dueDate = dueDate || null;

        await project.save();

        res.json({
            success: true,
            message: "Project updated successfully!",
            project
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// DELETE PROJECT
router.delete("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID."
            });
        }

        const project = await Project.findOne({
            _id: req.params.id,
            owner: req.user.id
        });

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found or you are not the owner."
            });
        }

        const tasks = await Task.find({
            project: project._id
        }).select("_id");

        const taskIds = tasks.map(task => task._id);

        await Comment.deleteMany({ task: { $in: taskIds } });
        await Task.deleteMany({ project: project._id });
        await project.deleteOne();

        res.json({
            success: true,
            message: "Project and its tasks and comments deleted successfully."
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;
