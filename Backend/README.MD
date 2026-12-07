# FlowDesk Backend

**A multi-tenant Organization and Workforce Management System built with Node.js, Express.js, MongoDB, Mongoose, and Redis.**

FlowDesk is a backend platform designed to manage organizations, employees, managers, departments, tasks, leave management, user profiles, and internal messaging through a centralized REST API.

The system uses Role-Based Access Control (RBAC) and organization-level authorization to ensure that users can access only the resources they are permitted to manage.

> Project status: Core backend modules have been implemented and tested during development. Production-readiness review and further testing are still required.

---

## Table of Contents

- Overview
- Core Features
- Roles and Permissions
- Technology Stack
- Backend Architecture
- Security
- Backend Modules
- Internal Messaging
- Database Design
- API Reference
- Project Structure
- Installation and Setup
- Environment Variables
- Running the Server
- Testing
- Current Scope
- Future Improvements

---

## 1. Project Overview

FlowDesk is a multi-tenant organization and workforce management platform.

It provides a centralized system where organizations can manage their employees, departments, Managers, tasks, and daily operations.

The platform supports four roles:

- Super Admin
- Organization Admin
- Manager
- Employee

Each role has specific responsibilities and permissions.

### Main Objectives

- Manage multiple organizations from a centralized platform.
- Manage employees, Managers, and departments.
- Assign and track tasks.
- Monitor task progress and overdue work.
- Provide secure authentication and password recovery.
- Support internal communication between eligible users.
- Maintain organization-level data isolation.
- Provide secure and structured REST APIs.

---

## 2. Core Features

1. **Authentication** → Register, login, logout, and email updates.
2. **Password Recovery** → Request OTP, verify OTP, and reset password.
3. **Organization Management** → Create, view, update, and activate/deactivate organizations.
4. **Admin Management** → Assign, replace, and remove Organization Admins.
5. **Employee Management** → Register, update, delete, and activate/deactivate employees.
6. **Manager Management** → Manage Managers and their assignments.
7. **Department Management** → Create and manage departments and Manager assignments.
8. **Task Management** → Create, assign, update, delete, and track tasks.
9. **Task Discovery** → Search, filter, and paginate tasks.
10. **Dashboard** → View task summaries and overdue tasks.
11. **Leave Management** → Manage employee leave requests through backend APIs.
12. **Profile Management** → Update profiles and upload profile photos using Cloudinary.
13. **Internal Messaging** → Role-based conversations and unread message counts.

## 3. Roles and Permissions

### Super Admin

Platform-level administrator.

Responsibilities:
- Create and manage organizations.
- View organization details.
- Activate and deactivate organizations.
- Assign Organization Admins.
- Replace or remove assigned Organization Admins.

### Organization Admin

Manages their own organization.

Responsibilities:
- Manage employees and Managers.
- Manage departments.
- Assign Managers.
- Activate and deactivate members.
- Monitor organization-level tasks and summaries.

### Manager

Manages their authorized team.

Responsibilities:
- View department employees.
- Create and assign tasks.
- Update and delete tasks.
- Monitor task progress.
- View overdue tasks.
- Communicate with eligible employees and Managers.

### Employee

Works on assigned tasks.

Responsibilities:
- View assigned tasks.
- View task details.
- Update task status.
- Communicate with their assigned department Manager.

### Organization Isolation

Each organization has its own data boundary.

The backend derives sensitive ownership fields from the authenticated user rather than trusting client-provided values.

For example, when a Manager creates a task, the backend determines `assignedBy` and `organization` from the logged-in Manager.
