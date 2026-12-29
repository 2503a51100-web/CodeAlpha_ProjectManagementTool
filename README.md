# Planora – Project Management Tool

**Plan better. Work smarter.**

Planora is a full-stack collaborative project management application inspired by tools like Trello and Asana. It helps teams organize projects, assign tasks, communicate through comments, and track progress in one place.

## 🚀 Features

### Authentication
- User registration and login.
- Secure authentication using JSON Web Tokens (JWT).
- User-specific dashboards.

### Project Management
- Create and manage group projects.
- Add team members to projects.
- View project details and team members.
- Manage multiple projects in one workspace.

### Task Management
- Create and assign tasks to team members.
- Organize tasks using a Kanban board.
- Track task statuses: To Do, In Progress, and Done.
- Set task priorities and due dates.
- Update task status and delete tasks.

### Team Collaboration
- Add and delete comments within tasks.
- Collaborate with other project members.
- Receive notifications for task assignments.

### Real-Time Features
- Real-time updates using Socket.IO.
- Live comment updates.
- Real-time notifications.

### Responsive Design
- Mobile-friendly interface.
- Responsive dashboard and project workspace.
- Consistent experience across desktop and mobile devices.

## 🛠️ Technologies Used

| Category | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| Authentication | JSON Web Token (JWT) |
| Real-Time Communication | Socket.IO |
| Password Security | bcryptjs |

## 📁 Project Structure

```text
CodeAlpha_ProjectManagementTool/
│
├── public/
│   ├── assets/
│   ├── css/
│   │   ├── style.css
│   │   └── auth.css
│   ├── js/
│   │   └── app.js
│   └── index.html
│
├── models/
├── routes/
├── middleware/
├── config/
│
├── server.js
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

*Note: Adjust the folder names above if your actual backend structure differs.*

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Navigate to the project folder

```bash
cd CodeAlpha_ProjectManagementTool
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the root directory and configure:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Use your actual environment variable names from your backend configuration.

### 5. Start the application

```bash
npm run dev
```

Open your browser and visit:

```text
http://localhost:5000
```

## 🎯 Project Objective

The objective of Planora is to simplify team collaboration and project organization through a centralized platform. It demonstrates full-stack development, database integration, authentication, REST API development, and real-time communication.

## 👩‍💻 Developed By

**Sathvika Bathini**
## 🏷️ Internship

Developed as part of **CodeAlpha Full Stack Development Internship – Task 3: Project Management Tool**.

---

**Planora – Plan better. Work smarter.**