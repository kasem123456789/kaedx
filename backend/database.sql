-- Pet Feeder Database Setup
-- Run this SQL in your MySQL server

CREATE DATABASE IF NOT EXISTS pet_feeder CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE pet_feeder;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(100),
  email VARCHAR(100),
  role ENUM('admin', 'user') DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Feed history table
CREATE TABLE IF NOT EXISTS feed_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  amount DECIMAL(5,2) NOT NULL COMMENT 'amount in grams',
  feed_type ENUM('manual', 'scheduled') DEFAULT 'manual',
  status ENUM('success', 'failed', 'pending') DEFAULT 'success',
  note VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Schedules table
CREATE TABLE IF NOT EXISTS schedules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  label VARCHAR(100),
  cron_time VARCHAR(50) NOT NULL COMMENT 'cron expression',
  feed_time TIME NOT NULL,
  amount DECIMAL(5,2) NOT NULL,
  days_of_week VARCHAR(50) DEFAULT '1,2,3,4,5,6,7' COMMENT 'comma-separated, 1=Mon..7=Sun',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Sensor status table (latest snapshot from ESP32)
CREATE TABLE IF NOT EXISTS sensor_status (
  id INT AUTO_INCREMENT PRIMARY KEY,
  food_level INT DEFAULT 0 COMMENT 'food level percentage 0-100',
  water_level INT DEFAULT 0 COMMENT 'water level percentage 0-100',
  food_kg DECIMAL(5,3) DEFAULT 0,
  water_ml INT DEFAULT 0,
  temperature DECIMAL(4,1),
  humidity DECIMAL(4,1),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert default sensor status row
INSERT INTO sensor_status (food_level, water_level, food_kg, water_ml) VALUES (75, 60, 0.500, 300)
ON DUPLICATE KEY UPDATE id=id;

-- Insert default admin user (password: admin123)
INSERT INTO users (username, password, full_name, email, role)
VALUES ('admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Administrator', 'admin@petfeeder.com', 'admin')
ON DUPLICATE KEY UPDATE id=id;
