-- Script de création de la base de données EcoRide
-- À exécuter dans un outil SQLite ou via un script d'import

-- 1. Suppression des tables existantes (pour repartir à zéro)
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS rides;
DROP TABLE IF EXISTS vehicles;
DROP TABLE IF EXISTS users;

-- 2. Création de la table Utilisateurs
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pseudo TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL, -- En production, utiliser un hash (ex: bcrypt)
    credits INTEGER DEFAULT 20,
    role TEXT DEFAULT 'passenger', -- 'passenger', 'driver', 'employee', 'admin'
    is_suspended INTEGER DEFAULT 0
);

-- 3. Création de la table Véhicules
CREATE TABLE vehicles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    brand TEXT,
    model TEXT,
    color TEXT,
    plate TEXT,
    date_reg TEXT,
    seats INTEGER,
    preferences TEXT,
    FOREIGN KEY(user_id) REFERENCES users(id)
);

-- 4. Création de la table Trajets (Covoiturages)
CREATE TABLE rides (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    driver_id INTEGER,
    driver TEXT, -- Dénormalisation pour affichage rapide
    start TEXT,
    end TEXT,
    date TEXT,
    price REAL,
    driver_photo TEXT,
    driver_rating REAL,
    seats INTEGER,
    departure_time TEXT,
    arrival_time TEXT,
    is_electric INTEGER,
    car_brand TEXT,
    car_model TEXT,
    preferences TEXT,
    status TEXT DEFAULT 'planned', -- 'planned', 'started', 'completed', 'cancelled'
    vehicle_id INTEGER,
    FOREIGN KEY(driver_id) REFERENCES users(id),
    FOREIGN KEY(vehicle_id) REFERENCES vehicles(id)
);

-- 5. Création de la table Réservations
CREATE TABLE bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ride_id INTEGER,
    user_id INTEGER,
    status TEXT DEFAULT 'confirmed', -- 'confirmed', 'cancelled', 'validated', 'disputed'
    review TEXT,
    rating REAL,
    review_status TEXT DEFAULT 'pending', -- 'pending', 'validated', 'refused'
    FOREIGN KEY(ride_id) REFERENCES rides(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
);

-- 6. Insertion des Données de Test (Fixtures)

-- Administrateur
INSERT INTO users (pseudo, email, password, role, credits) VALUES 
('Admin', 'admin@ecoride.fr', 'admin123', 'admin', 0);

-- Employé
INSERT INTO users (pseudo, email, password, role, credits) VALUES 
('Sophie Employée', 'sophie@ecoride.fr', 'sophie123', 'employee', 0);

-- Chauffeur (José)
INSERT INTO users (pseudo, email, password, role, credits) VALUES 
('José', 'jose@ecoride.fr', 'jose123', 'driver', 50);

-- Véhicule de José
INSERT INTO vehicles (user_id, brand, model, color, plate, date_reg, seats, preferences) VALUES 
(3, 'Tesla', 'Model 3', 'Blanc', 'AB-123-CD', '2022-01-15', 4, 'Non fumeur, Pas d''animaux');

-- Trajet de José (Paris -> Lyon)
INSERT INTO rides (driver_id, driver, start, end, date, price, seats, departure_time, arrival_time, is_electric, car_brand, car_model, preferences, vehicle_id) VALUES 
(3, 'José', 'Paris', 'Lyon', '2023-12-25', 45, 3, '09:00', '13:00', 1, 'Tesla', 'Model 3', 'Non fumeur', 1);