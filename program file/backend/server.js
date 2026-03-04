const express = require('express');
const cors = require('cors');
const { sequelize, Employee, Attendance } = require('./models');

const app = express();
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'] }));
app.use(express.json({ limit: '10mb' }));

app.use((req, res, next) => {
    console.log(`${new Date().toLocaleTimeString()} - ${req.method} ${req.url}`);
    next();
});

sequelize.sync()
    .then(() => console.log('SQLite Database Sync Successful'))
    .catch(err => console.error('CRITICAL: SQLite Sync Error:', err.message));

// ─── Routes (/api prefix for Vite proxy compatibility) ────────────────────────

// 1. Add Employee
app.post('/api/add-employee', async (req, res) => {
    try {
        const { name, employeeId, photo, faceDescriptor } = req.body;
        const existing = await Employee.findOne({ where: { employeeId } });
        if (existing) return res.status(400).json({ error: 'Employee ID already exists' });
        // models.js set() auto-JSON-stringifies faceDescriptor
        await Employee.create({ name, employeeId, photo, faceDescriptor });
        res.status(201).json({ message: 'Employee added successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Get All Employees (full=true includes faceDescriptor for recognition)
app.get('/api/employees', async (req, res) => {
    try {
        const full = req.query.full === 'true';
        const employees = await Employee.findAll();
        // models.js get() auto-JSON-parses faceDescriptor
        const result = employees.map(emp => ({
            name: emp.name,
            employeeId: emp.employeeId,
            photo: emp.photo,
            ...(full && { faceDescriptor: emp.faceDescriptor }),
        }));
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Mark Attendance (prevents duplicate per day)
app.post('/api/mark-attendance', async (req, res) => {
    try {
        const { employeeId, name } = req.body;
        const now = new Date();
        const date = now.toISOString().split('T')[0];
        const checkInTime = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

        const existing = await Attendance.findOne({ where: { employeeId, date } });
        if (existing) return res.status(400).json({ error: 'Attendance already marked for today' });

        await Attendance.create({ employeeId, name, date, checkInTime });
        res.status(201).json({ message: `Attendance marked for ${name}`, time: checkInTime });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 4. Get Attendance Records
app.get('/api/attendance', async (req, res) => {
    try {
        const records = await Attendance.findAll({
            order: [['date', 'DESC'], ['checkInTime', 'DESC']]
        });
        res.json(records);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 5. Delete Employee + their attendance
app.delete('/api/employees/:employeeId', async (req, res) => {
    try {
        const { employeeId } = req.params;
        await Employee.destroy({ where: { employeeId } });
        await Attendance.destroy({ where: { employeeId } });
        res.json({ message: 'Employee and attendance records deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const PORT = 3001;
app.listen(PORT, () => console.log(`Node.js API running on http://localhost:${PORT}`));
