-- Initialize database schema and stored procedures (UUID for users.id)
CREATE DATABASE IF NOT EXISTS test_be_db;
USE test_be_db;

CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) NOT NULL PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  phone VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  INDEX idx_email (email),
  INDEX idx_deleted_at (deleted_at)
);

CREATE TABLE IF NOT EXISTS addresses (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  street VARCHAR(255),
  city VARCHAR(100),
  postal_code VARCHAR(20),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id)
);

CREATE TABLE IF NOT EXISTS roles (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS user_roles (
  user_id CHAR(36) NOT NULL,
  role_id BIGINT NOT NULL,
  PRIMARY KEY (user_id, role_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
);

-- Stored procedures
DROP PROCEDURE IF EXISTS sp_create_user;
DELIMITER $$
CREATE PROCEDURE sp_create_user(
  IN p_full_name VARCHAR(150),
  IN p_email VARCHAR(100),
  IN p_phone VARCHAR(20)
)
BEGIN
  DECLARE v_id CHAR(36);
  SET v_id = UUID();
  INSERT INTO users (id, full_name, email, phone) VALUES (v_id, p_full_name, p_email, p_phone);
  SELECT v_id AS id;
END$$

DROP PROCEDURE IF EXISTS sp_get_user;
CREATE PROCEDURE sp_get_user(
  IN p_id CHAR(36)
)
BEGIN
  SELECT id, full_name, email, phone, created_at, updated_at, deleted_at FROM users WHERE id = p_id AND deleted_at IS NULL;
END$$

DROP PROCEDURE IF EXISTS sp_update_user;
CREATE PROCEDURE sp_update_user(
  IN p_id CHAR(36),
  IN p_full_name VARCHAR(150),
  IN p_email VARCHAR(100),
  IN p_phone VARCHAR(20)
)
BEGIN
  UPDATE users SET full_name = p_full_name, email = p_email, phone = p_phone WHERE id = p_id AND deleted_at IS NULL;
  SELECT ROW_COUNT() AS affected_rows;
END$$

DROP PROCEDURE IF EXISTS sp_soft_delete_user;
CREATE PROCEDURE sp_soft_delete_user(
  IN p_id CHAR(36)
)
BEGIN
  UPDATE users SET deleted_at = NOW() WHERE id = p_id AND deleted_at IS NULL;
  SELECT ROW_COUNT() AS affected_rows;
END$$

DROP PROCEDURE IF EXISTS sp_list_users;
CREATE PROCEDURE sp_list_users(
  IN p_offset INT,
  IN p_limit INT
)
BEGIN
  SELECT id, full_name, email FROM users WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT p_limit OFFSET p_offset;
END$$

DROP PROCEDURE IF EXISTS sp_get_address_by_user;
CREATE PROCEDURE sp_get_address_by_user(
  IN p_user_id CHAR(36)
)
BEGIN
  SELECT street, city, postal_code FROM addresses WHERE user_id = p_user_id LIMIT 1;
END$$

DROP PROCEDURE IF EXISTS sp_get_roles_by_user;
CREATE PROCEDURE sp_get_roles_by_user(
  IN p_user_id CHAR(36)
)
BEGIN
  SELECT r.name FROM roles r JOIN user_roles ur ON r.id = ur.role_id WHERE ur.user_id = p_user_id;
END$$

DROP PROCEDURE IF EXISTS sp_add_address;
CREATE PROCEDURE sp_add_address(
  IN p_user_id CHAR(36),
  IN p_street VARCHAR(255),
  IN p_city VARCHAR(100),
  IN p_postal_code VARCHAR(20)
)
BEGIN
  -- Delete existing address first (1:1 relationship)
  DELETE FROM addresses WHERE user_id = p_user_id;
  
  -- Insert new address
  INSERT INTO addresses (user_id, street, city, postal_code)
  VALUES (p_user_id, p_street, p_city, p_postal_code);
  
  SELECT ROW_COUNT() AS affected_rows;
END$$

DROP PROCEDURE IF EXISTS sp_add_user_role;
CREATE PROCEDURE sp_add_user_role(
  IN p_user_id CHAR(36),
  IN p_role_name VARCHAR(50)
)
BEGIN
  DECLARE v_role_id BIGINT;
  
  -- Get role ID
  SELECT id INTO v_role_id FROM roles WHERE name = p_role_name LIMIT 1;
  
  IF v_role_id IS NOT NULL THEN
    -- Insert if not exists
    INSERT IGNORE INTO user_roles (user_id, role_id)
    VALUES (p_user_id, v_role_id);
    
    SELECT ROW_COUNT() AS affected_rows;
  ELSE
    SELECT 0 AS affected_rows;
  END IF;
END$$

DELIMITER ;

-- Insert sample roles for testing
INSERT INTO roles (name) VALUES ('admin'), ('editor'), ('viewer') ON DUPLICATE KEY UPDATE name=name;

-- Insert sample users for testing (will be created via stored procedure in actual usage)
-- Uncomment below lines if you want sample data
-- SET @user_id1 = UUID();
-- INSERT INTO users (id, full_name, email, phone) VALUES (@user_id1, 'John Doe', 'john@example.com', '081234567890');
-- INSERT INTO addresses (user_id, street, city, postal_code) VALUES (@user_id1, 'Jl. Sudirman No. 1', 'Jakarta', '10110');
-- INSERT INTO user_roles (user_id, role_id) VALUES (@user_id1, 1), (@user_id1, 2);

