# FlowDesk – Organization & Workforce Management System

**FlowDesk** is a full-stack, role-based organization and workforce management platform designed to help organizations manage employees, managers, departments, tasks, leave requests, and internal communication through a centralized system.

The application follows a role-based access control (RBAC) architecture with organization-level authorization to ensure that users can access only the resources they are permitted to manage.

## Project Overview

FlowDesk provides a centralized platform for managing organizational operations.

It consists of two main applications:

- **Frontend:** A responsive web application built with React and TypeScript.
- **Backend:** A RESTful API built with Node.js and Express.js, using MongoDB and Redis.

The system supports multiple organizations, with separate access and responsibilities for each user role.

## User Roles & Responsibilities

FlowDesk supports four primary user roles:

| Role | Responsibilities |
|---|---|
| Super Admin | Creates and manages organizations and assigns Organization Admins. |
| Organization Admin | Manages employees, managers, departments, and organization-level activities. |
| Manager | Manages team tasks, monitors progress, and communicates with eligible team members. |
| Employee | Views assigned tasks, updates task status, and communicates with their assigned Manager. |

## Key Features

- Role-based authentication and authorization.
- Organization creation and management.
- Organization Admin assignment.
- Employee and Manager management.
- Department management.
- Task creation, assignment, and progress tracking.
- Leave management.
- User profile and account settings.
- Password management and authentication workflows.
- Internal messaging between eligible users.
- Organization-level data access control.
- Redis integration for supporting backend operations.

## Technology Stack

### Frontend
- React 19
- TypeScript
- Vite
- React Router
- Axios
- Tailwind CSS v4
- DaisyUI
- React Hook Form
- Zod
- Lucide React

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- Redis
- JSON Web Tokens (JWT)
- bcrypt
- Cloudinary
- Nodemailer

### Development Tools
- Git and GitHub
- Visual Studio Code
- Thunder Client
- MongoDB Compass

## System Architecture

FlowDesk follows a client-server architecture.

```text
                 FlowDesk Application
                         |
             +-----------+-----------+
             |                       |
         Frontend                 Backend
       React + TypeScript       Node.js + Express
             |                       |
             |                 RESTful APIs
             |                       |
             +-----------> Authentication
                                     |
                          Role-Based Authorization
                                     |
                         +-----------+-----------+
                         |                       |
                      MongoDB                   Redis
                    Main Database          Caching / Backend
                                            Operations
```

The frontend communicates with the backend through REST APIs. The backend handles authentication, authorization, business logic, and database operations.

## Project Structure

```text
FlowDesk/
│
├── Backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── modules/
│   │   ├── routes/
│   │   ├── utils/
│   │   └── validators/
│   ├── package.json
│   └── README.MD
│
├── Frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── schemas/
│   │   └── services/
│   ├── package.json
│   └── README.md
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Install the following before running the application:

- Node.js
- npm
- MongoDB
- Redis

### 1. Clone the Repository

```bash
git clone https://github.com/rakeshyadav01-ui/FlowDesk.git
cd FlowDesk
```

### 2. Backend Setup

```bash
cd Backend
npm install
```

Create a `.env` file inside the `Backend` folder and configure the required environment variables.

Use the backend README for the required variable names and setup instructions.

Start the backend using the script defined in `Backend/package.json`.

### 3. Frontend Setup

Open another terminal:

```bash
cd FlowDesk/Frontend
npm install
```

Create a `.env` file inside the `Frontend` folder if required and configure the backend API URL.

Start the frontend using:

```bash
npm run dev
```

Refer to the Frontend README for additional setup instructions.

## Documentation

Detailed documentation is available in the respective project folders:

- **Backend Documentation:** `Backend/README.MD`
- **Frontend Documentation:** `Frontend/README.md`

## Security

FlowDesk uses authentication and role-based authorization to protect application resources.

- JWT-based authentication.
- Password hashing.
- Role-based access control.
- Organization-level authorization.
- Environment variables for sensitive configuration.
- Backend-controlled authorization for protected operations.

## Project Status

**Status:** Under Active Development

FlowDesk is being developed as a full-stack workforce and organization management platform. Features and improvements are being implemented and tested as development progresses.

## Author

**Rakesh Yadav**

Full-Stack Developer | MERN Stack

GitHub: [rakeshyadav01-ui](https://github.com/rakeshyadav01-ui)

---

If you find this project interesting, feel free to explore the code and follow its development.
