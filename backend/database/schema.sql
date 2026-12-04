-- CareConnect schema (MySQL 8 or MariaDB 10.5+)
-- Run with: npm run db:setup  (creates the database, tables and demo data)

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('member','admin') NOT NULL DEFAULT 'member',
  phone VARCHAR(40) NULL,
  email_verified_at DATETIME NULL,
  deleted_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  slug VARCHAR(80) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS donation_drives (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  description TEXT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status ENUM('Planned','Active','Closed') NOT NULL DEFAULT 'Planned',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- A "need" is something the charity is asking donors for (the equivalent of a product)
CREATE TABLE IF NOT EXISTS needs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  drive_id INT NULL,
  category_id INT NULL,
  item_name VARCHAR(150) NOT NULL,
  description TEXT NULL,
  unit VARCHAR(30) NOT NULL DEFAULT 'pcs',
  quantity_needed INT NOT NULL,
  priority ENUM('Low','Medium','High','Urgent') NOT NULL DEFAULT 'Medium',
  image_url VARCHAR(500) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_needs_drive FOREIGN KEY (drive_id) REFERENCES donation_drives(id) ON DELETE SET NULL,
  CONSTRAINT fk_needs_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Donation pledge lifecycle: Pending > Approved > Received > Distributed
-- (side exits: Declined from Pending, Cancelled from Pending or Approved)
CREATE TABLE IF NOT EXISTS pledges (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  status ENUM('Pending','Approved','Received','Distributed','Declined','Cancelled') NOT NULL DEFAULT 'Pending',
  delivery_method ENUM('Drop-off','Pickup') NOT NULL DEFAULT 'Drop-off',
  scheduled_date DATE NULL,
  pickup_address VARCHAR(255) NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_pledges_status (status),
  INDEX idx_pledges_user (user_id),
  CONSTRAINT fk_pledges_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pledge_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pledge_id INT NOT NULL,
  need_id INT NOT NULL,
  quantity INT NOT NULL,
  quantity_received INT NOT NULL DEFAULT 0,
  quantity_distributed INT NOT NULL DEFAULT 0,
  INDEX idx_pledge_items_need (need_id),
  CONSTRAINT fk_pledge_items_pledge FOREIGN KEY (pledge_id) REFERENCES pledges(id) ON DELETE CASCADE,
  CONSTRAINT fk_pledge_items_need FOREIGN KEY (need_id) REFERENCES needs(id)
) ENGINE=InnoDB;

-- Audit trail: one row per status change of a pledge
CREATE TABLE IF NOT EXISTS pledge_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pledge_id INT NOT NULL,
  status VARCHAR(30) NOT NULL,
  note VARCHAR(500) NULL,
  actor_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pledge_events_pledge FOREIGN KEY (pledge_id) REFERENCES pledges(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inventory_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  need_id INT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  category_id INT NULL,
  unit VARCHAR(30) NOT NULL DEFAULT 'pcs',
  quantity_on_hand INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_inventory_need FOREIGN KEY (need_id) REFERENCES needs(id) ON DELETE SET NULL,
  CONSTRAINT fk_inventory_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inventory_movements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  inventory_item_id INT NOT NULL,
  pledge_id INT NULL,
  type ENUM('IN','OUT') NOT NULL,
  quantity INT NOT NULL,
  note VARCHAR(255) NULL,
  created_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_movements_item (inventory_item_id),
  CONSTRAINT fk_movements_item FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS volunteer_applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  phone VARCHAR(40) NOT NULL,
  availability TEXT NOT NULL,
  skills VARCHAR(255) NULL,
  motivation TEXT NOT NULL,
  agreed_code_of_conduct TINYINT(1) NOT NULL DEFAULT 0,
  code_version VARCHAR(20) NOT NULL DEFAULT '1.0',
  agreed_at DATETIME NULL,
  status ENUM('Pending','Approved','Rejected') NOT NULL DEFAULT 'Pending',
  admin_note VARCHAR(500) NULL,
  reviewed_by INT NULL,
  reviewed_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_applications_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- Shift lifecycle: Scheduled > Completed (or Cancelled)
CREATE TABLE IF NOT EXISTS shifts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  drive_id INT NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT NULL,
  location VARCHAR(190) NOT NULL,
  shift_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  capacity INT NOT NULL DEFAULT 10,
  status ENUM('Scheduled','Completed','Cancelled') NOT NULL DEFAULT 'Scheduled',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_shifts_date (shift_date),
  CONSTRAINT fk_shifts_drive FOREIGN KEY (drive_id) REFERENCES donation_drives(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Signup lifecycle: Signed Up > Attended or No Show (or Cancelled)
CREATE TABLE IF NOT EXISTS shift_signups (
  id INT AUTO_INCREMENT PRIMARY KEY,
  shift_id INT NOT NULL,
  user_id INT NOT NULL,
  status ENUM('Signed Up','Attended','No Show','Cancelled') NOT NULL DEFAULT 'Signed Up',
  checked_in_at DATETIME NULL,
  hours DECIMAL(4,2) NULL,
  reminder_sent_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_signup (shift_id, user_id),
  CONSTRAINT fk_signups_shift FOREIGN KEY (shift_id) REFERENCES shifts(id) ON DELETE CASCADE,
  CONSTRAINT fk_signups_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- Every email the system tries to send (Sent, Failed, or Logged when SMTP is not configured)
CREATE TABLE IF NOT EXISTS email_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  to_email VARCHAR(190) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  kind VARCHAR(40) NULL,
  status ENUM('Sent','Failed','Logged') NOT NULL,
  error VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_email_log_created (created_at)
) ENGINE=InnoDB;

-- One-time links for resetting a forgotten password. Only a hash of the token is stored.
CREATE TABLE IF NOT EXISTS password_resets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_reset_token (token_hash),
  INDEX idx_reset_user (user_id),
  CONSTRAINT fk_resets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;


-- One-time links that prove a new account owns its email address. Only a hash of the token is stored.
CREATE TABLE IF NOT EXISTS email_verifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_verification_token (token_hash),
  INDEX idx_verification_user (user_id),
  CONSTRAINT fk_verifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;