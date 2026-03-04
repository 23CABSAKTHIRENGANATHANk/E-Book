# Face Recognition Attendance System (MERN Stack)

A simple, fast, and modern attendance system using face recognition.

## Features
- **Admin Panel**: List all registered employees.
- **Attendance Scanner**: Real-time webcam face matching against stored descriptors.
- **Employee Registration**: Direct face capture and descriptor extraction for new employees.
- **Attendance Records**: Sorted log of successful check-ins.

## Tech Stack
- **Frontend**: React (Vite), face-api.js, Axios, Lucide-React.
- **Backend**: Node.js, Express, Mongoose, MongoDB.

## Prerequisites
- **MongoDB**: Ensure MongoDB is running on `mongodb://localhost:27017/face_attendance`.
- **Node.js**: Version 16.0.0 or higher.

## How to Run

1. **Install Dependencies**:
   From the root directory:
   ```bash
   npm install && cd backend && npm install && cd ../frontend && npm install
   ```

2. **Start the Application**:
   Run from the root directory:
   ```bash
   npm start
   ```
   - Frontend: `http://localhost:5173`
   - Backend: `http://localhost:5000`

## Important Note
- The first time "Attendance" page is opened, it loads models (~5MB).
- Ensure webcam permissions are granted.
- Face matching uses a Euclidean distance threshold of 0.6.
