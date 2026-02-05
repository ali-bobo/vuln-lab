-- VULN-LAB Database Initialization

USE vulnlab;

-- Users table for SQLi and IDOR demos
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(100),
    role ENUM('user', 'admin') DEFAULT 'user',
    secret_note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Comments table for XSS demo
CREATE TABLE IF NOT EXISTS comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert demo users
INSERT INTO users (username, password, email, role, secret_note) VALUES
('admin', 'admin123', 'admin@vulnlab.local', 'admin', 'FLAG{admin_secret_note_12345}'),
('alice', 'alice456', 'alice@vulnlab.local', 'user', 'My secret: I love cats'),
('bob', 'bob789', 'bob@vulnlab.local', 'user', 'My secret: Bank PIN is 1234'),
('charlie', 'charlie000', 'charlie@vulnlab.local', 'user', 'My secret: WiFi password is qwerty');

-- Insert demo comments
INSERT INTO comments (username, content) VALUES
('admin', 'Welcome to VULN-LAB! This is a security training platform.'),
('alice', 'Hello everyone! Excited to learn about web security.'),
('bob', 'Great platform for practicing!');
