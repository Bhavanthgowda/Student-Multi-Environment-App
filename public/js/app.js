let students = [];
let editingId = null;
const API = '/api/students';

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
}

async function loadStudents() {
    try {
        const response = await fetch(API);
        if (!response.ok) throw new Error('Unable to load students');
        students = await response.json();
        renderStudents();
    } catch (error) {
        showToast('Unable to connect to backend');
        console.error(error);
    }
}

function renderStudents() {
    const table = document.getElementById('studentTable');
    const search = document.getElementById('searchInput').value.toLowerCase();
    const branch = document.getElementById('branchFilter').value;
    const filtered = students.filter(student =>
        (student.name.toLowerCase().includes(search) || student.usn.toLowerCase().includes(search)) &&
        (!branch || student.branch === branch)
    );

    document.getElementById('totalStudents').textContent = students.length;
    document.getElementById('totalBranches').textContent = new Set(students.map(s => s.branch)).size;
    document.getElementById('recordCount').textContent = `Showing ${filtered.length} students`;

    if (!filtered.length) {
        table.innerHTML = '<tr><td colspan="7" class="empty-message">No student records found.</td></tr>';
        return;
    }

    table.innerHTML = filtered.map(student => `
        <tr>
            <td>${escapeHTML(student.usn)}</td>
            <td>${escapeHTML(student.name)}</td>
            <td><span class="branch-badge">${escapeHTML(student.branch)}</span></td>
            <td>${Number(student.semester)}</td>
            <td>${escapeHTML(student.email)}</td>
            <td>${escapeHTML(student.phone)}</td>
            <td>
                <button class="action-btn edit-btn" onclick="editStudent(${student.id})">Edit</button>
                <button class="action-btn delete-btn" onclick="deleteStudent(${student.id})">Delete</button>
            </td>
        </tr>`).join('');
}

function openAddModal() {
    editingId = null;
    document.getElementById('studentForm').reset();
    document.getElementById('modalTitle').textContent = 'Add New Student';
    document.getElementById('studentModal').style.display = 'flex';
}

function closeModal() {
    document.getElementById('studentModal').style.display = 'none';
}

document.getElementById('studentForm').addEventListener('submit', async event => {
    event.preventDefault();
    const student = {
        usn: document.getElementById('usn').value.trim(),
        name: document.getElementById('name').value.trim(),
        branch: document.getElementById('branch').value,
        semester: document.getElementById('semester').value,
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim()
    };

    const response = await fetch(editingId ? `${API}/${editingId}` : API, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(student)
    });
    const result = await response.json();
    if (!response.ok) return showToast(result.message || 'Operation failed');
    closeModal();
    await loadStudents();
    showToast(result.message);
});

function editStudent(id) {
    const student = students.find(s => s.id === id);
    if (!student) return;
    editingId = id;
    for (const key of ['usn', 'name', 'branch', 'semester', 'email', 'phone']) {
        document.getElementById(key).value = student[key];
    }
    document.getElementById('modalTitle').textContent = 'Edit Student Details';
    document.getElementById('studentModal').style.display = 'flex';
}

async function deleteStudent(id) {
    if (!confirm('Are you sure you want to delete this student?')) return;
    const response = await fetch(`${API}/${id}`, { method: 'DELETE' });
    const result = await response.json();
    if (!response.ok) return showToast(result.message || 'Delete failed');
    await loadStudents();
    showToast(result.message);
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.style.display = 'block';
    setTimeout(() => { toast.style.display = 'none'; }, 3000);
}

loadStudents();
