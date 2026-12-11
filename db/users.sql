-- Jay Jalaram Dashboard - User Credentials
-- ==========================================

-- Default Admin User (created via seed.ts)
-- Email: admin@jayjalaram.example.in
-- Password: admin123
-- Role: ADMIN


-- To add additional users, use the following credentials:

-- Staff User
-- Email: staff@jayjalaram.example.in
-- Password: staff123
-- Role: STAFF


-- Manager User  
-- Email: manager@jayjalaram.example.in
-- Password: manager123
-- Role: MANAGER


-- To create users manually via SQL (for testing):
-- INSERT INTO users (name, email, password, role) VALUES
-- ('Staff User', 'staff@jayjalaram.example.in', '<bcrypt_hash>', 'STAFF'),
-- ('Manager User', 'manager@jayjalaram.example.in', '<bcrypt_hash>', 'MANAGER');

-- Note: Passwords are bcrypt hashed. Use the seed.ts script or your application's
-- user creation flow to add new users with properly hashed passwords.