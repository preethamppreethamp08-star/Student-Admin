# EduConnect Java Spring Boot Backend

This directory contains the Java 17 + Spring Boot 3 REST API backend and MySQL 8 schema for the **EduConnect** College Learning Management System.

## Prerequisites
- **Java 17 or 21** (JDK)
- **Apache Maven 3.9+**
- **MySQL Server 8.0+**

## 1. Database & Environment Configuration
1. Start MySQL 8 and create the `educonnect_db` schema (Hibernate `ddl-auto=update` also keeps tables synchronized on boot):
   ```bash
   mysql -u root -p < backend/database/schema.sql
   ```
2. Set the required environment variables in your terminal before launching Spring Boot:

   **Windows PowerShell:**
   ```powershell
   $env:MYSQL_USER="root"
   $env:MYSQL_PASSWORD="your_mysql_password"
   $env:EDUCONNECT_JWT_SECRET="replace-with-a-long-random-256-bit-secret-key-for-jwt"
   $env:EDUCONNECT_ADMIN_SETUP_KEY="replace-with-a-one-time-admin-setup-key"
   $env:EDUCONNECT_UPLOAD_DIR="./uploads"
   ```

   **macOS / Linux:**
   ```bash
   export MYSQL_USER=root
   export MYSQL_PASSWORD=your_mysql_password
   export EDUCONNECT_JWT_SECRET=replace-with-a-long-random-256-bit-secret-key-for-jwt
   export EDUCONNECT_ADMIN_SETUP_KEY=replace-with-a-one-time-admin-setup-key
   export EDUCONNECT_UPLOAD_DIR=./uploads
   ```

## 2. Start the Spring Boot Server
```bash
cd backend
mvn spring-boot:run
```
The Spring Boot REST API starts on `http://localhost:8080`. Uploaded files (study materials, assignment prompts, and student submissions) are saved locally outside the public frontend folder in `EDUCONNECT_UPLOAD_DIR` (`./uploads` inside `backend/`).

## 3. Admin Account Registration
Administrators can register directly through the **Register as Admin** option on the **Admin Login** page (`POST /api/auth/register/admin`):
1. Start the Spring Boot backend (`http://localhost:8080`) and the React frontend (`npm run dev:local` on `http://localhost:5173`).
2. Click **Admin Login** on the EduConnect landing page, then click **Register as Admin**.
3. Enter **Full Name**, **Admin Email**, **Employee / Admin ID**, **Department**, **Password**, and **Confirm Password**.
4. Spring Boot hashes the password with BCrypt, enforces `Role.ADMIN` on the server, validates unique email and Employee/Admin ID in MySQL, and redirects back to **Admin Login** so the new Admin can sign in.

### Optional: Startup Environment Variables
Before first boot, you may also set `EDUCONNECT_INIT_ADMIN_EMAIL` and `EDUCONNECT_INIT_ADMIN_PASSWORD` (and optionally `EDUCONNECT_INIT_ADMIN_NAME`). `DataInitializer` hashes the password with BCrypt and saves the initial Admin only if no Admin exists in MySQL.

## 4. Connecting the React Frontend
The frontend defaults to `http://localhost:8080/api` (or reads `VITE_API_BASE_URL` from `.env`). CORS is configured for `http://localhost:5173` and `http://localhost:3000`.
