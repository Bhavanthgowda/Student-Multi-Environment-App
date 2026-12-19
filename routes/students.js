const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();
const dataFile = path.join(__dirname, '..', 'data', 'students.json');

function readStudents() {
    return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
}

function saveStudents(students) {
    fs.writeFileSync(dataFile, JSON.stringify(students, null, 2));
}

router.get('/', (req, res) => {
    res.json(readStudents());
});

router.get('/:id', (req, res) => {
    const student = readStudents().find(s => s.id === Number(req.params.id));
    if (!student) return res.status(404).json({ message: 'Student not found' });
    res.json(student);
});

router.post('/', (req, res) => {
    const { usn, name, branch, semester, email, phone } = req.body;

    if (![usn, name, branch, semester, email, phone].every(v => String(v ?? '').trim())) {
        return res.status(400).json({ message: 'All fields are required' });
    }
    if (!/^\d{10}$/.test(String(phone).trim())) {
        return res.status(400).json({ message: 'Phone number must contain 10 digits' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
        return res.status(400).json({ message: 'Enter a valid email address' });
    }

    const students = readStudents();
    if (students.some(s => s.usn.toLowerCase() === String(usn).trim().toLowerCase())) {
        return res.status(409).json({ message: 'USN already exists' });
    }

    const newStudent = {
        id: students.length ? Math.max(...students.map(s => s.id)) + 1 : 1,
        usn: String(usn).trim(),
        name: String(name).trim(),
        branch: String(branch).trim().toUpperCase(),
        semester: Number(semester),
        email: String(email).trim(),
        phone: String(phone).trim()
    };
    if (!Number.isInteger(newStudent.semester) || newStudent.semester < 1 || newStudent.semester > 8) {
        return res.status(400).json({ message: 'Semester must be between 1 and 8' });
    }
    students.push(newStudent);
    saveStudents(students);
    res.status(201).json({ message: 'Student added successfully', student: newStudent });
});

router.put('/:id', (req, res) => {
    const students = readStudents();
    const index = students.findIndex(s => s.id === Number(req.params.id));
    if (index === -1) return res.status(404).json({ message: 'Student not found' });

    const { usn, name, branch, semester, email, phone } = req.body;
    if (![usn, name, branch, semester, email, phone].every(v => String(v ?? '').trim())) {
        return res.status(400).json({ message: 'All fields are required' });
    }
    if (!/^\d{10}$/.test(String(phone).trim())) {
        return res.status(400).json({ message: 'Phone number must contain 10 digits' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
        return res.status(400).json({ message: 'Enter a valid email address' });
    }
    if (students.some(s => s.id !== Number(req.params.id) &&
        s.usn.toLowerCase() === String(usn).trim().toLowerCase())) {
        return res.status(409).json({ message: 'USN already exists' });
    }

    const updated = {
        id: students[index].id,
        usn: String(usn).trim(),
        name: String(name).trim(),
        branch: String(branch).trim().toUpperCase(),
        semester: Number(semester),
        email: String(email).trim(),
        phone: String(phone).trim()
    };
    if (!Number.isInteger(updated.semester) || updated.semester < 1 || updated.semester > 8) {
        return res.status(400).json({ message: 'Semester must be between 1 and 8' });
    }
    students[index] = updated;
    saveStudents(students);
    res.json({ message: 'Student updated successfully', student: updated });
});

router.delete('/:id', (req, res) => {
    const students = readStudents();
    const filtered = students.filter(s => s.id !== Number(req.params.id));
    if (filtered.length === students.length) {
        return res.status(404).json({ message: 'Student not found' });
    }
    saveStudents(filtered);
    res.json({ message: 'Student deleted successfully' });
});

module.exports = router;
