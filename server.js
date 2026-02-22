const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const app = express();
const port = 3000;

// Middleware to parse JSON bodies and serve static files
app.use(express.json());
// Serve static files from the current directory
app.use(express.static(__dirname));

// --- Activité 2: Setup Relational Database (SQLite) for EcoRide v6 ---
const db = new sqlite3.Database('./ecoride_v6.db', (err) => {
    if (err) console.error(err.message);
    console.log('Connected to the EcoRide database.');
});

// Create tables if they don't exist
db.serialize(() => {
    db.run("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, pseudo TEXT, email TEXT UNIQUE, password TEXT, credits INTEGER DEFAULT 20, role TEXT DEFAULT 'passenger', is_suspended INTEGER DEFAULT 0)");
    db.run("CREATE TABLE IF NOT EXISTS vehicles (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, brand TEXT, model TEXT, color TEXT, plate TEXT, date_reg TEXT, seats INTEGER, preferences TEXT)");
    db.run("CREATE TABLE IF NOT EXISTS rides (id INTEGER PRIMARY KEY AUTOINCREMENT, driver_id INTEGER, driver TEXT, start TEXT, end TEXT, date TEXT, price REAL, driver_photo TEXT, driver_rating REAL, seats INTEGER, departure_time TEXT, arrival_time TEXT, is_electric INTEGER, car_brand TEXT, car_model TEXT, preferences TEXT, status TEXT DEFAULT 'planned', vehicle_id INTEGER)");
    db.run("CREATE TABLE IF NOT EXISTS bookings (id INTEGER PRIMARY KEY AUTOINCREMENT, ride_id INTEGER, user_id INTEGER, status TEXT DEFAULT 'confirmed', review TEXT, rating REAL, review_status TEXT DEFAULT 'pending')");
    
    // Seed Admin Account (US 13)
    db.run("INSERT OR IGNORE INTO users (pseudo, email, password, role, credits) VALUES ('Admin', 'admin@ecoride.fr', 'admin123', 'admin', 0)");
});

// --- Activité 2: Data Access & Business Components for Rides ---

// GET: Retrieve all rides
app.get('/api/rides', (req, res) => {
    const sql = "SELECT * FROM rides WHERE status = 'planned' ORDER BY date DESC";
    db.all(sql, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// POST: Publish a new ride
app.post('/api/rides', (req, res) => {
    const { driver, start, end, date, price, driver_photo, driver_rating, seats, departure_time, arrival_time, is_electric, car_brand, car_model, preferences, driver_id, vehicle_id } = req.body;
    const sql = "INSERT INTO rides (driver, start, end, date, price, driver_photo, driver_rating, seats, departure_time, arrival_time, is_electric, car_brand, car_model, preferences, driver_id, vehicle_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
    db.run(sql, [driver, start, end, date, price, driver_photo, driver_rating, seats, departure_time, arrival_time, is_electric, car_brand, car_model, preferences, driver_id, vehicle_id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, ...req.body });
    });
});

// --- US 7: Account Creation ---
app.post('/api/register', (req, res) => {
    const { pseudo, email, password } = req.body;
    // Basic validation
    if (!password || password.length < 6) return res.status(400).json({ error: "Le mot de passe doit contenir au moins 6 caractères." });
    
    db.run("INSERT INTO users (pseudo, email, password, credits) VALUES (?, ?, ?, 20)", [pseudo, email, password], function(err) {
        if (err) return res.status(500).json({ error: "Email déjà utilisé ou erreur serveur." });
        res.json({ id: this.lastID, pseudo, email, credits: 20, role: 'passenger' });
    });
});

// --- Login ---
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    db.get("SELECT * FROM users WHERE email = ? AND password = ?", [email, password], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(401).json({ error: "Email ou mot de passe incorrect." });
        if (row.is_suspended) return res.status(403).json({ error: "Votre compte a été suspendu. Contactez l'administrateur." });
        res.json(row);
    });
});

// --- US 8: User Space & Vehicles ---
app.get('/api/user/:id', (req, res) => {
    const userId = req.params.id;
    db.get("SELECT * FROM users WHERE id = ?", [userId], (err, user) => {
        if (err || !user) return res.status(404).json({ error: "Utilisateur introuvable" });
        
        db.all("SELECT * FROM vehicles WHERE user_id = ?", [userId], (err, vehicles) => {
            user.vehicles = vehicles || [];
            res.json(user);
        });
    });
});

app.post('/api/user/:id/vehicle', (req, res) => {
    const userId = req.params.id;
    const { brand, model, color, plate, date_reg, seats, preferences } = req.body;
    
    db.run("INSERT INTO vehicles (user_id, brand, model, color, plate, date_reg, seats, preferences) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", 
        [userId, brand, model, color, plate, date_reg, seats, preferences], 
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, id: this.lastID });
        }
    );
});

// --- US 6: Booking (Transaction) ---
app.post('/api/book', (req, res) => {
    const { rideId, userId, price } = req.body;
    
    // Check credits and seats
    db.get("SELECT credits FROM users WHERE id = ?", [userId], (err, user) => {
        if (user.credits < price) return res.status(400).json({ error: "Crédits insuffisants." });
        
        db.run("UPDATE users SET credits = credits - ? WHERE id = ?", [price, userId]);
        db.run("UPDATE rides SET seats = seats - 1 WHERE id = ? AND seats > 0", [rideId], function(err) {
            if (this.changes === 0) return res.status(400).json({ error: "Plus de places disponibles." });
            
            db.run("INSERT INTO bookings (ride_id, user_id) VALUES (?, ?)", [rideId, userId]);
            res.json({ success: true, newCredits: user.credits - price });
        });
    });
});

// --- US 10: History ---
app.get('/api/user/:id/history', (req, res) => {
    const userId = req.params.id;
    const response = { driven: [], booked: [] };

    db.all("SELECT * FROM rides WHERE driver_id = ? ORDER BY date DESC", [userId], (err, drivenRows) => {
        if (err) return res.status(500).json({ error: err.message });
        response.driven = drivenRows;

        db.all("SELECT b.*, r.start, r.end, r.date, r.price, r.driver, r.status as ride_status FROM bookings b JOIN rides r ON b.ride_id = r.id WHERE b.user_id = ? ORDER BY r.date DESC", [userId], (err, bookedRows) => {
            if (err) return res.status(500).json({ error: err.message });
            response.booked = bookedRows;
            res.json(response);
        });
    });
});

// --- US 10 & 11: Ride Actions (Cancel, Start, Complete) ---
app.post('/api/rides/:id/status', (req, res) => {
    const rideId = req.params.id;
    const { status } = req.body; // 'started', 'completed', 'cancelled'

    if (status === 'cancelled') {
        // Refund logic would go here for all passengers
        db.all("SELECT user_id FROM bookings WHERE ride_id = ?", [rideId], (err, rows) => {
            rows.forEach(row => {
                // Mock refund: In real app, look up price paid and refund
                console.log(`Sending email to passenger ${row.user_id}: Ride cancelled.`);
                // db.run("UPDATE users SET credits = credits + ? WHERE id = ?", [price, row.user_id]);
            });
        });
    }

    db.run("UPDATE rides SET status = ? WHERE id = ?", [status, rideId], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        
        if (status === 'completed') {
            // Notify passengers to validate
            console.log(`Sending email to passengers of ride ${rideId}: Please validate your ride.`);
        }
        
        res.json({ success: true });
    });
});

// --- US 10: Passenger Cancel Booking ---
app.post('/api/bookings/:id/cancel', (req, res) => {
    const bookingId = req.params.id;
    // Get booking details to refund and update seats
    db.get("SELECT b.ride_id, r.price, b.user_id FROM bookings b JOIN rides r ON b.ride_id = r.id WHERE b.id = ?", [bookingId], (err, row) => {
        if (!row) return res.status(404).json({ error: "Booking not found" });

        db.serialize(() => {
            db.run("UPDATE bookings SET status = 'cancelled' WHERE id = ?", [bookingId]);
            db.run("UPDATE rides SET seats = seats + 1 WHERE id = ?", [row.ride_id]);
            db.run("UPDATE users SET credits = credits + ? WHERE id = ?", [row.price, row.user_id]); // Full refund
        });
        res.json({ success: true });
    });
});

// --- US 11: Validate Ride (Passenger) ---
app.post('/api/bookings/:id/validate', (req, res) => {
    const bookingId = req.params.id;
    const { status, rating, review } = req.body; // status: 'validated' or 'disputed'

    db.get("SELECT b.ride_id, r.driver_id, r.price FROM bookings b JOIN rides r ON b.ride_id = r.id WHERE b.id = ?", [bookingId], (err, row) => {
        if (!row) return res.status(404).json({ error: "Booking not found" });

        db.run("UPDATE bookings SET status = ?, rating = ?, review = ? WHERE id = ?", [status, rating, review, bookingId], (err) => {
            if (err) return res.status(500).json({ error: err.message });

            if (status === 'validated') {
                // Transfer credits to driver (Price - 2 commission)
                const earnings = Math.max(0, row.price - 2);
                db.run("UPDATE users SET credits = credits + ? WHERE id = ?", [earnings, row.driver_id]);
                res.json({ success: true, message: "Trajet validé. Crédits transférés au chauffeur." });
            } else {
                // Dispute
                console.log("Dispute raised. Employee will contact driver.");
                res.json({ success: true, message: "Réclamation envoyée. Un agent va vous contacter." });
            }
        });
    });
});

// --- US 12: Employee Space ---

// GET: Pending reviews
app.get('/api/employee/reviews', (req, res) => {
    db.all("SELECT b.id, b.review, b.rating, u.pseudo as author FROM bookings b JOIN users u ON b.user_id = u.id WHERE b.review IS NOT NULL AND b.review_status = 'pending'", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// POST: Validate or Refuse review
app.post('/api/employee/reviews/:id', (req, res) => {
    const { status } = req.body; // 'validated' or 'refused'
    db.run("UPDATE bookings SET review_status = ? WHERE id = ?", [status, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// GET: Incidents (Disputed rides)
app.get('/api/employee/incidents', (req, res) => {
    const sql = `SELECT b.id, r.start, r.end, r.date, 
                        u_pass.pseudo as passenger, u_pass.email as passenger_email, 
                        u_driver.pseudo as driver, u_driver.email as driver_email 
                 FROM bookings b 
                 JOIN users u_pass ON b.user_id = u_pass.id 
                 JOIN rides r ON b.ride_id = r.id 
                 JOIN users u_driver ON r.driver_id = u_driver.id 
                 WHERE b.status = 'disputed'`;
    db.all(sql, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// --- US 13: Admin Space ---

// POST: Create Employee
app.post('/api/admin/employees', (req, res) => {
    const { pseudo, email, password } = req.body;
    db.run("INSERT INTO users (pseudo, email, password, role, credits) VALUES (?, ?, ?, 'employee', 0)", [pseudo, email, password], function(err) {
        if (err) return res.status(500).json({ error: "Erreur création employé (email unique ?)" });
        res.json({ success: true });
    });
});

// GET: Stats (Graphs)
app.get('/api/admin/stats', (req, res) => {
    // Rides per day
    db.all("SELECT date, COUNT(*) as count FROM rides GROUP BY date ORDER BY date LIMIT 30", [], (err, ridesPerDay) => {
        // Total credits (2 per ride created)
        db.get("SELECT COUNT(*) * 2 as total FROM rides", [], (err, totalRow) => {
            res.json({
                ridesPerDay,
                creditsPerDay: ridesPerDay.map(r => ({ date: r.date, credits: r.count * 2 })),
                totalCredits: totalRow.total
            });
        });
    });
});

// POST: Suspend User
app.post('/api/admin/users/:id/suspend', (req, res) => {
    db.run("UPDATE users SET is_suspended = NOT is_suspended WHERE id = ?", [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// GET: All Users (for management)
app.get('/api/admin/users', (req, res) => {
    db.all("SELECT id, pseudo, email, role, is_suspended FROM users WHERE role != 'admin'", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Start the server
app.listen(port, () => {
    console.log(`EcoRide Server running at http://localhost:${port}`);
});