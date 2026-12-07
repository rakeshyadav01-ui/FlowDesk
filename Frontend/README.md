# FlowDesk – Frontend

A role-based organization and workforce management platform built with React, TypeScript, and Vite.

## Overview

The FlowDesk frontend provides a centralized interface for managing organizations, employees, managers, departments, tasks, and internal communication.

It supports four user roles:

- **Super Admin** – Manages organizations and Organization Admin assignments.
- **Organization Admin** – Manages employees, managers, departments, and organization-level activities.
- **Manager** – Manages team tasks, monitors progress, and communicates with eligible team members.
- **Employee** – Views assigned tasks, updates task status, and communicates with their assigned Manager.

The frontend communicates with the FlowDesk backend through REST APIs and provides role-specific dashboards and interfaces.

## Key Features

1. **Authentication** – User registration, login, logout, and email updates.
2. **Password Recovery** – Email OTP request, OTP verification, and password reset.
3. **Role-Based Dashboards** – Separate dashboards for Super Admin, Organization Admin, Manager, and Employee.
4. **Organization Management** – Create, view, update, and manage organization status.
5. **Admin Management** – Assign, replace, and remove Organization Admins.
6. **Employee Management** – Register, view, update, delete, and manage employee accounts.
7. **Manager Management** – View and manage Managers and their assignments.
8. **Department Management** – Manage departments and Manager relationships.
9. **Task Management** – Create, assign, update, delete, and track tasks.
10. **Task Discovery** – Search, filter, and paginate task records where supported.
11. **Dashboard Analytics** – Display task summaries, progress, and overdue tasks.
12. **Profile Management** – Update profile information and upload profile photos using Cloudinary.
13. **Internal Messaging** – Role-aware conversations between eligible Managers and Employees, including unread message counts.

## Technology Stack

| Technology | Purpose |
|---|---|
| React 19 | Component-based user interface |
| TypeScript | Static typing and maintainable code |
| Vite | Development server and production build |
| React Router | Client-side routing |
| Axios | Backend API communication |
| React Hook Form | Form handling |
| Zod | Form validation |
| Tailwind CSS v4 | Utility-first styling |
| DaisyUI | UI styling components |
| Lucide React | Icons |

## Application Architecture

The frontend follows a component-based architecture with separate responsibilities for pages, reusable components, authentication context, API services, and validation schemas.

### Request Flow

```text
User Interaction
       |
       v
React Page / Component
       |
       v
State Management / Form Validation
       |
       v
Service Layer
       |
       v
Axios API Client
       |
       v
FlowDesk Backend (REST API)
       |
       v
API Response
       |
       v
React State Update
       |
       v
Updated User Interface
```

### Architecture Responsibilities

| Layer | Responsibility |
|---|---|
| Pages | Application screens and dashboards |
| Components | Reusable UI elements |
| Context | Shared authentication state |
| Services | Backend API request functions |
| Schemas | Form validation rules |
| Router | Application navigation |

## Project Structure

The following is a high-level representation. Refer to the actual repository for the complete file structure.

```text
Frontend/
│
├── public/
│
├── src/
│   ├── assets/
│   │
│   ├── components/
│   │   ├── common/
│   │   └── layout/
│   │
│   ├── context/
│   │   └── AuthContext.tsx
│   │
│   ├── pages/
│   │   ├── auth/
│   │   ├── superadmin/
│   │   ├── organization/
│   │   ├── manager/
│   │   └── employee/
│   │
│   ├── services/
│   │
│   ├── schemas/
│   │
│   ├── App.tsx
│   └── main.tsx
│
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Authentication and Session Management

FlowDesk uses backend-managed authentication with HTTP-only cookies.

The frontend authentication workflow includes:

- Registration and login forms.
- Authenticated-user information through `AuthContext`.
- Session checking and user information refresh.
- Logout and frontend authentication-state cleanup.
- Password recovery through email OTP verification.

The authentication context provides shared access to the authenticated user's information and session-related operations.

**Security note:** The frontend does not need to read the authentication cookie using JavaScript. The browser handles eligible cookie transmission with requests when the Axios and server configuration permits it.

## API Integration

The frontend communicates with the backend using Axios.

API calls are organized into service functions to separate request logic from UI components.

Examples of service responsibilities include:

- Authentication and account operations.
- Organization and member management.
- Manager and task operations.
- Profile updates and photo uploads.
- Internal messaging.

The frontend relies on the backend for authentication, authorization, data validation, and organization-level access control.

## Main User Workflows

### Super Admin

- Create and manage organizations.
- Activate or deactivate organizations.
- Assign, replace, or remove Organization Admins.
- View platform-level organization information.

### Organization Admin

- View organization information.
- Manage employees and Managers.
- Manage department and Manager assignments.
- Monitor organization-level tasks and summaries.

### Manager

- View team members.
- Create and assign tasks.
- Update and delete tasks.
- Monitor task status and overdue work.
- Communicate with eligible Managers and Employees.

### Employee

- View assigned tasks.
- Review task details and deadlines.
- Update assigned task status.
- Manage profile information.
- Communicate with their assigned Manager where permitted.

## Forms and Validation

FlowDesk uses React Hook Form and Zod for form management and validation.

- React Hook Form manages form values and submission.
- Zod defines validation schemas.
- `zodResolver` connects Zod validation with React Hook Form.
- API responses are used to provide success and error feedback.

Frontend validation improves user experience but does not replace backend validation.

## UI and Responsive Design

The application uses Tailwind CSS and DaisyUI to build a consistent dashboard interface.

The interface includes:

- Role-specific sidebar navigation.
- Dashboard summary cards.
- Tables and data lists.
- Search and filtering controls.
- Forms and action buttons.
- Profile menus.
- Loading, success, and error feedback.

Responsive behaviour should be verified across desktop, tablet, and mobile screen sizes.

## Backend Integration

The frontend is designed to work with the FlowDesk backend.

**Backend technologies:**

- Node.js
- Express.js
- MongoDB
- Mongoose
- Redis
- JWT
- bcrypt

The backend handles database operations, authentication, authorization, organization isolation, and business logic.

The frontend is responsible for presenting data and collecting user interactions.

## Installation and Setup

### Prerequisites

- Node.js
- npm
- Git
- FlowDesk backend running locally or deployed

### 1. Clone the Repository

```bash
git clone <your-repository-url>
```

### 2. Navigate to the Frontend

```bash
cd FlowDesk/Frontend
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the frontend root directory.

Example:

```env
VITE_API_BASE_URL=http://localhost:5000
```

Use the actual API base URL expected by your Axios configuration. Do not expose private backend secrets through frontend environment variables.

### 5. Start the Development Server

```bash
npm run dev
```

Vite will display the local development URL in the terminal.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Generate the production build |
| `npm run preview` | Preview the production build |

Confirm the available scripts in `package.json`.

## Security Considerations

- Authentication is handled through backend-managed HTTP-only cookies.
- The backend independently validates user roles and permissions.
- Organization-level data access is enforced by the backend.
- Sensitive backend credentials must not be included in frontend code.
- Client-side validation is not a substitute for server-side validation.
- Production deployments should use HTTPS and correctly configured CORS and cookie settings.

## Current Project Scope

- Notifications are not included.
- Internal messaging does not include message search.
- Admin and Super Admin messaging is excluded.
- Leave Management backend functionality exists, but the Manager Dashboard Leave Management interface is not part of the current frontend scope.
- Docker and CI/CD are not part of the current FlowDesk project scope.

## Future Improvements

Potential improvements include:

- Automated frontend component and integration tests.
- Improved accessibility.
- Further reusable UI components.
- Performance optimization and route-level code splitting.
- Consistent application-wide error handling.
- Additional end-to-end testing.

## Related Documentation

See the backend documentation for API architecture, database models, authentication, authorization, security, and backend setup.

## License

This project is developed for learning and portfolio purposes. Add a formal license if you intend to distribute or reuse the source code under specific terms.
