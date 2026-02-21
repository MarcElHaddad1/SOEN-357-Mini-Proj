// Data Storage
const app = {
    medications: [],
    appointments: [],
    history: [],
    messages: [],
    profile: {
        name: '',
        email: '',
        phone: '',
        age: '',
        medicalConditions: '',
        joinDate: new Date().toLocaleDateString(),
    },
    currentMonth: new Date().getMonth(),
    currentYear: new Date().getFullYear(),
    user: null,
};
const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
let isTabNavigationSetup = false;
const USERS_STORAGE_KEY = 'pillpalUsers';

function normalizeEmail(email) {
    return email.trim().toLowerCase();
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function deriveNameFromEmail(email) {
    const base = normalizeEmail(email).split('@')[0] || 'User';
    return base
        .split(/[._-]+/)
        .filter(Boolean)
        .map(part => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

function getUsers() {
    const saved = localStorage.getItem(USERS_STORAGE_KEY);
    if (!saved) return {};

    try {
        return JSON.parse(saved);
    } catch {
        return {};
    }
}

function saveUsers(users) {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

function getUserDataKey() {
    if (!app.user || !app.user.email) return null;
    return `healthAppData:${normalizeEmail(app.user.email)}`;
}

function getDefaultProfile(user) {
    return {
        name: user?.email ? deriveNameFromEmail(user.email) : '',
        email: user?.email || '',
        phone: '',
        age: '',
        medicalConditions: '',
        joinDate: new Date().toLocaleDateString(),
    };
}

function resetAppDataForUser(user) {
    app.medications = [];
    app.appointments = [];
    app.history = [];
    app.messages = [];
    app.profile = getDefaultProfile(user);
}

// ========== LOGIN & SIGNUP ==========

function handleLogin() {
    const email = normalizeEmail(document.getElementById('loginEmail').value);
    const password = document.getElementById('loginPassword').value.trim();

    if (!email || !password) {
        alert('Please fill in all fields');
        return;
    }

    if (!isValidEmail(email)) {
        alert('Please enter a valid email');
        return;
    }

    const users = getUsers();
    const existingUser = users[email];
    if (!existingUser || existingUser.password !== password) {
        alert('Invalid email or password');
        return;
    }

    app.user = { email, name: deriveNameFromEmail(email) };
    localStorage.setItem('pillpalUser', JSON.stringify(app.user));
    localStorage.setItem('pillpalLoggedIn', 'true');

    // Show app, hide login
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('mainApp').style.display = 'flex';

    showNotification('Welcome back!');
    initializeApp();
}

function handleSignup() {
    const name = document.getElementById('signupName').value.trim();
    const email = normalizeEmail(document.getElementById('signupEmail').value);
    const password = document.getElementById('signupPassword').value.trim();
    const confirm = document.getElementById('signupConfirm').value.trim();

    if (!name || !email || !password || !confirm) {
        alert('Please fill in all fields');
        return;
    }

    if (password !== confirm) {
        alert('Passwords do not match');
        return;
    }

    if (password.length < 6) {
        alert('Password must be at least 6 characters');
        return;
    }

    if (!isValidEmail(email)) {
        alert('Please enter a valid email');
        return;
    }

    const users = getUsers();
    if (users[email]) {
        alert('An account with this email already exists');
        return;
    }

    users[email] = {
        email,
        name: name || deriveNameFromEmail(email),
        password,
    };
    saveUsers(users);

    app.user = { email, name: deriveNameFromEmail(email) };
    localStorage.setItem('pillpalUser', JSON.stringify(app.user));
    localStorage.setItem('pillpalLoggedIn', 'true');

    // Show app, hide login
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('mainApp').style.display = 'flex';
    
    // Clear signup form
    document.getElementById('signupForm').style.display = 'none';
    document.getElementById('signupName').value = '';
    document.getElementById('signupEmail').value = '';
    document.getElementById('signupPassword').value = '';
    document.getElementById('signupConfirm').value = '';

    showNotification('Account created successfully!');
    initializeApp();
}

function toggleSignup() {
    const signupForm = document.getElementById('signupForm');
    const loginEmail = document.getElementById('loginEmail');
    const loginPassword = document.getElementById('loginPassword');
    
    if (signupForm.style.display === 'none') {
        signupForm.style.display = 'flex';
        loginEmail.value = '';
        loginPassword.value = '';
    } else {
        signupForm.style.display = 'none';
        document.getElementById('signupName').value = '';
        document.getElementById('signupEmail').value = '';
        document.getElementById('signupPassword').value = '';
        document.getElementById('signupConfirm').value = '';
    }
}

function checkLoginStatus() {
    const isLoggedIn = localStorage.getItem('pillpalLoggedIn');
    const user = localStorage.getItem('pillpalUser');

    if (isLoggedIn && user) {
        app.user = JSON.parse(user);
        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('mainApp').style.display = 'flex';
        return true;
    }
    return false;
}

function logout() {
    localStorage.removeItem('pillpalLoggedIn');
    localStorage.removeItem('pillpalUser');
    resetAppDataForUser(null);
    app.user = null;
    
    // Clear form
    document.getElementById('loginEmail').value = '';
    document.getElementById('loginPassword').value = '';
    
    // Show login, hide app
    document.getElementById('mainApp').style.display = 'none';
    document.getElementById('loginPage').style.display = 'flex';
    
    showNotification('Logged out successfully');
}

function initializeApp() {
    loadDataFromStorage();
    setupTabNavigation();
    displayMedications();
    displayAppointments();
    displayHistory();
    displayMessages();
    displayHomeStats();
    loadProfile();
    generateCalendar();
    checkReminders();
}

// Always show login page on initial load
window.addEventListener('DOMContentLoaded', () => {
    document.getElementById('loginPage').style.display = 'flex';
    document.getElementById('mainApp').style.display = 'none';
});

// Save data to localStorage
function saveDataToStorage() {
    const dataKey = getUserDataKey();
    if (!dataKey) return;

    const dataToSave = {
        medications: app.medications,
        appointments: app.appointments,
        history: app.history,
        messages: app.messages,
        profile: app.profile,
    };
    localStorage.setItem(dataKey, JSON.stringify(dataToSave));
}

// Load data from localStorage
function loadDataFromStorage() {
    resetAppDataForUser(app.user);
    const dataKey = getUserDataKey();
    if (!dataKey) return;

    const savedData = localStorage.getItem(dataKey);
    if (savedData) {
        const parsed = JSON.parse(savedData);
        app.medications = parsed.medications || [];
        app.appointments = parsed.appointments || [];
        app.history = parsed.history || [];
        app.messages = parsed.messages || [];
        app.profile = {
            ...getDefaultProfile(app.user),
            ...(parsed.profile || {}),
            email: app.user?.email || '',
        };
        if (!app.profile.name && app.user?.email) {
            app.profile.name = deriveNameFromEmail(app.user.email);
        }
    }
}

// Tab Navigation Setup
function setupTabNavigation() {
    if (isTabNavigationSetup) return;

    const navBtns = document.querySelectorAll('.nav-btn');
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all buttons and tabs
            navBtns.forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));

            // Add active class to clicked button and corresponding tab
            btn.classList.add('active');
            const tabId = btn.getAttribute('data-tab');
            document.getElementById(tabId).classList.add('active');

            // Generate calendar when switching to calendar tab
            if (tabId === 'calendar') {
                generateCalendar();
            }
        });
    });
    isTabNavigationSetup = true;
}

// ========== HOME PAGE ==========

function displayHomeStats() {
    document.getElementById('medCount').textContent = app.medications.length;
    const upcomingAppts = app.appointments.filter(a => !a.completed).length;
    document.getElementById('appCount').textContent = upcomingAppts;
    
    const todayCompleted = app.history.filter(h => {
        const historyDate = new Date(h.timestamp).toDateString();
        return historyDate === new Date().toDateString();
    }).length;
    document.getElementById('completedCount').textContent = todayCompleted;

    const totalMeds = document.getElementById('totalMeds');
    const totalAppts = document.getElementById('totalAppts');
    const totalCompleted = document.getElementById('totalCompleted');
    if (totalMeds) totalMeds.textContent = app.medications.length;
    if (totalAppts) totalAppts.textContent = app.appointments.length;
    if (totalCompleted) totalCompleted.textContent = app.history.length;
}

// ========== MEDICATIONS ==========

function getSelectedMedicationDays() {
    return Array.from(document.querySelectorAll('.med-day-checkbox:checked'))
        .map(input => Number(input.value))
        .filter(day => Number.isInteger(day) && day >= 0 && day <= 6)
        .sort((a, b) => a - b);
}

function getMedicationDaysText(med) {
    if (Array.isArray(med.days) && med.days.length > 0) {
        return med.days.map(day => WEEKDAY_LABELS[day]).join(', ');
    }

    // Backward compatibility for previously created one-date medications
    if (med.date) {
        return formatMedicationDate(med.date);
    }

    return 'Not scheduled';
}

function isMedicationScheduledOnDate(med, date) {
    if (Array.isArray(med.days) && med.days.length > 0) {
        return med.days.includes(date.getDay());
    }

    // Backward compatibility for previously created one-date medications
    if (med.date) {
        return new Date(med.date + 'T00:00:00').toDateString() === date.toDateString();
    }

    return false;
}

function addMedication() {
    const name = document.getElementById('medName').value.trim();
    const dosage = document.getElementById('medDosage').value.trim();
    const days = getSelectedMedicationDays();

    if (!name || !dosage || days.length === 0) {
        showNotification('Please fill in all medication fields', 'error');
        return;
    }

    const medication = {
        id: Date.now(),
        name,
        dosage,
        days,
        repeatWeekly: true,
        lastTaken: null,
    };

    app.medications.push(medication);
    saveDataToStorage();
    displayMedications();
    displayHomeStats();
    generateCalendar();
    clearMedicationInputs();
    showNotification(`${name} added for ${getMedicationDaysText(medication)}!`);
}

function calculateNextDue(time) {
    const [hours, minutes] = time.split(':');
    const nextDue = new Date();
    nextDue.setHours(hours, minutes, 0, 0);
    if (nextDue <= new Date()) {
        nextDue.setDate(nextDue.getDate() + 1);
    }
    return nextDue;
}

function formatMedicationDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function displayMedications() {
    const list = document.getElementById('medicationList');
    list.innerHTML = '';

    if (app.medications.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: #999;">No medications added yet.</p>';
        return;
    }

    app.medications.forEach(med => {
        const listItem = document.createElement('div');
        listItem.className = 'list-item';
        const today = new Date();
        const isScheduledToday = isMedicationScheduledOnDate(med, today);
        const takenToday = med.lastTaken === today.toDateString();
        const scheduleText = getMedicationDaysText(med);
        const repeatsText = Array.isArray(med.days) && med.days.length > 0 ? 'Weekly' : 'One-time';
        const statusText = isScheduledToday ? (takenToday ? 'Taken today' : 'Pending today') : 'Not scheduled today';
        const timeRow = med.time ? `<p><strong>Time:</strong> ${med.time}</p>` : '';
        
        listItem.innerHTML = `
            <div class="list-item-content">
                <h3>${med.name}</h3>
                <p><strong>Dosage:</strong> ${med.dosage}</p>
                <p><strong>Schedule:</strong> ${scheduleText}</p>
                <p><strong>Repeats:</strong> ${repeatsText}</p>
                ${timeRow}
                <p><strong>Status:</strong> ${statusText}</p>
            </div>
            <div class="list-item-actions">
                <button class="btn-small btn-check" onclick="markMedicationTaken(${med.id})">Mark Taken</button>
                <button class="btn-small btn-delete" onclick="deleteMedication(${med.id})">Delete</button>
            </div>
        `;
        list.appendChild(listItem);
    });
}

function markMedicationTaken(id) {
    const med = app.medications.find(m => m.id === id);
    if (med) {
        med.lastTaken = new Date().toDateString();
        
        // Add to history
        app.history.push({
            id: Date.now(),
            type: 'medication',
            medication: med.name,
            dosage: med.dosage,
            timestamp: new Date().toLocaleString(),
        });

        saveDataToStorage();
        displayMedications();
        displayHistory();
        displayHomeStats();
        showNotification(`Marked ${med.name} as taken!`);
    }
}

function deleteMedication(id) {
    app.medications = app.medications.filter(m => m.id !== id);
    saveDataToStorage();
    displayMedications();
    displayHomeStats();
    showNotification('Medication deleted');
}

function clearMedicationInputs() {
    document.getElementById('medName').value = '';
    document.getElementById('medDosage').value = '';
    document.querySelectorAll('.med-day-checkbox').forEach(input => {
        input.checked = false;
    });
}

// ========== APPOINTMENTS ==========

function addAppointment() {
    const doctor = document.getElementById('docName').value.trim();
    const dateTime = document.getElementById('appDateTime').value;
    const reason = document.getElementById('appReason').value.trim();

    if (!doctor || !dateTime || !reason) {
        showNotification('Please fill in all appointment fields', 'error');
        return;
    }

    const appointment = {
        id: Date.now(),
        doctor,
        dateTime,
        reason,
        completed: false,
    };

    app.appointments.push(appointment);
    saveDataToStorage();
    displayAppointments();
    displayHomeStats();
    clearAppointmentInputs();
    showNotification(`Appointment with ${doctor} scheduled!`);
}

function displayAppointments() {
    const list = document.getElementById('appointmentList');
    list.innerHTML = '';

    if (app.appointments.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: #999;">No appointments scheduled.</p>';
        return;
    }

    const sorted = [...app.appointments].sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));

    sorted.forEach(app_item => {
        const listItem = document.createElement('div');
        listItem.className = 'list-item';
        const dateObj = new Date(app_item.dateTime);
        const formattedDate = dateObj.toLocaleString();

        listItem.innerHTML = `
            <div class="list-item-content">
                <h3>${app_item.doctor}</h3>
                <p><strong>Date & Time:</strong> ${formattedDate}</p>
                <p><strong>Reason:</strong> ${app_item.reason}</p>
                <p><strong>Status:</strong> ${app_item.completed ? 'Completed' : 'Upcoming'}</p>
            </div>
            <div class="list-item-actions">
                <button class="btn-small btn-complete" onclick="completeAppointment(${app_item.id})">Complete</button>
                <button class="btn-small btn-delete" onclick="deleteAppointment(${app_item.id})">Delete</button>
            </div>
        `;
        list.appendChild(listItem);
    });
}

function displayCompletedAppointments() {
    const list = document.getElementById('completedAppointmentsList');
    if (!list) return;

    list.innerHTML = '';
    const completedAppointments = app.appointments
        .filter(a => a.completed)
        .sort((a, b) => new Date(b.dateTime) - new Date(a.dateTime));

    if (completedAppointments.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: #999;">No completed appointments yet.</p>';
        return;
    }

    completedAppointments.forEach(appt => {
        const listItem = document.createElement('div');
        listItem.className = 'list-item';
        listItem.innerHTML = `
            <div class="list-item-content">
                <h3>${appt.doctor}</h3>
                <p><strong>Date & Time:</strong> ${new Date(appt.dateTime).toLocaleString()}</p>
                <p><strong>Reason:</strong> ${appt.reason}</p>
            </div>
        `;
        list.appendChild(listItem);
    });
}

function completeAppointment(id) {
    const app_item = app.appointments.find(a => a.id === id);
    if (app_item && !app_item.completed) {
        app_item.completed = true;
        
        app.history.push({
            id: Date.now(),
            type: 'appointment',
            appointment: app_item.doctor,
            timestamp: new Date().toLocaleString(),
        });

        saveDataToStorage();
        displayAppointments();
        displayCompletedAppointments();
        displayHistory();
        displayHomeStats();
        generateCalendar();
        showNotification('Appointment marked as completed!');
    }
}

function deleteAppointment(id) {
    app.appointments = app.appointments.filter(a => a.id !== id);
    saveDataToStorage();
    displayAppointments();
    displayCompletedAppointments();
    displayHomeStats();
    generateCalendar();
    showNotification('Appointment deleted');
}

function clearAppointmentInputs() {
    document.getElementById('docName').value = '';
    document.getElementById('appDateTime').value = '';
    document.getElementById('appReason').value = '';
}

// ========== HISTORY ==========

function displayHistory() {
    const list = document.getElementById('historyList');
    list.innerHTML = '';

    if (app.history.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: #999;">No history recorded yet.</p>';
        return;
    }

    const sorted = [...app.history].reverse();

    sorted.forEach(item => {
        const listItem = document.createElement('div');
        listItem.className = 'list-item';

        let content = '';
        if (item.type === 'medication') {
            content = `<h3>${item.medication}</h3><p><strong>Dosage:</strong> ${item.dosage}</p>`;
        } else if (item.type === 'appointment') {
            content = `<h3>Appointment: ${item.appointment}</h3>`;
        }

        listItem.innerHTML = `
            <div class="list-item-content">
                ${content}
                <p><strong>Date & Time:</strong> ${item.timestamp}</p>
            </div>
        `;
        list.appendChild(listItem);
    });
}

// ========== MESSAGES ==========

function sendMessage() {
    const text = document.getElementById('messageText').value.trim();

    if (!text) {
        showNotification('Please enter a message', 'error');
        return;
    }

    const message = {
        id: Date.now(),
        text,
        type: 'sent',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    app.messages.push(message);
    saveDataToStorage();
    displayMessages();
    document.getElementById('messageText').value = '';
    
    // Simulate receiving a response after 2 seconds
    setTimeout(() => {
        const response = {
            id: Date.now(),
            text: 'Thank you for your message. We will get back to you soon!',
            type: 'received',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        app.messages.push(response);
        saveDataToStorage();
        displayMessages();
    }, 2000);
}

function displayMessages() {
    const list = document.getElementById('messagesList');
    list.innerHTML = '';

    if (app.messages.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: #999;">No messages yet.</p>';
        return;
    }

    app.messages.forEach(msg => {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${msg.type}`;
        msgDiv.innerHTML = `
            <div>${msg.text}</div>
            <small>${msg.timestamp}</small>
        `;
        list.appendChild(msgDiv);
    });

    // Auto-scroll to bottom
    list.scrollTop = list.scrollHeight;
}

// ========== CALENDAR ==========

function generateCalendar() {
    const firstDay = new Date(app.currentYear, app.currentMonth, 1);
    const lastDay = new Date(app.currentYear, app.currentMonth + 1, 0);
    const prevLastDay = new Date(app.currentYear, app.currentMonth, 0);
    const nextDays = 7 - lastDay.getDay() - 1;

    const monthYearElement = document.getElementById('monthYear');
    const calendarDaysElement = document.getElementById('calendarDays');
    
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                       'July', 'August', 'September', 'October', 'November', 'December'];
    
    monthYearElement.textContent = `${monthNames[app.currentMonth]} ${app.currentYear}`;
    calendarDaysElement.innerHTML = '';

    // Previous month days
    for (let i = prevLastDay.getDate() - firstDay.getDay() + 1; i <= prevLastDay.getDate(); i++) {
        const dayElement = createDayElement(i, 'other-month');
        calendarDaysElement.appendChild(dayElement);
    }

    // Current month days
    for (let i = 1; i <= lastDay.getDate(); i++) {
        const dayElement = createDayElement(i, 'current-month');
        const currentDate = new Date(app.currentYear, app.currentMonth, i);
        const today = new Date();
        
        if (currentDate.toDateString() === today.toDateString()) {
            dayElement.classList.add('today');
        }

        // Check for events
        const hasEvent = hasEventOnDate(currentDate);
        if (hasEvent) {
            dayElement.classList.add('has-event');
        }

        dayElement.addEventListener('click', () => displayCalendarEvents(currentDate));
        calendarDaysElement.appendChild(dayElement);
    }

    // Next month days
    for (let i = 1; i <= nextDays; i++) {
        const dayElement = createDayElement(i, 'other-month');
        calendarDaysElement.appendChild(dayElement);
    }
}

function createDayElement(day, className) {
    const dayElement = document.createElement('div');
    dayElement.className = `calendar-day ${className}`;
    dayElement.textContent = day;
    return dayElement;
}

function hasEventOnDate(date) {
    const dateStr = date.toDateString();
    
    for (let appt of app.appointments) {
        if (new Date(appt.dateTime).toDateString() === dateStr && !appt.completed) {
            return true;
        }
    }
    
    for (let med of app.medications) {
        if (isMedicationScheduledOnDate(med, date)) {
            return true;
        }
    }
    
    return false;
}

function displayCalendarEvents(date) {
    const eventsList = document.getElementById('eventsList');
    eventsList.innerHTML = '';

    const dateStr = date.toLocaleDateString();
    const dateObj = date.toDateString();

    // Find appointments on this date
    const appointments = app.appointments.filter(a => new Date(a.dateTime).toDateString() === dateObj && !a.completed);
    
    if (appointments.length > 0) {
        const heading = document.createElement('h4');
        heading.textContent = 'Appointments';
        heading.style.marginTop = '15px';
        eventsList.appendChild(heading);
        
        appointments.forEach(appt => {
            const item = document.createElement('div');
            item.className = 'list-item';
            item.innerHTML = `
                <div class="list-item-content">
                    <h3>${appt.doctor}</h3>
                    <p><strong>Time:</strong> ${new Date(appt.dateTime).toLocaleTimeString()}</p>
                    <p><strong>Reason:</strong> ${appt.reason}</p>
                </div>
            `;
            eventsList.appendChild(item);
        });
    }

    // Find medications scheduled for this date
    const medications = app.medications.filter(m => {
        return isMedicationScheduledOnDate(m, date);
    });

    if (medications.length > 0) {
        const heading = document.createElement('h4');
        heading.textContent = 'Medications';
        heading.style.marginTop = '15px';
        eventsList.appendChild(heading);
        
        medications.forEach(med => {
            const item = document.createElement('div');
            item.className = 'list-item';
            const timeRow = med.time ? `<p><strong>Time:</strong> ${med.time}</p>` : '';
            item.innerHTML = `
                <div class="list-item-content">
                    <h3>${med.name}</h3>
                    <p><strong>Schedule:</strong> ${getMedicationDaysText(med)}</p>
                    ${timeRow}
                    <p><strong>Dosage:</strong> ${med.dosage}</p>
                    <p><strong>Status:</strong> ${med.lastTaken === date.toDateString() ? 'Taken' : 'Not taken yet'}</p>
                </div>
            `;
            eventsList.appendChild(item);
        });
    }

    if (appointments.length === 0 && medications.length === 0) {
        eventsList.innerHTML = '<p style="text-align: center; color: #999;">No events on this date.</p>';
    }
}

function previousMonth() {
    app.currentMonth--;
    if (app.currentMonth < 0) {
        app.currentMonth = 11;
        app.currentYear--;
    }
    generateCalendar();
}

function nextMonth() {
    app.currentMonth++;
    if (app.currentMonth > 11) {
        app.currentMonth = 0;
        app.currentYear++;
    }
    generateCalendar();
}

// ========== PROFILE ==========

function saveProfile() {
    app.profile.name = document.getElementById('userName').value.trim();
    app.profile.email = document.getElementById('userEmail').value.trim();
    app.profile.phone = document.getElementById('userPhone').value.trim();
    app.profile.age = document.getElementById('userAge').value.trim();
    app.profile.medicalConditions = document.getElementById('medicalConditions').value.trim();

    saveDataToStorage();
    showNotification('Profile saved successfully!');
}

function loadProfile() {
    const fallbackName = app.user?.email ? deriveNameFromEmail(app.user.email) : '';
    document.getElementById('userName').value = app.profile.name || fallbackName;
    document.getElementById('userEmail').value = app.profile.email || app.user?.email || '';
    document.getElementById('userPhone').value = app.profile.phone || '';
    document.getElementById('userAge').value = app.profile.age || '';
    document.getElementById('medicalConditions').value = app.profile.medicalConditions || '';

    document.getElementById('totalMeds').textContent = app.medications.length;
    document.getElementById('totalAppts').textContent = app.appointments.length;
    document.getElementById('totalCompleted').textContent = app.history.length;
    document.getElementById('memberSince').textContent = app.profile.joinDate;
    displayCompletedAppointments();
}

// ========== NOTIFICATIONS ==========

function showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification show ${type}`;

    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

// ========== REMINDERS ==========

function checkReminders() {
    const now = new Date();
    
    app.medications.forEach(med => {
        if (!isMedicationScheduledOnDate(med, now)) {
            return;
        }
        if (!med.time) {
            return;
        }

        const [hours, minutes] = med.time.split(':');
        const medTime = new Date();
        medTime.setHours(hours, minutes, 0, 0);
        
        // Check if it's within 5 minutes of medication time and not taken today
        const timeDiff = Math.abs(medTime - now) / 60000; // Convert to minutes
        if (timeDiff < 5 && med.lastTaken !== new Date().toDateString()) {
            showNotification(`Reminder: Time to take ${med.name}!`, 'success');
        }
    });

    // Check appointments within the next hour
    app.appointments.forEach(apt => {
        const aptTime = new Date(apt.dateTime);
        const timeDiff = (aptTime - now) / 60000; // Convert to minutes
        if (timeDiff > 0 && timeDiff < 60 && !apt.completed) {
            showNotification(`Reminder: Your appointment with ${apt.doctor} is coming up!`, 'success');
        }
    });
}

// Check reminders every minute
setInterval(checkReminders, 60000);

