
const API_URL = "/api";

// ======================================
// SOCKET.IO CONNECTION
// ======================================

const socket = io({
    autoConnect: false
});
// ======================================
// DOM ELEMENTS
// ======================================

const authSection = document.getElementById("auth-section");
const dashboardSection = document.getElementById("dashboard-section");

const loginTab = document.getElementById("login-tab");
const registerTab = document.getElementById("register-tab");

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

const showRegister = document.getElementById("show-register");
const showLogin = document.getElementById("show-login");

const authMessage = document.getElementById("auth-message");

const createProjectBtn = document.getElementById("create-project-btn");
const projectsCreateBtn = document.getElementById("projects-create-btn");

const projectsList = document.getElementById("projects-list");
const allProjectsList = document.getElementById("all-projects-list");

const projectModal = document.getElementById("project-modal");
const projectForm = document.getElementById("project-form");
const closeProjectModal = document.getElementById("close-project-modal");
const cancelProject = document.getElementById("cancel-project");
const saveProjectBtn = document.getElementById("save-project");
// Add Member Modal
const memberModal = document.getElementById("member-modal");
const memberForm = document.getElementById("member-form");
const addMemberBtn = document.getElementById("add-member-btn");
const closeMemberModal = document.getElementById("close-member-modal");
const cancelMemberBtn = document.getElementById("cancel-member");
const saveMemberBtn = document.getElementById("save-member");
const memberMessage = document.getElementById("member-message");
const teamSuccessMessage = document.getElementById("team-success-message");
const projectMembersList = document.getElementById("project-members-list");

// Pages
const overviewPage = document.getElementById("overview-page");
const projectsPage = document.getElementById("projects-page");
const projectDetailsPage = document.getElementById("project-details-page");
const myTasksPage = document.getElementById("my-tasks-page");

const backToProjectsBtn = document.getElementById("back-to-projects");

// Task modal
const createTaskBtn = document.getElementById("create-task-btn");
const taskModal = document.getElementById("task-modal");
const taskForm = document.getElementById("task-form");
const closeTaskModal = document.getElementById("close-task-modal");
const cancelTaskBtn = document.getElementById("cancel-task");
const saveTaskBtn = document.getElementById("save-task");

// Comments modal
const commentsModal = document.getElementById("comments-modal");
const commentsTaskTitle = document.getElementById("comments-task-title");
const commentsList = document.getElementById("comments-list");
const commentForm = document.getElementById("comment-form");
const commentMessage = document.getElementById("comment-message");
const closeCommentsModal = document.getElementById("close-comments-modal");

// Project task board
const todoTasks = document.getElementById("todo-tasks");
const progressTasks = document.getElementById("progress-tasks");
const doneTasks = document.getElementById("done-tasks");

const todoCount = document.getElementById("todo-count");
const progressCount = document.getElementById("progress-count");
const doneCount = document.getElementById("done-count");

// My Tasks board
const myTodoTasks = document.getElementById("my-todo-tasks");
const myProgressTasks = document.getElementById("my-progress-tasks");
const myDoneTasks = document.getElementById("my-done-tasks");

const myTodoCount = document.getElementById("my-todo-count");
const myProgressCount = document.getElementById("my-progress-count");
const myDoneCount = document.getElementById("my-done-count");

let currentProject = null;
let currentUser = null;
let currentPage = "overview";
let currentCommentTask = null;


// ======================================
// AUTHENTICATION
// ======================================

function showLoginForm() {
    loginForm.classList.remove("hidden");
    registerForm.classList.add("hidden");

    loginTab.classList.add("active");
    registerTab.classList.remove("active");

    authMessage.textContent = "";
}

function showRegisterForm() {
    registerForm.classList.remove("hidden");
    loginForm.classList.add("hidden");

    registerTab.classList.add("active");
    loginTab.classList.remove("active");

    authMessage.textContent = "";
}

loginTab.addEventListener("click", showLoginForm);
registerTab.addEventListener("click", showRegisterForm);
showRegister.addEventListener("click", showRegisterForm);
showLogin.addEventListener("click", showLoginForm);


// ======================================
// API HELPER
// ======================================

function getAuthHeaders() {
    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionStorage.getItem("planora_token")}`
    };
}

// ======================================
// CONNECT AUTHENTICATED SOCKET
// ======================================

function connectSocket() {
    const token = sessionStorage.getItem("planora_token");

    if (!token) return;

    socket.auth = { token };

    if (!socket.connected) {
        socket.connect();
    }
}

// ======================================
// DASHBOARD
// ======================================

function showDashboard(user) {
    currentUser = user;

    authSection.classList.add("hidden");
    dashboardSection.classList.remove("hidden");

    document.getElementById("sidebar-name").textContent = user.name;

    document.getElementById("header-user-name").textContent =
        `Welcome, ${user.name}!`;

    document.getElementById("sidebar-avatar").textContent =
        user.name.charAt(0).toUpperCase();

    showPage("overview");
    loadProjects();
}


// ======================================
// PAGE NAVIGATION
// ======================================

const navLinks = document.querySelectorAll(".nav-link");

function showPage(page) {
    currentPage = page;
    currentProject = null;

    overviewPage.classList.toggle("hidden", page !== "overview");
    projectsPage.classList.toggle("hidden", page !== "projects");
    projectDetailsPage.classList.add("hidden");
    myTasksPage.classList.toggle("hidden", page !== "tasks");

    navLinks.forEach((link) => {
        link.classList.toggle(
            "active",
            link.dataset.page === page
        );
    });

    const pageTitles = {
        overview: "Overview",
        projects: "My Projects",
        tasks: "My Tasks"
    };

    document.getElementById("page-title").textContent =
        pageTitles[page] || "Overview";

    if (page === "tasks") {
        loadMyTasks();
    }
}

navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
        e.preventDefault();
        showPage(link.dataset.page);
    });
});

// ======================================
// RENDER PROJECT TEAM MEMBERS
// ======================================

function renderProjectMembers() {
    if (!currentProject || !projectMembersList) return;

    projectMembersList.innerHTML = "";

    const members = currentProject.members || [];

    members.forEach(member => {
        const memberElement = document.createElement("div");
        memberElement.className = "project-member";

        const initial = member.name
            ? member.name.charAt(0).toUpperCase()
            : "?";

        memberElement.innerHTML = `
            <span class="member-avatar">${initial}</span>
            <div class="member-info">
                <strong>${member.name}</strong>
                <small>${member.email}</small>
            </div>
        `;

        projectMembersList.appendChild(memberElement);
    });

    if (members.length === 0) {
        projectMembersList.innerHTML =
            "<p class='empty-members'>No team members yet.</p>";
    }
}

// ======================================
// PROJECT WORKSPACE
// ======================================

function openProjectWorkspace(project) {
    currentProject = project;
    currentPage = "workspace";

    renderProjectMembers();

// Only project owner can add team members
const projectOwnerId = String(
    project.owner?._id || project.owner
);

const loggedInUserId = String(
    currentUser?._id || currentUser?.id
);

addMemberBtn.classList.toggle(
    "hidden",
    projectOwnerId !== loggedInUserId
);

    overviewPage.classList.add("hidden");
    projectsPage.classList.add("hidden");
    myTasksPage.classList.add("hidden");
    projectDetailsPage.classList.remove("hidden");

    document.getElementById("workspace-project-name").textContent =
        project.name;

    document.getElementById("workspace-project-description").textContent =
        project.description || "No description added.";

    document.getElementById("workspace-project-status").textContent =
        project.status || "Active";

    document.getElementById("page-title").textContent =
        "Project Workspace";

    navLinks.forEach((link) => {
        link.classList.toggle(
            "active",
            link.dataset.page === "projects"
        );
    });

    // Join this project's real-time room
socket.emit("joinProject", project._id);

// Load project tasks
loadProjectTasks(project._id);
}

backToProjectsBtn.addEventListener("click", () => {
    showPage("projects");
});

// ======================================
// ADD MEMBER MODAL
// ======================================

addMemberBtn.addEventListener("click", () => {
    if (!currentProject) return;

    memberForm.reset();
    memberMessage.textContent = "";
    memberModal.classList.remove("hidden");
});

closeMemberModal.addEventListener("click", () => {
    memberModal.classList.add("hidden");
});

cancelMemberBtn.addEventListener("click", () => {
    memberModal.classList.add("hidden");
});

// ======================================
// ADD TEAM MEMBER
// ======================================

memberForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!currentProject) return;

    const email = document.getElementById("member-email").value.trim();

    try {
        saveMemberBtn.disabled = true;
        saveMemberBtn.textContent = "Adding...";
        memberMessage.textContent = "";

        const response = await fetch(
            `${API_URL}/projects/${currentProject._id}/members`,
            {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({ email })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to add member.");
        }

        // Refresh project details to get the updated member list
        const projectResponse = await fetch(
            `${API_URL}/projects/${currentProject._id}`,
            { headers: getAuthHeaders() }
        );

        const projectData = await projectResponse.json();

        if (!projectResponse.ok) {
            throw new Error(projectData.message || "Member added, but refresh failed.");
        }

        currentProject = projectData.project || projectData;
        renderProjectMembers();

        memberModal.classList.add("hidden");
        teamSuccessMessage.textContent = data.message || "Team member added successfully!";
        teamSuccessMessage.style.color = "#4B7A45";
    } catch (error) {
        teamSuccessMessage.textContent = error.message;
    } finally {
        saveMemberBtn.disabled = false;
        saveMemberBtn.textContent = "Add Member";
    }
});

// ======================================
// REGISTER
// ======================================

registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("register-name").value.trim();
    const email = document.getElementById("register-email").value.trim();
    const password = document.getElementById("register-password").value;

    try {
        authMessage.textContent = "Creating your account...";

        const response = await fetch(`${API_URL}/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Registration failed.");
        }

        sessionStorage.setItem("planora_token", data.token);
        connectSocket();

        sessionStorage.setItem("planora_user", JSON.stringify(data.user));

        registerForm.reset();
        authMessage.textContent = "";

        showDashboard(data.user);

    } catch (error) {
        authMessage.textContent = error.message;
    }
});


// ======================================
// LOGIN
// ======================================

loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    try {
        authMessage.textContent = "Signing in...";

        const response = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed.");
        }

        sessionStorage.setItem("planora_token", data.token);
        sessionStorage.setItem("planora_user", JSON.stringify(data.user));

        // Connect authenticated Socket.IO
        connectSocket();

        loginForm.reset();
        authMessage.textContent = "";

        showDashboard(data.user);

    } catch (error) {
        authMessage.textContent = error.message;
    }
});



// ======================================
// LOGOUT
// ======================================

document.getElementById("logout-btn").addEventListener("click", () => {

    // Disconnect Socket.IO before logging out
    socket.disconnect();

    sessionStorage.removeItem("planora_token");
    sessionStorage.removeItem("planora_user");

    dashboardSection.classList.add("hidden");
    authSection.classList.remove("hidden");

    loginForm.reset();
    registerForm.reset();

    currentProject = null;
    currentUser = null;
    currentCommentTask = null;

    hideCommentsModal();
    showLoginForm();
});

// ======================================
// PROJECT CARDS
// ======================================

function createProjectCard(project) {
    const card = document.createElement("article");

    card.className = "project-card";
    card.style.cursor = "pointer";
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `Open ${project.name} workspace`);

    const title = document.createElement("h3");
    title.textContent = project.name;

    const description = document.createElement("p");
    description.textContent =
        project.description || "No description added.";

    const status = document.createElement("span");
    status.className = "project-status";
    status.textContent = project.status || "Active";

    card.append(title, description, status);

    card.addEventListener("click", () => {
        openProjectWorkspace(project);
    });

    card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openProjectWorkspace(project);
        }
    });

    return card;
}


// ======================================
// LOAD PROJECTS
// ======================================

async function loadProjects() {
    try {
        const response = await fetch(`${API_URL}/projects`, {
            headers: getAuthHeaders()
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load projects.");
        }

        const projects = data.projects || [];

        document.getElementById("total-projects").textContent =
            projects.length;

        projectsList.innerHTML = "";
        allProjectsList.innerHTML = "";

        if (projects.length === 0) {
            projectsList.innerHTML =
                '<p class="empty-state">No projects yet. Create your first project!</p>';

            allProjectsList.innerHTML =
                '<p class="empty-state">You haven\'t created any projects yet.</p>';

            await updateDashboardTaskStats(projects);
            return;
        }

        projects.forEach((project) => {
            projectsList.appendChild(createProjectCard(project));
            allProjectsList.appendChild(createProjectCard(project));
        });

        await updateDashboardTaskStats(projects);

    } catch (error) {
        projectsList.innerHTML = "";
        allProjectsList.innerHTML = "";

        const message = document.createElement("p");
        message.className = "empty-state";
        message.textContent = error.message;

        projectsList.appendChild(message);
        allProjectsList.appendChild(message.cloneNode(true));
    }
}


// ======================================
// CREATE PROJECT MODAL
// ======================================

function openProjectModal() {
    projectForm.reset();
    projectModal.classList.remove("hidden");

    document.getElementById("project-name").focus();
}

function hideProjectModal() {
    projectModal.classList.add("hidden");
    projectForm.reset();
}

createProjectBtn.addEventListener("click", openProjectModal);
projectsCreateBtn.addEventListener("click", openProjectModal);

closeProjectModal.addEventListener("click", hideProjectModal);
cancelProject.addEventListener("click", hideProjectModal);

projectModal.addEventListener("click", (e) => {
    if (e.target === projectModal) {
        hideProjectModal();
    }
});


// ======================================
// CREATE PROJECT
// ======================================

projectForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("project-name").value.trim();

    const description =
        document.getElementById("project-description").value.trim();

    if (!name) return;

    try {
        saveProjectBtn.disabled = true;
        saveProjectBtn.textContent = "Creating...";

        const response = await fetch(`${API_URL}/projects`, {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify({ name, description })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Project creation failed.");
        }

        hideProjectModal();

        await loadProjects();

        showToast(
            "Your project has been created successfully!",
            "success"
        );

    } catch (error) {

        showToast(error.message, "error");

    } finally {
        saveProjectBtn.disabled = false;
        saveProjectBtn.textContent = "Create Project";
    }
});

// ======================================
// TASK MODAL
// ======================================

function openTaskModal() {
    if (!currentProject) {
        showToast("Please open a project first.", "error");
        return;
    }

    taskForm.reset();

    document.getElementById("task-priority").value = "Medium";

    const assigneeSelect = document.getElementById("task-assignee");

    assigneeSelect.innerHTML = `
        <option value="">Unassigned</option>
    `;

    (currentProject.members || []).forEach(member => {
        const option = document.createElement("option");

        option.value = member._id || member.id;
        option.textContent = member.name;

        assigneeSelect.appendChild(option);
    });

    taskModal.classList.remove("hidden");

    document.getElementById("task-title").focus();
}


// Close Task Modal
function hideTaskModal() {
    taskModal.classList.add("hidden");
    taskForm.reset();
}


// Connect buttons
document.getElementById("create-task-btn")
    .addEventListener("click", openTaskModal);

document.getElementById("close-task-modal")
    .addEventListener("click", hideTaskModal);

document.getElementById("cancel-task")
    .addEventListener("click", hideTaskModal);
// ======================================
// PLANORA TOAST NOTIFICATIONS
// ======================================

function showToast(message, type = "success") {

    let container = document.querySelector(".toast-container");

    if (!container) {
        container = document.createElement("div");
        container.className = "toast-container";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");

    toast.className = `planora-toast ${type}`;

    const icon = type === "success" ? "✓" : "!";

    toast.innerHTML = `
        <span class="toast-icon">${icon}</span>
        <span class="toast-message"></span>
    `;

    toast.querySelector(".toast-message").textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("toast-hide");

        setTimeout(() => {
            toast.remove();

            if (container.children.length === 0) {
                container.remove();
            }
        }, 300);
    }, 3500);
}

// ======================================
// CREATE TASK
// ======================================

taskForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!currentProject) return;

    const title = document.getElementById("task-title").value.trim();

    const description =
        document.getElementById("task-description").value.trim();

    const priority =
        document.getElementById("task-priority").value;

    const dueDate =
        document.getElementById("task-due-date").value;

    const assignedTo =
        document.getElementById("task-assignee").value;

    if (!title) return;

    const taskData = {
        title,
        description,
        project: currentProject._id,
        priority,
        dueDate: dueDate || null,
        assignedTo: assignedTo || null
    };

    try {
        saveTaskBtn.disabled = true;
        saveTaskBtn.textContent = "Creating...";

        const response = await fetch(`${API_URL}/tasks`, {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(taskData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Task creation failed.");
        }

        hideTaskModal();

        await loadProjectTasks(currentProject._id);
        await loadProjects();

        showToast("Task created successfully!", "success");

    } catch (error) {

        showToast(error.message, "error");

    } finally {
        saveTaskBtn.disabled = false;
        saveTaskBtn.textContent = "Create Task";
    }
});

// ======================================
// LOAD PROJECT TASKS
// ======================================

async function loadProjectTasks(projectId) {
    try {
        todoTasks.innerHTML = '<p class="task-empty">Loading tasks...</p>';
        progressTasks.innerHTML = '<p class="task-empty">Loading tasks...</p>';
        doneTasks.innerHTML = '<p class="task-empty">Loading tasks...</p>';

        const response = await fetch(
            `${API_URL}/tasks/project/${projectId}`,
            {
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load tasks.");
        }

        const tasks = data.tasks || [];

        renderTaskBoard(tasks);

    } catch (error) {
        todoTasks.innerHTML = "";
        progressTasks.innerHTML = "";
        doneTasks.innerHTML = "";

        const message = document.createElement("p");
        message.className = "task-empty";
        message.textContent = error.message;

        todoTasks.appendChild(message);

        updateTaskCounts([], [], []);
    }
}


// ======================================
// RENDER PROJECT TASK BOARD
// ======================================

function renderTaskBoard(tasks) {
    const todo = tasks.filter(task => task.status === "To Do");

    const inProgress = tasks.filter(
        task => task.status === "In Progress"
    );

    const done = tasks.filter(task => task.status === "Done");

    todoTasks.innerHTML = "";
    progressTasks.innerHTML = "";
    doneTasks.innerHTML = "";

    todo.forEach(task => {
        todoTasks.appendChild(createTaskCard(task, "project"));
    });

    inProgress.forEach(task => {
        progressTasks.appendChild(createTaskCard(task, "project"));
    });

    done.forEach(task => {
        doneTasks.appendChild(createTaskCard(task, "project"));
    });

    if (todo.length === 0) {
        todoTasks.innerHTML =
            '<p class="task-empty">No tasks yet.</p>';
    }

    if (inProgress.length === 0) {
        progressTasks.innerHTML =
            '<p class="task-empty">No tasks in progress.</p>';
    }

    if (done.length === 0) {
        doneTasks.innerHTML =
            '<p class="task-empty">No completed tasks yet.</p>';
    }

    updateTaskCounts(todo, inProgress, done);
}


// ======================================
// UPDATE PROJECT TASK COUNTS
// ======================================

function updateTaskCounts(todo, inProgress, done) {
    todoCount.textContent = todo.length;
    progressCount.textContent = inProgress.length;
    doneCount.textContent = done.length;
}


// ======================================
// LOAD MY TASKS
// ======================================

async function loadMyTasks() {
    try {
        myTodoTasks.innerHTML =
            '<p class="task-empty">Loading your tasks...</p>';

        myProgressTasks.innerHTML =
            '<p class="task-empty">Loading your tasks...</p>';

        myDoneTasks.innerHTML =
            '<p class="task-empty">Loading your tasks...</p>';

        const projectsResponse = await fetch(`${API_URL}/projects`, {
            headers: getAuthHeaders()
        });

        const projectsData = await projectsResponse.json();

        if (!projectsResponse.ok) {
            throw new Error(
                projectsData.message || "Unable to load your projects."
            );
        }

        const projects = projectsData.projects || [];

        const taskResults = await Promise.all(
            projects.map(async (project) => {
                const response = await fetch(
                    `${API_URL}/tasks/project/${project._id}`,
                    {
                        headers: getAuthHeaders()
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || `Unable to load tasks for ${project.name}.`
                    );
                }

                return (data.tasks || []).map(task => ({
                    ...task,
                    projectName: project.name
                }));
            })
        );

        const allTasks = taskResults.flat();

        const userId = currentUser?._id || currentUser?.id;

        if (!userId) {
            throw new Error("Unable to identify your account. Please log in again.");
        }

        const myTasks = allTasks.filter(task => {
            const assignedId =
                task.assignedTo?._id || task.assignedTo;

            const createdId =
                task.createdBy?._id || task.createdBy;

            return (
                String(assignedId) === String(userId) ||
                String(createdId) === String(userId)
            );
        });

        renderMyTasks(myTasks);

    } catch (error) {
        myTodoTasks.innerHTML = "";
        myProgressTasks.innerHTML = "";
        myDoneTasks.innerHTML = "";

        const message = document.createElement("p");
        message.className = "task-empty";
        message.textContent = error.message;

        myTodoTasks.appendChild(message);

        updateMyTaskCounts([], [], []);
    }
}


// ======================================
// RENDER MY TASKS BOARD
// ======================================

function renderMyTasks(tasks) {
    const todo = tasks.filter(task => task.status === "To Do");

    const inProgress = tasks.filter(
        task => task.status === "In Progress"
    );

    const done = tasks.filter(task => task.status === "Done");

    myTodoTasks.innerHTML = "";
    myProgressTasks.innerHTML = "";
    myDoneTasks.innerHTML = "";

    todo.forEach(task => {
        myTodoTasks.appendChild(createTaskCard(task, "my-tasks"));
    });

    inProgress.forEach(task => {
        myProgressTasks.appendChild(createTaskCard(task, "my-tasks"));
    });

    done.forEach(task => {
        myDoneTasks.appendChild(createTaskCard(task, "my-tasks"));
    });

    if (todo.length === 0) {
        myTodoTasks.innerHTML =
            '<p class="task-empty">No tasks to do.</p>';
    }

    if (inProgress.length === 0) {
        myProgressTasks.innerHTML =
            '<p class="task-empty">No tasks in progress.</p>';
    }

    if (done.length === 0) {
        myDoneTasks.innerHTML =
            '<p class="task-empty">No completed tasks yet.</p>';
    }

    updateMyTaskCounts(todo, inProgress, done);
}


// ======================================
// UPDATE MY TASKS COUNTS
// ======================================

function updateMyTaskCounts(todo, inProgress, done) {
    myTodoCount.textContent = todo.length;
    myProgressCount.textContent = inProgress.length;
    myDoneCount.textContent = done.length;
}


// ======================================
// CREATE TASK CARD
// ======================================

function createTaskCard(task, source = "project") {
    const card = document.createElement("article");
    card.className = "task-card";

    const title = document.createElement("h4");
    title.textContent = task.title;

    card.appendChild(title);

    if (task.description) {
        const description = document.createElement("p");
        description.textContent = task.description;
        card.appendChild(description);
    }

    if (source === "my-tasks" && task.projectName) {
        const projectLabel = document.createElement("p");
        projectLabel.className = "task-project-name";
        projectLabel.textContent = `Project: ${task.projectName}`;
        card.appendChild(projectLabel);
    }

    // Assigned team member
if (task.assignedTo && typeof task.assignedTo === "object") {
    const assignee = document.createElement("p");
    assignee.className = "task-assignee";
    assignee.textContent = `Assigned to: ${task.assignedTo.name}`;
    card.appendChild(assignee);
}

    const meta = document.createElement("div");
    meta.className = "task-card-meta";

    const priority = document.createElement("span");

    priority.className =
        `task-priority priority-${task.priority.toLowerCase()}`;

    priority.textContent = `${task.priority} Priority`;

    meta.appendChild(priority);

    if (task.dueDate) {
        const dueDate = document.createElement("span");
        dueDate.className = "task-due-date";

        dueDate.textContent =
            `Due: ${new Date(task.dueDate).toLocaleDateString()}`;

        meta.appendChild(dueDate);
    }

    card.appendChild(meta);

    const actions = document.createElement("div");
    actions.className = "task-card-actions";

    const statusSelect = document.createElement("select");
statusSelect.className = "task-status-select";
statusSelect.setAttribute("aria-label", "Change task status");

    ["To Do", "In Progress", "Done"].forEach(status => {
        const option = document.createElement("option");

        option.value = status;
        option.textContent = status;
        option.selected = task.status === status;

        statusSelect.appendChild(option);
    });

    statusSelect.addEventListener("change", async () => {
        await updateTaskStatus(task._id, statusSelect.value, source);
    });

    // Comments button
    const commentsButton = document.createElement("button");
    commentsButton.type = "button";
    commentsButton.className = "task-comments-btn";
    commentsButton.textContent = "Comments";

    commentsButton.addEventListener("click", () => {
        openCommentsModal(task);
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "task-delete-btn";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", async () => {
        await deleteTask(task._id, source);
    });

    actions.append(statusSelect, commentsButton, deleteButton);
    card.appendChild(actions);

    return card;
}


// ======================================
// COMMENTS MODAL
// ======================================

function openCommentsModal(task) {
    currentCommentTask = task;

    commentsTaskTitle.textContent = task.title;
    commentsList.innerHTML =
        '<p class="empty-state">Loading comments...</p>';

    commentForm.reset();
    commentsModal.classList.remove("hidden");

    loadComments(task._id);
}


function hideCommentsModal() {
    commentsModal.classList.add("hidden");
    currentCommentTask = null;
    commentForm.reset();
}


closeCommentsModal.addEventListener("click", hideCommentsModal);

commentsModal.addEventListener("click", (e) => {
    if (e.target === commentsModal) {
        hideCommentsModal();
    }
});


// ======================================
// LOAD COMMENTS
// ======================================

async function loadComments(taskId) {
    try {
        commentsList.innerHTML =
            '<p class="empty-state">Loading comments...</p>';

        const response = await fetch(
            `${API_URL}/comments/${taskId}`,
            {
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load comments.");
        }

        const comments = data.comments || [];

        commentsList.innerHTML = "";

        if (comments.length === 0) {
            commentsList.innerHTML =
                '<p class="empty-state">No comments yet. Start the discussion!</p>';
            return;
        }

        comments.forEach(comment => {
            commentsList.appendChild(createCommentElement(comment));
        });

    } catch (error) {
        commentsList.innerHTML = "";

        const message = document.createElement("p");
        message.className = "empty-state";
        message.textContent = error.message;

        commentsList.appendChild(message);
    }
}

// ======================================
// REAL-TIME COMMENT UPDATES
// ======================================

socket.on("newComment", (data) => {

    // Check whether the open discussion belongs to this task
    if (
        currentCommentTask &&
        currentCommentTask._id === data.taskId
    ) {
        loadComments(data.taskId);
    }

});

// ======================================
// REAL-TIME COMMENT DELETION
// ======================================

socket.on("commentDeleted", (data) => {

    if (
        currentCommentTask &&
        currentCommentTask._id === data.taskId
    ) {
        loadComments(data.taskId);
    }

});

// ======================================
// REAL-TIME TASK STATUS UPDATES
// ======================================

socket.on("taskUpdated", (data) => {

    // Update only if the user is viewing the same project
    if (
        currentProject &&
        currentProject._id === data.projectId
    ) {
        loadProjectTasks(currentProject._id);
    }

    // Refresh My Tasks if that page is currently open
    if (currentPage === "tasks") {
        loadMyTasks();
    }

});

// ======================================
// CREATE COMMENT ELEMENT
// ======================================

function createCommentElement(comment) {
    const item = document.createElement("div");
    item.className = "comment-item";

    const meta = document.createElement("div");
    meta.className = "comment-meta";

    const author = document.createElement("span");
    author.className = "comment-author";
    author.textContent = comment.user?.name || "Planora User";

    const date = document.createElement("span");
    date.className = "comment-date";

    date.textContent = comment.createdAt
        ? new Date(comment.createdAt).toLocaleString()
        : "";

    meta.append(author, date);

    const message = document.createElement("p");
    message.className = "comment-message";
    message.textContent = comment.message;

    item.append(meta, message);

    const commentUserId =
        comment.user?._id || comment.user?.id || comment.user;

    const currentUserId =
        currentUser?._id || currentUser?.id;

    if (
        currentUserId &&
        commentUserId &&
        String(commentUserId) === String(currentUserId)
    ) {
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.className = "comment-delete-btn";
        deleteButton.textContent = "Delete comment";

        deleteButton.addEventListener("click", async () => {
            await deleteComment(comment._id);
        });

        item.appendChild(deleteButton);
    }

    return item;
}


// ======================================
// ADD COMMENT
// ======================================

commentForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!currentCommentTask) return;

    const message = commentMessage.value.trim();

    if (!message) return;

    const submitButton = commentForm.querySelector(
        'button[type="submit"]'
    );

    try {
        submitButton.disabled = true;
        submitButton.textContent = "Sending...";

        const response = await fetch(
            `${API_URL}/comments/${currentCommentTask._id}`,
            {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({ message })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to add comment.");
        }

        commentForm.reset();

        await loadComments(currentCommentTask._id);

    } catch (error) {

        showToast(error.message, "error");

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Send Comment";
    }
});

// ======================================
// DELETE COMMENT
// ======================================

async function deleteComment(commentId) {

    try {

        const response = await fetch(
            `${API_URL}/comments/${commentId}`,
            {
                method: "DELETE",
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to delete comment."
            );
        }

        await loadComments(currentCommentTask._id);

    } catch (error) {

        showToast(error.message, "error");

    }
}


// ======================================
// UPDATE TASK STATUS
// ======================================

async function updateTaskStatus(taskId, status) {

    try {

        const response = await fetch(
            `${API_URL}/tasks/${taskId}`,
            {
                method: "PUT",
                headers: getAuthHeaders(),
                body: JSON.stringify({ status })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to update task status."
            );
        }

        if (currentProject) {
            await loadProjectTasks(currentProject._id);
        }

        await loadMyTasks();

    } catch (error) {

        showToast(error.message, "error");

    }
}


// ======================================
// DELETE TASK
// ======================================

let pendingTaskDeletion = null;

async function deleteTask(taskId, source = "project") {

    pendingTaskDeletion = {
        taskId,
        source
    };

    document
        .getElementById("delete-task-confirm-modal")
        .classList.remove("hidden");
}


// ======================================
// CLOSE TASK DELETE MODAL
// ======================================

document
    .getElementById("cancel-delete-task")
    .addEventListener("click", () => {

        document
            .getElementById("delete-task-confirm-modal")
            .classList.add("hidden");

        pendingTaskDeletion = null;
    });


// ======================================
// CONFIRM TASK DELETION
// ======================================

document
    .getElementById("confirm-delete-task")
    .addEventListener("click", async () => {

        if (!pendingTaskDeletion) return;

        const { taskId, source } = pendingTaskDeletion;

        const confirmButton = document.getElementById(
            "confirm-delete-task"
        );

        confirmButton.disabled = true;
        confirmButton.textContent = "Deleting...";

        try {

            const response = await fetch(
                `${API_URL}/tasks/${taskId}`,
                {
                    method: "DELETE",
                    headers: getAuthHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to delete task."
                );
            }

            document
                .getElementById("delete-task-confirm-modal")
                .classList.add("hidden");

            pendingTaskDeletion = null;

            if (source === "my-tasks") {
                await loadMyTasks();

            } else if (currentProject) {
                await loadProjectTasks(currentProject._id);
            }

            await loadProjects();

        } catch (error) {

            console.error("Task deletion failed:", error);
            showToast(error.message, "error");

        } finally {

            confirmButton.disabled = false;
            confirmButton.textContent = "Delete Task";
        }
    });

    
// ======================================
// DASHBOARD TASK STATISTICS
// ======================================

async function updateDashboardTaskStats(projects) {
    try {
        const results = await Promise.all(
            projects.map(async (project) => {
                const response = await fetch(
                    `${API_URL}/tasks/project/${project._id}`,
                    {
                        headers: getAuthHeaders()
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    return [];
                }

                return data.tasks || [];
            })
        );

        const allTasks = results.flat();

        document.getElementById("total-tasks").textContent =
            allTasks.length;

        document.getElementById("completed-tasks").textContent =
            allTasks.filter(task => task.status === "Done").length;

    } catch (error) {
        console.error("Unable to update task statistics:", error);
    }
}


// ======================================
// CHECK EXISTING LOGIN
// ======================================

function checkExistingLogin() {
    const token = sessionStorage.getItem("planora_token");
    const savedUser = sessionStorage.getItem("planora_user");

    if (token && savedUser) {
        try {
            const user = JSON.parse(savedUser);

            // Reconnect authenticated Socket.IO
            connectSocket();

            showDashboard(user);

        } catch (error) {
            sessionStorage.removeItem("planora_token");
            sessionStorage.removeItem("planora_user");

            socket.disconnect();

            showLoginForm();
        }

    } else {
        showLoginForm();
    }
}


// ======================================
// INITIALIZE
// ======================================

checkExistingLogin();

// ======================================
// NOTIFICATIONS
// ======================================

const notificationBell = document.getElementById("notification-bell");
const notificationPanel = document.getElementById("notification-panel");
const notificationCount = document.getElementById("notification-count");
const notificationsList = document.getElementById("notifications-list");

let notifications = [];

// LOAD NOTIFICATIONS
async function loadNotifications() {
    try {
        const response = await fetch(`${API_URL}/notifications`, {
            headers: {
                Authorization: `Bearer ${sessionStorage.getItem("planora_token")}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            console.error("Could not load notifications:", data.message);
            return;
        }

        notifications = data.notifications || [];

        notificationCount.textContent = data.unreadCount || 0;
        notificationCount.classList.toggle(
            "hidden",
            !data.unreadCount
        );

        renderNotifications();

    } catch (error) {
        console.error("Notification loading error:", error);
    }
}

// ======================================
// REAL-TIME NOTIFICATION UPDATES
// ======================================

socket.on("newNotification", () => {
    loadNotifications();
});

// DISPLAY NOTIFICATIONS
function renderNotifications() {
    if (!notifications.length) {
        notificationsList.innerHTML = `
            <p class="empty-state">No notifications yet.</p>
        `;
        return;
    }

    notificationsList.innerHTML = notifications.map(notification => `
        <div class="notification-item ${notification.isRead ? "" : "unread"}"
             data-id="${notification._id}">

            <div class="notification-item-content">
                <p>${escapeNotificationText(notification.message)}</p>
                <small>${new Date(notification.createdAt).toLocaleString()}</small>
            </div>

            <button
                type="button"
                class="notification-delete-btn"
                data-delete-id="${notification._id}"
                aria-label="Delete notification"
            >×</button>

        </div>
    `).join("");
}

// ESCAPE NOTIFICATION TEXT
function escapeNotificationText(value) {
    const div = document.createElement("div");
    div.textContent = value || "";
    return div.innerHTML;
}

// OPEN / CLOSE PANEL
if (notificationBell && notificationPanel) {
    notificationBell.addEventListener("click", () => {
        notificationPanel.classList.toggle("hidden");
        loadNotifications();
    });

    document.addEventListener("click", (event) => {
        if (!event.target.closest(".notification-wrapper")) {
            notificationPanel.classList.add("hidden");
        }
    });
}

// MARK AS READ
notificationsList.addEventListener("click", async (event) => {
    const deleteButton = event.target.closest("[data-delete-id]");

    if (deleteButton) {
        return;
    }

    const item = event.target.closest(".notification-item");

    if (!item) return;

    const notificationId = item.dataset.id;

    try {
        const response = await fetch(
            `${API_URL}/notifications/${notificationId}/read`,
            {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${sessionStorage.getItem("planora_token")}`
                }
            }
        );

        if (response.ok) {
            await loadNotifications();
        }

    } catch (error) {
        console.error("Mark notification as read error:", error);
    }
});

// DELETE NOTIFICATION
notificationsList.addEventListener("click", async (event) => {
    const deleteButton = event.target.closest("[data-delete-id]");

    if (!deleteButton) return;

    event.stopPropagation();

    const notificationId = deleteButton.dataset.deleteId;

    try {
        const response = await fetch(
            `${API_URL}/notifications/${notificationId}`,
            {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${sessionStorage.getItem("planora_token")}`
                }
            }
        );

        if (response.ok) {
            await loadNotifications();
        }

    } catch (error) {
        console.error("Delete notification error:", error);
    }
});

// INITIAL LOAD
if (sessionStorage.getItem("planora_token")) {
    loadNotifications();
}
