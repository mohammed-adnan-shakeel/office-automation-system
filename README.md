
# Office Automation System (OAS)

A web-based **Office Automation System** developed to simplify and digitize administrative operations in educational institutions.

The system provides a centralized platform for managing student records, fee payments, transactions, and administrative activities.

## About the Project

Office Automation System is a full-stack web application developed as part of our **5th Semester Bachelor of Engineering coursework in Computer Science and Engineering**.

The application replaces traditional manual record-keeping processes with a digital platform, helping educational institutions manage student information and fee-related operations efficiently.

## Features

- **Student Management:** Add, view, update, search, and manage student records.
- **Fee Management:** Manage student fees, dues, advances, and payments.
- **Transaction Management:** Maintain fee transactions and generate receipts.
- **Dashboard:** View important administrative statistics.
- **Reports:** Generate and access administrative reports.
- **User Authentication:** Secure login and role-based access.
- **User Management:** Manage administrative users.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js, TypeScript |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Styling | Tailwind CSS |
| Build Tool | Vite |
| Authentication | JSON Web Token (JWT) |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |

## Project Structure

```text
office-automation-system/
│
├── frontend/       # React frontend application
│
├── backend/        # Node.js and Express backend API
│
├── docs/           # Project documentation
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- MongoDB (local installation or MongoDB Atlas)

### 1. Clone the Repository

```bash
git clone https://github.com/Aurhs/office-automation-system.git
cd office-automation-system
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as a reference.

Configure the required environment variables:

```env
PORT=
NODE_ENV=
MONGODB_URI=
JWT_SECRET=
JWT_EXPIRE=
```

Start the backend development server:

```bash
npm run dev
```

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
npm install
```

Create a `.env` file using `.env.example` as a reference.

Configure the API base URL:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

## Deployment

The application is deployed using the following services:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB |

## Project Documentation

Additional project documentation, diagrams, and reports can be found in the `docs/` directory.

## Contributors

Developed collaboratively as part of our academic coursework.

## License

This project is licensed under the **ISC License**.
