# FlowDesk – Organization & Workforce Management System

**FlowDesk** is a full-stack, role-based organization and workforce management platform designed to help organizations manage employees, managers, departments, tasks, leave requests, and internal communication through a centralized system.

The application follows a Role-Based Access Control (RBAC) architecture with organization-level authorization to ensure users can access only the resources they are permitted to manage.

## Project Overview

FlowDesk provides a centralized platform for managing organizational operations.

It consists of two main applications:

- **Frontend:** A responsive web application built with React and TypeScript.
- **Backend:** A RESTful API built with Node.js and Express.js, using MongoDB and Redis.

The system supports multiple organizations, with separate access permissions and responsibilities for each user role.

## User Roles & Responsibilities

FlowDesk supports four primary user roles:

| Role | Responsibilities |
|---|---|
| Super Admin | Creates and manages organizations and assigns Organization Admins. |
| Organization Admin | Manages employees, managers, departments, and organization-level activities. |
| Manager | Manages team tasks, monitors progress, and communicates with eligible team members. |
| Employee | Views assigned tasks, updates task status, and communicates with their assigned Manager. |

## Key Features

### Authentication & Security
- User registration and login.
- Email-based OTP verification.
- OTP generation and verification.
- OTP rate limiting.
- JWT-based authentication.
- Password hashing using bcrypt.
- Role-based access control.
- Organization-level authorization.
- Protected routes and API endpoints.

### Organization Management
- Create and manage organizations.
- Assign Organization Admins.
- Manage organization-level activities.
- Support multiple organizations with separated data access.

### Workforce Management
- Employee management.
- Manager management.
- Department management.
- Role-based user access.

### Task Management
- Task creation and assignment.
- Task status updates.
- Team progress monitoring.
- Task tracking and management.

### Profile & Media Management
- User profile management.
- Profile picture upload and management.
- Cloudinary integration for cloud-based image storage.

### Internal Communication
- Internal messaging between eligible users.
- Role-based communication access.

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

## Third-Party Integrations

| Technology | Purpose |
|---|---|
| Cloudinary | Cloud storage and management of user profile pictures. |
| Nodemailer | Sending OTP verification emails and other authentication-related emails. |
| Redis | Supporting OTP rate limiting and other backend operations. |
| MongoDB Atlas | Cloud-hosted database for application data. |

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
             |                  RESTful APIs
             |                       |
             +-----------> Authentication
                                     |
                          Role-Based Authorization
                                     |
                         +-----------+-----------+
                         |           |           |
                      MongoDB      Redis     Cloudinary
                      Database     Backend     Image
                                 Operations   Storage
```

The frontend communicates with the backend through REST APIs. The backend handles authentication, authorization, business logic, database operations, and third-party service integrations.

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

Create a `.env` file inside the `Backend` folder and configure the required environment variables for:

- MongoDB connection.
- JWT authentication.
- Redis connection.
- Email configuration.
- Cloudinary configuration.
- Other required application settings.

Refer to `Backend/README.MD` for detailed configuration instructions.

Start the backend using the appropriate script defined in `Backend/package.json`.

### 3. Frontend Setup

Open another terminal:

```bash
cd FlowDesk/Frontend
npm install
```

Create a `.env` file inside the `Frontend` folder if required and configure the backend API URL.

Start the frontend:

```bash
npm run dev
```

Refer to `Frontend/README.md` for additional setup instructions.

## Documentation

Detailed technical documentation is available in the respective project folders:

- **Backend Documentation:** `Backend/README.MD`
- **Frontend Documentation:** `Frontend/README.md`

## Security

FlowDesk incorporates several security practices:

- JWT-based authentication.
- Password hashing.
- OTP verification and rate limiting.
- Role-based access control.
- Organization-level authorization.
- Backend-controlled access to protected operations.
- Environment variables for sensitive configuration.

## Project Status

**Status:** Under Active Development

FlowDesk is being developed as a full-stack workforce and organization management platform. Features are implemented and tested progressively throughout development.

## Author

**Rakesh Yadav**

Full-Stack Developer | MERN Stack

GitHub: [rakeshyadav01-ui](https://github.com/rakeshyadav01-ui)

---

If you find this project interesting, feel free to explore the code and follow its development.
