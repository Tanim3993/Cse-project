// ============================================
// CONFIGURATION
// ============================================
const API_BASE = '../api'; // Relative to Frontend folder

// ============================================
// AUTHENTICATION SYSTEM
// ============================================

function toggleAuth(e) {
    e.preventDefault();
    document.getElementById('loginPage').classList.toggle('active');
    document.getElementById('registerPage').classList.toggle('active');
}

window.addEventListener('load', () => {
    const user = localStorage.getItem('currentUser');
    if (user) {
        showDashboard(JSON.parse(user));
    }
});

// LOGIN HANDLER
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = e.target.querySelector('input[type="email"]').value;
    const password = e.target.querySelector('input[type="password"]').value;
    
    try {
        const response = await fetch(`${API_BASE}/auth.php?action=login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const result = await response.json();
        
        if (result.status === 'success') {
            localStorage.setItem('currentUser', JSON.stringify(result.data));
            alert('✅ Login successful!');
            showDashboard(result.data);
        } else {
            alert('❌ ' + result.message);
        }
    } catch (error) {
        console.error('Login error:', error);
        alert('❌ Error connecting to server');
    }
});

// REGISTRATION HANDLER
document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const fullName = e.target.querySelector('input[type="text"]').value;
    const email = e.target.querySelectorAll('input[type="email"]')[0].value;
    const password = e.target.querySelectorAll('input[type="password"]')[0].value;
    const confirmPassword = e.target.querySelectorAll('input[type="password"]')[1].value;
    const role = e.target.querySelector('select').value;
    
    if (password !== confirmPassword) {
        alert('❌ Passwords do not match!');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/auth.php?action=register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: fullName, email, password, role })
        });
        
        const result = await response.json();
        
        if (result.status === 'success') {
            alert('✅ Registration successful! Please login.');
            toggleAuth(e);
        } else {
            alert('❌ ' + result.message);
        }
    } catch (error) {
        console.error('Registration error:', error);
        alert('❌ Error connecting to server');
    }
});

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('currentUser');
        location.reload();
    }
}

function showDashboard(user) {
    document.getElementById('loginPage').classList.remove('active');
    document.getElementById('registerPage').classList.remove('active');
    document.getElementById('dashboardPage').classList.add('active');
    
    document.getElementById('userName').textContent = user.Name || user.name;
    document.getElementById('userRole').textContent = user.Role || user.role;
    
    initializeDashboard();
}

function isAdminOrManager() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user) return false;
    const role = (user.Role || user.role || '').toLowerCase();
    return role === 'admin' || role === 'manager';
}

async function fetchLookups() {
    try {
        const response = await fetch(`${API_BASE}/get_data.php?section=lookups`);
        const result = await response.json();
        if (result.status === 'success') {
            const { users, events, resources } = result.data;
            
            // Populate Event dropdowns
            const eventSelects = ['shelterEventId', 'assignEventId', 'donationEventId', 'requestEventId'];
            eventSelects.forEach(id => {
                const select = document.getElementById(id);
                if (select) {
                    select.innerHTML = '<option value="">Select Event</option>' + 
                        events.map(e => `<option value="${e.Event_ID}">${e.Type} - ${e.Location}</option>`).join('');
                }
            });

            // Populate User dropdowns (simplified - could filter by role)
            const userSelects = [
                { id: 'assignVolunteerId', role: 'volunteer' },
                { id: 'donationDonorId', role: 'donor' },
                { id: 'requestOfficerId', role: 'field officer' }
            ];
            userSelects.forEach(config => {
                const select = document.getElementById(config.id);
                if (select) {
                    const filtered = users.filter(u => u.Role.toLowerCase() === config.role || u.Role.toLowerCase() === 'admin');
                    select.innerHTML = `<option value="">Select ${config.role}</option>` + 
                        filtered.map(u => `<option value="${u.User_ID}">${u.Name} (${u.Role})</option>`).join('');
                }
            });

            // Populate Resource dropdowns
            const resourceSelects = ['requestResourceId'];
            resourceSelects.forEach(id => {
                const select = document.getElementById(id);
                if (select) {
                    select.innerHTML = '<option value="">Select Resource</option>' + 
                        resources.map(r => `<option value="${r.Resource_ID}">${r.Name}</option>`).join('');
                }
            });
        }
    } catch (error) {
        console.error('Error fetching lookups:', error);
    }
}

// ============================================
// DASHBOARD FUNCTIONALITY
// ============================================

function initializeDashboard() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.section');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const sectionId = link.getAttribute('data-section');
            
            navLinks.forEach(l => l.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));
            
            link.classList.add('active');
            document.getElementById(sectionId).classList.add('active');
            
            loadSectionData(sectionId);
        });
    });

    // Initial load
    fetchLookups();
    loadSectionData('dashboard');
}

async function loadSectionData(section) {
    try {
        const response = await fetch(`${API_BASE}/get_data.php?section=${section}`);
        const result = await response.json();
        
        if (result.status === 'success') {
            renderData(section, result.data);
        }
    } catch (error) {
        console.error('Data fetch error:', error);
    }
}

function renderData(section, data) {
    switch(section) {
        case 'dashboard':
            updateDashboardStats(data.stats);
            renderTable('dashboard', data.recentEvents);
            break;
        case 'events':
            renderTable('events', data);
            break;
        case 'shelters':
            renderTable('shelters', data);
            break;
        case 'resources':
            renderTable('resources', data);
            break;
        case 'assignments':
            renderTable('assignments', data);
            break;
        case 'donations':
            updateDonationStats(data.stats);
            renderDonationTable(data.donations);
            break;
        case 'requests':
            renderTable('requests', data);
            break;
    }
}

function updateDashboardStats(stats) {
    const cards = document.querySelectorAll('#dashboard .stats .card p');
    if (cards.length >= 3) {
        cards[0].textContent = stats.activeEvents;
        cards[1].textContent = stats.fullShelters;
        cards[2].textContent = stats.urgentRequests;
    }
}

function renderTable(section, rows) {
    const tableBody = document.querySelector(`#${section} table tbody`);
    if (!tableBody) return;

    if (rows.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No data available</td></tr>';
        return;
    }

    tableBody.innerHTML = rows.map(row => {
        let cells = '';
        let actions = '';

        if (section === 'dashboard' || section === 'events') {
            cells = `
                <td>${row.Event_ID}</td>
                <td>${row.Type}</td>
                <td>${row.Location}</td>
                <td>${row.Start_Date || row.start_date}</td>
                <td>${row.Severity}</td>
                <td><span class="status-badge status-${row.Status.toLowerCase()}">${row.Status}</span></td>
            `;
            if (section === 'events' && isAdminOrManager()) {
                actions = `
                    <td>
                        <button class="edit-btn" onclick="editEvent(${row.Event_ID}, '${row.Type}', '${row.Location}', '${row.Severity}', '${row.Status}')">Edit</button>
                        <button class="delete-btn" onclick="deleteEvent(${row.Event_ID})">Delete</button>
                    </td>
                `;
            }
        } else if (section === 'shelters') {
            cells = `
                <td>${row.Name}</td>
                <td>${row.Location}</td>
                <td>${row.Capacity}</td>
                <td>${row.Current_Occupancy}</td>
                <td><span class="status-badge status-${row.Current_Occupancy >= row.Capacity ? 'active' : 'pending'}">${row.Current_Occupancy >= row.Capacity ? 'Full' : 'Available'}</span></td>
            `;
            if (isAdminOrManager()) {
                actions = `
                    <td>
                        <button class="edit-btn" onclick="editShelter(${row.Shelter_ID}, '${row.Name}', '${row.Location}', ${row.Capacity}, ${row.Current_Occupancy}, ${row.Event_ID})">Edit</button>
                        <button class="delete-btn" onclick="deleteShelter(${row.Shelter_ID})">Delete</button>
                    </td>
                `;
            }
        } else if (section === 'resources') {
            cells = `
                <td>${row.Name}</td>
                <td>${row.Quantity_Available}</td>
                <td>${row.Unit}</td>
                <td>${row.Category}</td>
                <td><span class="status-badge status-active">Available</span></td>
            `;
            if (isAdminOrManager()) {
                actions = `
                    <td>
                        <button class="edit-btn" onclick="editResource(${row.Resource_ID}, '${row.Name}', '${row.Category}', ${row.Quantity_Available}, '${row.Unit}')">Edit</button>
                        <button class="delete-btn" onclick="deleteResource(${row.Resource_ID})">Delete</button>
                    </td>
                `;
            }
        } else if (section === 'assignments') {
            cells = `
                <td>${row.Assignment_ID}</td>
                <td>${row.Task_Description}</td>
                <td>${row.VolunteerName || row.Volunteer_ID}</td>
                <td>${row.Shift_Date}</td>
                <td><span class="status-badge status-${row.Status.toLowerCase().replace(' ', '-')}">${row.Status}</span></td>
            `;
            if (isAdminOrManager()) {
                actions = `
                    <td>
                        <button class="edit-btn" onclick="editAssignment(${row.Assignment_ID}, '${row.Task_Description.replace(/'/g, "\\'")}', ${row.Volunteer_ID}, ${row.Event_ID}, '${row.Shift_Date}', '${row.Status}')">Edit</button>
                        <button class="delete-btn" onclick="deleteAssignment(${row.Assignment_ID})">Delete</button>
                    </td>
                `;
            }
        } else if (section === 'requests') {
            cells = `
                <td>${row.Request_ID}</td>
                <td>${row.ResourceName || row.Resource_ID}</td>
                <td>${row.Quantity}</td>
                <td>${row.OfficerName || row.Officer_ID}</td>
                <td><span class="status-badge status-${row.Status.toLowerCase()}">${row.Status}</span></td>
            `;
            if (isAdminOrManager()) {
                actions = `
                    <td>
                        <button class="edit-btn" onclick="editRequest(${row.Request_ID}, ${row.Resource_ID}, ${row.Quantity}, ${row.Event_ID}, ${row.Officer_ID}, '${row.Status}')">Edit</button>
                        <button class="delete-btn" onclick="deleteRequest(${row.Request_ID})">Delete</button>
                    </td>
                `;
            }
        }

        return cells ? `<tr>${cells}${actions}</tr>` : '';
    }).join('');
}

// ============================================
// FORM SUBMISSIONS
// ============================================

document.getElementById('eventForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const eventId = document.getElementById('editEventId').value;
    const type = document.getElementById('eventType').value;
    const location = document.getElementById('eventLocation').value;
    const severity = document.getElementById('eventSeverity').value;
    const status = document.getElementById('eventStatus').value;

    let success;
    if (eventId) {
        success = await callAction('updateEvent', { event_id: eventId, type, location, severity, status });
    } else {
        success = await callAction('reportEvent', { type, location, severity });
    }

    if (success) {
        resetEventForm();
        loadSectionData('events');
    }
});

function editEvent(id, type, location, severity, status) {
    document.getElementById('editEventId').value = id;
    document.getElementById('eventType').value = type;
    document.getElementById('eventLocation').value = location;
    document.getElementById('eventSeverity').value = severity;
    document.getElementById('eventStatus').value = status;
    
    document.getElementById('statusGroup').style.display = 'block';
    document.getElementById('cancelEditBtn').style.display = 'inline-block';
    document.getElementById('eventSubmitBtn').textContent = 'Update Event';
    document.querySelector('.form-section h2').textContent = 'Edit Event: ' + id;
    
    // Scroll to form
    document.getElementById('eventForm').scrollIntoView({ behavior: 'smooth' });
}

function resetEventForm() {
    document.getElementById('eventForm').reset();
    document.getElementById('editEventId').value = '';
    document.getElementById('statusGroup').style.display = 'none';
    document.getElementById('cancelEditBtn').style.display = 'none';
    document.getElementById('eventSubmitBtn').textContent = 'Report Event';
    document.querySelector('.form-section h2').textContent = 'Report New Event';
}

async function deleteEvent(id) {
    if (confirm('Are you sure you want to delete this event?')) {
        const success = await callAction('deleteEvent', { event_id: id });
        if (success) {
            loadSectionData('events');
        }
    }
}

async function callAction(action, data) {
    try {
        const response = await fetch(`${API_BASE}/actions.php?action=${action}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (result.status === 'success') {
            alert('✅ ' + result.message);
            return true;
        } else {
            alert('❌ ' + result.message);
            return false;
        }
    } catch (error) {
        alert('❌ Server error');
        return false;
    }
}

document.getElementById('donationForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('editDonationId').value;
    const donor_id = document.getElementById('donationDonorId').value;
    const event_id = document.getElementById('donationEventId').value;
    const amount = document.getElementById('donationAmount').value;
    const payment_method = document.getElementById('donationMethod').value;
    
    let success;
    if (id) {
        success = await callAction('updateDonation', { donation_id: id, amount, payment_method, donor_id, event_id });
    } else {
        success = await callAction('submitDonation', { amount, donor_id, event_id, payment_method });
    }
    
    if (success) {
        resetDonationForm();
        loadSectionData('donations');
    }
});

function editDonation(id, amount, method, donorId, eventId) {
    document.getElementById('editDonationId').value = id;
    document.getElementById('donationDonorId').value = donorId;
    document.getElementById('donationEventId').value = eventId;
    document.getElementById('donationAmount').value = amount;
    document.getElementById('donationMethod').value = method;
    
    document.getElementById('cancelDonationEditBtn').style.display = 'inline-block';
    document.getElementById('donationSubmitBtn').textContent = 'Update Donation';
    document.querySelector('#donations .form-section h2').textContent = 'Edit Donation: ' + id;
    document.getElementById('donationForm').scrollIntoView({ behavior: 'smooth' });
}

function resetDonationForm() {
    document.getElementById('donationForm').reset();
    document.getElementById('editDonationId').value = '';
    document.getElementById('cancelDonationEditBtn').style.display = 'none';
    document.getElementById('donationSubmitBtn').textContent = 'Donate Now';
    document.querySelector('#donations .form-section h2').textContent = 'Make a Donation';
}

async function deleteDonation(id) {
    if (confirm('Are you sure you want to delete this donation record?')) {
        if (await callAction('deleteDonation', { donation_id: id })) loadSectionData('donations');
    }
}

// SHELTER HANDLERS
document.getElementById('shelterForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('editShelterId').value;
    const name = document.getElementById('shelterName').value;
    const location = document.getElementById('shelterLocation').value;
    const capacity = document.getElementById('shelterCapacity').value;
    const occupancy = document.getElementById('shelterOccupancy').value;
    const event_id = document.getElementById('shelterEventId').value;

    let success;
    if (id) {
        success = await callAction('updateShelter', { shelter_id: id, name, location, capacity, occupancy, event_id });
    } else {
        success = await callAction('addShelter', { name, location, capacity, occupancy, event_id });
    }

    if (success) {
        resetShelterForm();
        loadSectionData('shelters');
    }
});

function editShelter(id, name, location, capacity, occupancy, eventId) {
    document.getElementById('editShelterId').value = id;
    document.getElementById('shelterName').value = name;
    document.getElementById('shelterLocation').value = location;
    document.getElementById('shelterCapacity').value = capacity;
    document.getElementById('shelterOccupancy').value = occupancy;
    document.getElementById('shelterEventId').value = eventId;

    document.getElementById('cancelShelterEditBtn').style.display = 'inline-block';
    document.getElementById('shelterSubmitBtn').textContent = 'Update Shelter';
    document.querySelector('#shelters .form-section h2').textContent = 'Edit Shelter: ' + id;
    document.getElementById('shelterForm').scrollIntoView({ behavior: 'smooth' });
}

function resetShelterForm() {
    document.getElementById('shelterForm').reset();
    document.getElementById('editShelterId').value = '';
    document.getElementById('cancelShelterEditBtn').style.display = 'none';
    document.getElementById('shelterSubmitBtn').textContent = 'Add Shelter';
    document.querySelector('#shelters .form-section h2').textContent = 'Add New Shelter';
}

async function deleteShelter(id) {
    if (confirm('Are you sure you want to delete this shelter?')) {
        if (await callAction('deleteShelter', { shelter_id: id })) loadSectionData('shelters');
    }
}

// RESOURCE HANDLERS
document.getElementById('resourceForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('editResourceId').value;
    const name = document.getElementById('resourceName').value;
    const category = document.getElementById('resourceCategory').value;
    const quantity = document.getElementById('resourceQuantity').value;
    const unit = document.getElementById('resourceUnit').value;

    let success;
    if (id) {
        success = await callAction('updateResource', { resource_id: id, name, category, quantity, unit });
    } else {
        success = await callAction('addResource', { name, category, quantity, unit });
    }

    if (success) {
        resetResourceForm();
        loadSectionData('resources');
    }
});

function editResource(id, name, category, quantity, unit) {
    document.getElementById('editResourceId').value = id;
    document.getElementById('resourceName').value = name;
    document.getElementById('resourceCategory').value = category;
    document.getElementById('resourceQuantity').value = quantity;
    document.getElementById('resourceUnit').value = unit;

    document.getElementById('cancelResourceEditBtn').style.display = 'inline-block';
    document.getElementById('resourceSubmitBtn').textContent = 'Update Resource';
    document.querySelector('#resources .form-section h2').textContent = 'Edit Resource: ' + id;
    document.getElementById('resourceForm').scrollIntoView({ behavior: 'smooth' });
}

function resetResourceForm() {
    document.getElementById('resourceForm').reset();
    document.getElementById('editResourceId').value = '';
    document.getElementById('cancelResourceEditBtn').style.display = 'none';
    document.getElementById('resourceSubmitBtn').textContent = 'Add Resource';
    document.querySelector('#resources .form-section h2').textContent = 'Add New Resource';
}

async function deleteResource(id) {
    if (confirm('Are you sure you want to delete this resource?')) {
        if (await callAction('deleteResource', { resource_id: id })) loadSectionData('resources');
    }
}

// ASSIGNMENT HANDLERS
document.getElementById('assignmentForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('editAssignmentId').value;
    const description = document.getElementById('assignDesc').value;
    const volunteer_id = document.getElementById('assignVolunteerId').value;
    const event_id = document.getElementById('assignEventId').value;
    const date = document.getElementById('assignDate').value;
    const status = document.getElementById('assignStatus').value;

    let success;
    if (id) {
        success = await callAction('updateAssignment', { assignment_id: id, description, volunteer_id, event_id, date, status });
    } else {
        success = await callAction('addAssignment', { description, volunteer_id, event_id, date, status });
    }

    if (success) {
        resetAssignmentForm();
        loadSectionData('assignments');
    }
});

function editAssignment(id, description, volunteerId, eventId, date, status) {
    document.getElementById('editAssignmentId').value = id;
    document.getElementById('assignDesc').value = description;
    document.getElementById('assignVolunteerId').value = volunteerId;
    document.getElementById('assignEventId').value = eventId;
    document.getElementById('assignDate').value = date;
    document.getElementById('assignStatus').value = status;

    document.getElementById('cancelAssignEditBtn').style.display = 'inline-block';
    document.getElementById('assignmentSubmitBtn').textContent = 'Update Assignment';
    document.querySelector('#assignments .form-section h2').textContent = 'Edit Assignment: ' + id;
    document.getElementById('assignmentForm').scrollIntoView({ behavior: 'smooth' });
}

function resetAssignmentForm() {
    document.getElementById('assignmentForm').reset();
    document.getElementById('editAssignmentId').value = '';
    document.getElementById('cancelAssignEditBtn').style.display = 'none';
    document.getElementById('assignmentSubmitBtn').textContent = 'Assign Task';
    document.querySelector('#assignments .form-section h2').textContent = 'Create New Assignment';
}

async function deleteAssignment(id) {
    if (confirm('Are you sure you want to delete this assignment?')) {
        if (await callAction('deleteAssignment', { assignment_id: id })) loadSectionData('assignments');
    }
}

// REQUEST HANDLERS
document.getElementById('requestForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('editRequestId').value;
    const resource_id = document.getElementById('requestResourceId').value;
    const quantity = document.getElementById('requestQuantity').value;
    const event_id = document.getElementById('requestEventId').value;
    const officer_id = document.getElementById('requestOfficerId').value;
    const status = document.getElementById('requestStatus').value;

    let success;
    if (id) {
        success = await callAction('updateRequest', { request_id: id, resource_id, quantity, event_id, officer_id, status });
    } else {
        success = await callAction('addRequest', { resource_id, quantity, event_id, officer_id, status });
    }

    if (success) {
        resetRequestForm();
        loadSectionData('requests');
    }
});

function editRequest(id, resourceId, quantity, eventId, officerId, status) {
    document.getElementById('editRequestId').value = id;
    document.getElementById('requestResourceId').value = resourceId;
    document.getElementById('requestQuantity').value = quantity;
    document.getElementById('requestEventId').value = eventId;
    document.getElementById('requestOfficerId').value = officerId;
    document.getElementById('requestStatus').value = status;

    document.getElementById('cancelRequestEditBtn').style.display = 'inline-block';
    document.getElementById('requestSubmitBtn').textContent = 'Update Request';
    document.querySelector('#requests .form-section h2').textContent = 'Edit Request: ' + id;
    document.getElementById('requestForm').scrollIntoView({ behavior: 'smooth' });
}

function resetRequestForm() {
    document.getElementById('requestForm').reset();
    document.getElementById('editRequestId').value = '';
    document.getElementById('cancelRequestEditBtn').style.display = 'none';
    document.getElementById('requestSubmitBtn').textContent = 'Submit Request';
    document.querySelector('#requests .form-section h2').textContent = 'Submit New Request';
}

async function deleteRequest(id) {
    if (confirm('Are you sure you want to delete this request?')) {
        if (await callAction('deleteRequest', { request_id: id })) loadSectionData('requests');
    }
}

function updateDonationStats(stats) {
    document.getElementById('totalDonations').textContent = '$' + parseFloat(stats.totalRaised).toFixed(2);
    document.getElementById('totalDonors').textContent = stats.totalDonors;
    document.getElementById('avgDonation').textContent = '$' + parseFloat(stats.avgDonation).toFixed(2);
    
    const goal = 50000;
    const percent = Math.min((stats.totalRaised / goal) * 100, 100);
    document.getElementById('goalPercentage').textContent = Math.round(percent) + '%';
    document.getElementById('progressFill').style.width = percent + '%';
    document.getElementById('progressFill').textContent = Math.round(percent) + '%';
    document.getElementById('progressText').textContent = '$' + parseFloat(stats.totalRaised).toFixed(2) + ' / $50,000';
}

function renderDonationTable(donations) {
    const tbody = document.getElementById('donationsTableBody');
    if (!tbody) return;

    if (donations.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No donations yet</td></tr>';
        return;
    }

    tbody.innerHTML = donations.map(d => `
        <tr>
            <td>${d.DonorName}</td>
            <td style="color: #28a745; font-weight: 600;">$${parseFloat(d.Amount).toFixed(2)}</td>
            <td>${d.Date}</td>
            <td><span class="status-badge status-active">${d.Payment_Method}</span></td>
            <td><span class="status-badge status-active">Confirmed</span></td>
            ${isAdminOrManager() ? `
            <td>
                <button class="edit-btn" onclick="editDonation(${d.Donation_ID}, ${d.Amount}, '${d.Payment_Method}', ${d.Donor_ID}, ${d.Event_ID})">Edit</button>
                <button class="delete-btn" onclick="deleteDonation(${d.Donation_ID})">Delete</button>
            </td>` : ''}
        </tr>
    `).join('');
}