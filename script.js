const ridesList = document.getElementById('ridesList');
const publishForm = document.getElementById('publishForm');
const searchBtn = document.getElementById('searchBtn');
const searchStart = document.getElementById('searchStart');
const searchEnd = document.getElementById('searchEnd');
const searchDate = document.getElementById('searchDate');
const filtersSection = document.getElementById('filters');
const modal = document.getElementById('rideModal');
const modalBody = document.getElementById('modalBody');
const closeModal = document.querySelector('.close-modal');

// Auth & Profile Elements
const authModal = document.getElementById('authModal');
const closeAuth = document.querySelector('.close-auth');
const navLogin = document.getElementById('navLogin');
const navProfile = document.getElementById('navProfile');
const navEmployee = document.getElementById('navEmployee');
const navAdmin = document.getElementById('navAdmin');
const profileSection = document.getElementById('profile');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const tabLogin = document.getElementById('tabLogin');
const tabRegister = document.getElementById('tabRegister');
const logoutBtn = document.getElementById('logoutBtn');
const logoutBtnEmp = document.getElementById('logoutBtnEmp');
const logoutBtnAdmin = document.getElementById('logoutBtnAdmin');
const employeeSpace = document.getElementById('employeeSpace');
const adminSpace = document.getElementById('adminSpace');

// Profile Form Elements
const vehicleForm = document.getElementById('vehicleForm');
const roleRadios = document.getElementsByName('role');
const driverForm = document.getElementById('driverForm');
const rideVehicleSelect = document.getElementById('rideVehicle');

// Filter Inputs
const filterEco = document.getElementById('filterEco');
const filterPrice = document.getElementById('filterPrice');
const filterDuration = document.getElementById('filterDuration');
const filterRating = document.getElementById('filterRating');

// Store rides globally to filter them easily
let allRides = [];
let currentSearchResults = [];
let currentUser = null; // State for logged in user

// Function to load rides from the Back-end
async function loadRides() {
    try {
        const response = await fetch('/api/rides');
        allRides = await response.json();
        
        // US 3: Par défaut, aucun covoiturage est visible. We do not render here.
    } catch (error) {
        console.error('Error loading rides:', error);
    }
}

// Helper: Calculate duration in minutes
function getDurationInMinutes(start, end) {
    const [startH, startM] = start.split(':').map(Number);
    const [endH, endM] = end.split(':').map(Number);
    let duration = (endH * 60 + endM) - (startH * 60 + startM);
    if (duration < 0) duration += 24 * 60; // Handle overnight
    return duration;
}

// Helper: Format duration for display
function formatDuration(minutes) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}h${m > 0 ? m : '00'}`;
}

// Function to display rides
function renderRides(rides, message = null) {
    ridesList.innerHTML = '';
    
    if (message) {
        const msgDiv = document.createElement('div');
        msgDiv.className = 'search-message';
        msgDiv.textContent = message;
        ridesList.appendChild(msgDiv);
    }

    if (rides.length === 0) {
        if(!message) ridesList.innerHTML = '<p>Aucun trajet trouvé pour cette recherche.</p>';
        return;
    }
    
    rides.forEach(ride => {
        const isEco = ride.is_electric ? '<span class="badge-eco">🌿 Écologique</span>' : '';
        const photoUrl = ride.driver_photo || 'https://placehold.co/50';
        const duration = getDurationInMinutes(ride.departure_time, ride.arrival_time);
        
        const card = document.createElement('div');
        card.className = 'ride-card';
        card.innerHTML = `
            <div class="card-header">
                <div class="driver-info">
                    <img src="${photoUrl}" alt="${ride.driver}" class="driver-img">
                    <div>
                        <strong>${ride.driver}</strong> <br>
                        ⭐ ${ride.driver_rating || 'N/A'}
                    </div>
                </div>
                <div class="ride-price">${ride.price} €</div>
            </div>
            <div class="ride-route">${ride.start} ➝ ${ride.end}</div>
            <div class="ride-details">
                📅 ${ride.date} | 🕒 ${ride.departure_time} - ${ride.arrival_time} (${formatDuration(duration)})<br>
                ��💺 Places restantes: <strong>${ride.seats}</strong>
            </div>
            <div class="card-footer">
                ${isEco}
                <button class="btn-detail" onclick="openRideDetail(${ride.id})">Détail</button>
            </div>
        `;
        ridesList.appendChild(card);
    });
}

// US 5: Open Ride Detail Modal
window.openRideDetail = function(rideId) {
    const ride = allRides.find(r => r.id === rideId);
    if (!ride) return;

    const photoUrl = ride.driver_photo || 'https://placehold.co/80';
    const isEco = ride.is_electric ? 'Oui (Véhicule Électrique ⚡)' : 'Non (Véhicule Thermique ⛽)';
    
    // US 6: Participate Button Logic
    const canBook = ride.seats > 0;
    const btnText = canBook ? `Participer (${ride.price} €)` : 'Complet';
    const btnDisabled = canBook ? '' : 'disabled';
    const btnStyle = canBook ? 'background-color: #27ae60; color: white;' : 'background-color: #ccc;';

    // Mock reviews for US 5
    const reviews = [
        "Super conducteur, très sympa !",
        "Trajet agréable et ponctuel.",
        "Conduite prudente, je recommande."
    ];

    modalBody.innerHTML = `
        <div style="text-align: center; margin-bottom: 20px;">
            <img src="${photoUrl}" alt="${ride.driver}" style="width: 80px; height: 80px; border-radius: 50%; object-fit: cover;">
            <h2>${ride.driver}</h2>
            <p>⭐ ${ride.driver_rating || 'N/A'} / 5</p>
        </div>
        <div style="display: grid; gap: 10px;">
            <h3>Détails du voyage</h3>
            <p><strong>🚗 Véhicule :</strong> ${ride.car_brand || 'Non spécifié'} ${ride.car_model || ''}</p>
            <p><strong>⚡ Énergie :</strong> ${isEco}</p>
            <p><strong>💬 Préférences :</strong> ${ride.preferences || 'Aucune préférence spécifiée'}</p>
            <hr>
            <h3>Avis sur le conducteur</h3>
            <ul style="list-style: none; padding: 0;">
                ${reviews.map(r => `<li style="background:#f9f9f9; padding:8px; margin-bottom:5px; border-radius:4px;">" ${r} "</li>`).join('')}
            </ul>
            <hr>
            <button onclick="participateInRide(${ride.id}, ${ride.price})" style="width:100%; padding:15px; border:none; border-radius:6px; font-size:1.1rem; cursor:pointer; ${btnStyle}" ${btnDisabled}>
                ${btnText}
            </button>
        </div>
    `;
    modal.style.display = "block";
}

// US 6: Participate Logic
window.participateInRide = async function(rideId, price) {
    if (!currentUser) {
        alert("Vous devez être connecté pour participer.");
        modal.style.display = "none";
        authModal.style.display = "block";
        return;
    }

    if (currentUser.credits < price) {
        alert(`Crédits insuffisants. Vous avez ${currentUser.credits} crédits, le trajet coûte ${price} €.`);
        return;
    }

    // Double confirmation
    if (confirm(`Confirmer la réservation pour ${price} crédits ?\nIl vous restera ${currentUser.credits - price} crédits.`)) {
        try {
            const response = await fetch('/api/book', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rideId, userId: currentUser.id, price })
            });
            
            const result = await response.json();
            if (response.ok) {
                currentUser.credits = result.newCredits;
                updateProfileUI();
                alert("Réservation confirmée ! Bon voyage.");
                modal.style.display = "none";
                loadRides(); // Refresh seats
            } else {
                alert("Erreur: " + result.error);
            }
        } catch (error) {
            console.error(error);
        }
    }
}

// Close Modal Logic
closeModal.onclick = () => modal.style.display = "none";
closeAuth.onclick = () => authModal.style.display = "none";
window.onclick = (event) => {
    if (event.target == modal) modal.style.display = "none";
    if (event.target == authModal) authModal.style.display = "none";
}

// --- Auth Logic (US 7) ---
navLogin.onclick = () => authModal.style.display = "block";

tabLogin.onclick = (e) => {
    e.preventDefault();
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
};

tabRegister.onclick = (e) => {
    e.preventDefault();
    loginForm.style.display = 'none';
    registerForm.style.display = 'block';
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
};

registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pseudo = document.getElementById('regPseudo').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPass').value;

    const res = await fetch('/api/register', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ pseudo, email, password })
    });
    const data = await res.json();
    if(res.ok) {
        loginUser(data);
        authModal.style.display = 'none';
        alert("Compte créé avec succès ! Vous avez 20 crédits.");
    } else {
        alert(data.error);
    }
});

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPass').value;

    const res = await fetch('/api/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if(res.ok) {
        loginUser(data);
        authModal.style.display = 'none';
    } else {
        alert(data.error);
    }
});

function loginUser(user) {
    currentUser = user;
    navLogin.style.display = 'none';
    
    if (user.role === 'admin') {
        navAdmin.style.display = 'inline-block';
        loadAdminDashboard();
        adminSpace.style.display = 'block';
        window.scrollTo(0, adminSpace.offsetTop);
    } else if (user.role === 'employee') {
        navEmployee.style.display = 'inline-block';
        loadEmployeeDashboard();
        employeeSpace.style.display = 'block';
        window.scrollTo(0, employeeSpace.offsetTop);
    } else {
        navProfile.style.display = 'inline-block';
        updateProfileUI();
        loadUserVehiclesForPublish(); // US 9
        loadHistory(); // US 10
    }
}

function logout() {
    currentUser = null;
    navLogin.style.display = 'inline-block';
    navProfile.style.display = 'none';
    navEmployee.style.display = 'none';
    navAdmin.style.display = 'none';
    profileSection.style.display = 'none';
    employeeSpace.style.display = 'none';
    adminSpace.style.display = 'none';
    alert("Déconnecté.");
}

logoutBtn.onclick = logout;
logoutBtnEmp.onclick = logout;
logoutBtnAdmin.onclick = logout;

// --- Profile Logic (US 8) ---
navProfile.onclick = () => {
    profileSection.style.display = 'block';
    window.scrollTo(0, profileSection.offsetTop);
};

navEmployee.onclick = () => {
    employeeSpace.style.display = 'block';
    window.scrollTo(0, employeeSpace.offsetTop);
};

navAdmin.onclick = () => {
    adminSpace.style.display = 'block';
    window.scrollTo(0, adminSpace.offsetTop);
};

function updateProfileUI() {
    if(!currentUser) return;
    document.getElementById('profileName').textContent = currentUser.pseudo;
    document.getElementById('profileCredits').textContent = currentUser.credits;
    loadHistory(); // Refresh history on UI update
}

roleRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
        if(e.target.value === 'driver') {
            driverForm.style.display = 'block';
        } else {
            driverForm.style.display = 'none';
        }
    });
});

vehicleForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if(!currentUser) return;

    const vehicleData = {
        brand: document.getElementById('vBrand').value,
        model: document.getElementById('vModel').value,
        color: document.getElementById('vColor').value,
        plate: document.getElementById('vPlate').value,
        date_reg: document.getElementById('vDate').value,
        seats: document.getElementById('vSeats').value,
        preferences: document.getElementById('vPrefs').value
    };

    const res = await fetch(`/api/user/${currentUser.id}/vehicle`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(vehicleData)
    });

    if(res.ok) {
        alert("Véhicule ajouté !");
        vehicleForm.reset();
        loadUserVehiclesForPublish();
    }
});

// US 9: Load vehicles into publish dropdown
async function loadUserVehiclesForPublish() {
    if(!currentUser) return;
    try {
        const res = await fetch(`/api/user/${currentUser.id}`);
        const user = await res.json();
        rideVehicleSelect.innerHTML = '<option value="">Sélectionner un véhicule</option>';
        if(user.vehicles) {
            user.vehicles.forEach(v => {
                const opt = document.createElement('option');
                opt.value = v.id;
                opt.textContent = `${v.brand} ${v.model} (${v.plate})`;
                rideVehicleSelect.appendChild(opt);
            });
        }
    } catch(e) { console.error(e); }
}

// US 10 & 11: History Logic
async function loadHistory() {
    if(!currentUser) return;
    const historyList = document.getElementById('historyList');
    historyList.innerHTML = '<p>Chargement...</p>';

    try {
        const res = await fetch(`/api/user/${currentUser.id}/history`);
        const data = await res.json();
        historyList.innerHTML = '';

        // Render Driven Rides
        if(data.driven.length > 0) {
            historyList.innerHTML += '<h4>Trajets conduits</h4>';
            data.driven.forEach(ride => {
                let actionBtns = '';
                if(ride.status === 'planned') {
                    actionBtns = `
                        <button onclick="updateRideStatus(${ride.id}, 'started')" style="background:#27ae60; color:white; padding:5px 10px; border:none; border-radius:4px; cursor:pointer;">Démarrer</button>
                        <button onclick="updateRideStatus(${ride.id}, 'cancelled')" style="background:#e74c3c; color:white; padding:5px 10px; border:none; border-radius:4px; cursor:pointer;">Annuler</button>
                    `;
                } else if (ride.status === 'started') {
                    actionBtns = `<button onclick="updateRideStatus(${ride.id}, 'completed')" style="background:#2980b9; color:white; padding:5px 10px; border:none; border-radius:4px; cursor:pointer;">Arrivée à destination</button>`;
                } else {
                    actionBtns = `<span style="color:#7f8c8d; font-weight:bold;">${ride.status === 'completed' ? 'Terminé' : 'Annulé'}</span>`;
                }

                const div = document.createElement('div');
                div.className = 'ride-card';
                div.innerHTML = `
                    <div><strong>${ride.start} ➝ ${ride.end}</strong></div>
                    <div>📅 ${ride.date} | Statut: <strong>${ride.status}</strong></div>
                    <div style="margin-top:10px;">${actionBtns}</div>
                `;
                historyList.appendChild(div);
            });
        }

        // Render Booked Rides
        if(data.booked.length > 0) {
            historyList.innerHTML += '<h4 style="margin-top:20px;">Trajets réservés</h4>';
            data.booked.forEach(booking => {
                let actionBtns = '';
                if(booking.status === 'confirmed' && booking.ride_status === 'planned') {
                    actionBtns = `<button onclick="cancelBooking(${booking.id})" style="background:#e74c3c; color:white; padding:5px 10px; border:none; border-radius:4px; cursor:pointer;">Annuler réservation</button>`;
                } else if (booking.ride_status === 'completed' && booking.status === 'confirmed') {
                    actionBtns = `
                        <button onclick="validateRide(${booking.id}, 'validated')" style="background:#27ae60; color:white; padding:5px 10px; border:none; border-radius:4px; cursor:pointer;">Tout s'est bien passé</button>
                        <button onclick="validateRide(${booking.id}, 'disputed')" style="background:#f39c12; color:white; padding:5px 10px; border:none; border-radius:4px; cursor:pointer;">Problème</button>
                    `;
                } else {
                    actionBtns = `<span style="color:#7f8c8d;">${booking.status}</span>`;
                }

                const div = document.createElement('div');
                div.className = 'ride-card';
                div.innerHTML = `
                    <div><strong>${booking.start} ➝ ${booking.end}</strong></div>
                    <div>Chauffeur: ${booking.driver} | Prix: ${booking.price}€</div>
                    <div style="margin-top:10px;">${actionBtns}</div>
                `;
                historyList.appendChild(div);
            });
        }
    } catch(e) { console.error(e); }
}

window.updateRideStatus = async (rideId, status) => {
    if(!confirm(`Changer le statut à "${status}" ?`)) return;
    await fetch(`/api/rides/${rideId}/status`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ status })
    });
    loadHistory();
};

window.cancelBooking = async (bookingId) => {
    if(!confirm("Annuler votre réservation ?")) return;
    await fetch(`/api/bookings/${bookingId}/cancel`, { method: 'POST' });
    updateProfileUI(); // Update credits
    loadHistory();
};

window.validateRide = async (bookingId, status) => {
    let review = prompt("Laissez un avis (optionnel) :");
    let rating = status === 'validated' ? prompt("Note (0-5) :", "5") : 0;
    
    await fetch(`/api/bookings/${bookingId}/validate`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ status, rating, review })
    });
    alert(status === 'validated' ? "Merci ! Le chauffeur a reçu ses crédits." : "Réclamation enregistrée.");
    loadHistory();
};

// --- US 12: Employee Logic ---
async function loadEmployeeDashboard() {
    // Load Reviews
    const resReviews = await fetch('/api/employee/reviews');
    const reviews = await resReviews.json();
    const reviewList = document.getElementById('reviewList');
    reviewList.innerHTML = reviews.length ? '' : '<p>Aucun avis à valider.</p>';
    
    reviews.forEach(r => {
        const div = document.createElement('div');
        div.className = 'review-item';
        div.innerHTML = `
            <div><strong>${r.author}</strong>: "${r.review}" (${r.rating}/5)</div>
            <div>
                <button class="action-btn" style="background:#27ae60;" onclick="handleReview(${r.id}, 'validated')">Valider</button>
                <button class="action-btn" style="background:#e74c3c;" onclick="handleReview(${r.id}, 'refused')">Refuser</button>
            </div>
        `;
        reviewList.appendChild(div);
    });

    // Load Incidents
    const resIncidents = await fetch('/api/employee/incidents');
    const incidents = await resIncidents.json();
    const incidentList = document.getElementById('incidentList');
    incidentList.innerHTML = incidents.length ? '' : '<p>Aucun incident signalé.</p>';

    incidents.forEach(i => {
        const div = document.createElement('div');
        div.className = 'incident-item';
        div.innerHTML = `
            <div>
                <strong>Trajet:</strong> ${i.start} ➝ ${i.end} (${i.date})<br>
                <strong>Passager:</strong> ${i.passenger} (${i.passenger_email})<br>
                <strong>Chauffeur:</strong> ${i.driver} (${i.driver_email})
            </div>
        `;
        incidentList.appendChild(div);
    });
}

window.handleReview = async (id, status) => {
    await fetch(`/api/employee/reviews/${id}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ status })
    });
    loadEmployeeDashboard();
};

// --- US 13: Admin Logic ---
async function loadAdminDashboard() {
    // Load Stats
    const resStats = await fetch('/api/admin/stats');
    const stats = await resStats.json();
    document.getElementById('totalCreditsDisplay').textContent = stats.totalCredits;

    // Render Chart
    const ctx = document.getElementById('ridesChart').getContext('2d');
    if(window.myChart) window.myChart.destroy(); // Destroy old chart if exists
    window.myChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: stats.ridesPerDay.map(d => d.date),
            datasets: [{
                label: 'Nombre de Covoiturages',
                data: stats.ridesPerDay.map(d => d.count),
                backgroundColor: 'rgba(46, 204, 113, 0.5)',
                borderColor: '#27ae60',
                borderWidth: 1
            }, {
                label: 'Crédits Gagnés (Plateforme)',
                data: stats.creditsPerDay.map(d => d.credits),
                backgroundColor: 'rgba(52, 152, 219, 0.5)',
                borderColor: '#2980b9',
                borderWidth: 1
            }]
        },
        options: { scales: { y: { beginAtZero: true } } }
    });

    // Load Users
    const resUsers = await fetch('/api/admin/users');
    const users = await resUsers.json();
    const userList = document.getElementById('userList');
    userList.innerHTML = '';

    users.forEach(u => {
        const btnText = u.is_suspended ? 'Réactiver' : 'Suspendre';
        const btnColor = u.is_suspended ? '#27ae60' : '#e74c3c';
        const div = document.createElement('div');
        div.className = 'user-item';
        div.innerHTML = `
            <div>${u.pseudo} (${u.email}) - Role: ${u.role}</div>
            <button class="action-btn" style="background:${btnColor};" onclick="toggleSuspend(${u.id})">${btnText}</button>
        `;
        userList.appendChild(div);
    });
}

window.toggleSuspend = async (id) => {
    await fetch(`/api/admin/users/${id}/suspend`, { method: 'POST' });
    loadAdminDashboard();
};

document.getElementById('createEmployeeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pseudo = document.getElementById('empPseudo').value;
    const email = document.getElementById('empEmail').value;
    const password = document.getElementById('empPass').value;

    await fetch('/api/admin/employees', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ pseudo, email, password })
    });
    alert("Employé créé !");
    e.target.reset();
});

// Event Listener for publishing a ride
publishForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // US 9: Get selected vehicle
    const vehicleId = document.getElementById('rideVehicle').value;
    if(!vehicleId) {
        alert("Veuillez sélectionner un véhicule.");
        return;
    }
    
    const newRide = {
        driver: document.getElementById('driverName').value,
        driver_photo: document.getElementById('driverPhoto').value,
        driver_rating: document.getElementById('driverRating').value,
        start: document.getElementById('rideStart').value,
        end: document.getElementById('rideEnd').value,
        date: document.getElementById('rideDate').value,
        departure_time: document.getElementById('rideDepTime').value,
        arrival_time: document.getElementById('rideArrTime').value,
        price: document.getElementById('ridePrice').value,
        seats: document.getElementById('rideSeats').value,
        is_electric: document.getElementById('isElectric').checked ? 1 : 0,
        car_brand: document.getElementById('carBrand').value,
        car_model: document.getElementById('carModel').value,
        preferences: document.getElementById('driverPrefs').value,
        driver_id: currentUser ? currentUser.id : null,
        vehicle_id: vehicleId
    };

    try {
        const response = await fetch('/api/rides', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newRide)
        });
        
        if(response.ok) {
            publishForm.reset();
            loadRides(); // Reload list
            alert('Trajet publié avec succès !');
        }
    } catch (error) {
        console.error('Error publishing ride:', error);
    }
});

// Search Filter Logic
searchBtn.addEventListener('click', () => {
    const startTerm = searchStart.value.toLowerCase();
    const endTerm = searchEnd.value.toLowerCase();
    const dateTerm = searchDate.value;

    if (!startTerm || !endTerm || !dateTerm) {
        alert("Veuillez remplir la ville de départ, d'arrivée et la date.");
        return;
    }

    // 1. Filter by Route and Seats > 0
    const filtered = allRides.filter(ride => {
        return ride.start.toLowerCase().includes(startTerm) &&
               ride.end.toLowerCase().includes(endTerm) &&
               ride.seats > 0;
    });

    // 2. Filter by Exact Date
    const exactMatches = filtered.filter(ride => ride.date === dateTerm);

    if (exactMatches.length > 0) {
        currentSearchResults = exactMatches;
        renderRides(currentSearchResults);
        filtersSection.style.display = 'block'; // Show filters
    } else {
        // 3. Nearest Date Logic (US 3)
        if (filtered.length > 0) {
            // Sort by date difference
            filtered.sort((a, b) => {
                const dateA = new Date(a.date);
                const dateB = new Date(b.date);
                const target = new Date(dateTerm);
                return Math.abs(dateA - target) - Math.abs(dateB - target);
            });
            // Show the closest ones (e.g., top 3)
            currentSearchResults = filtered.slice(0, 3);
            renderRides(currentSearchResults, `Aucun trajet le ${dateTerm}. Voici les trajets les plus proches :`);
            filtersSection.style.display = 'block'; // Show filters
        } else {
            currentSearchResults = [];
            renderRides([]);
            filtersSection.style.display = 'none';
        }
    }
});

// US 4: Apply Filters Logic
function applyFilters() {
    if (currentSearchResults.length === 0) return;

    const maxPrice = parseFloat(filterPrice.value) || Infinity;
    const maxDuration = parseFloat(filterDuration.value) || Infinity;
    const minRating = parseFloat(filterRating.value) || 0;
    const ecoOnly = filterEco.checked;

    const filtered = currentSearchResults.filter(ride => {
        const duration = getDurationInMinutes(ride.departure_time, ride.arrival_time);
        const matchesEco = ecoOnly ? ride.is_electric === 1 : true;
        
        return ride.price <= maxPrice &&
               duration <= maxDuration &&
               (ride.driver_rating || 0) >= minRating &&
               matchesEco;
    });

    renderRides(filtered);
}

// Attach event listeners to filters
[filterEco, filterPrice, filterDuration, filterRating].forEach(input => {
    input.addEventListener('input', applyFilters);
});

// Initial load
loadRides();