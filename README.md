# EduConnect — College Learning Management System

EduConnect is a full-stack College Learning Management System featuring role-separated **Admin** and **Student** portals built with **React + TypeScript + Vite** and a **Java Spring Boot + Spring Security (JWT) + MySQL 8** backend with local disk document storage.

## Tech Stack
- **Frontend**: React 19, TypeScript, Tailwind CSS, Vite (`http://localhost:5173`)
- **Backend**: Java 17+, Spring Boot 3, Spring Security, Spring Data JPA, Maven (`http://localhost:8080`)
- **Database**: MySQL 8 (`educonnect_db`)
- **File Storage**: Local server directory outside the public frontend (`EDUCONNECT_UPLOAD_DIR=./uploads`)

---

## Local Setup & Execution (Windows Laptop)

### 1. Prerequisites
Install and verify these tools in **PowerShell** or **Command Prompt**:
- **Java 17 or 21 JDK** (`java -version`)
- **Apache Maven 3.9+** (`mvn -version`)
- **MySQL 8.0 Server** (`mysql --version`)
- **Node.js 20 LTS & npm** (`node -v`, `npm -v`)

### 2. Set Up MySQL Database
1. Start the **MySQL 8** Windows service (`MySQL80`).
2. Create the database and schema by running:
   ```powershell
   mysql -u root -p < backend\database\schema.sql
   ```
   *(Spring Boot JPA is also configured with `ddl-auto=update`, so creating an empty `CREATE DATABASE educonnect_db;` also works.)*

### 3. Configure Environment Variables & Start the Java Backend
Open a PowerShell terminal in the project root, set your environment variables, and start Spring Boot:

```powershell
$env:MYSQL_USER="root"
$env:MYSQL_PASSWORD="your_mysql_password"
$env:EDUCONNECT_JWT_SECRET="replace-with-a-random-secret-key-at-least-32-characters-long"
$env:EDUCONNECT_ADMIN_SETUP_KEY="replace-with-a-one-time-admin-setup-key"
$env:EDUCONNECT_UPLOAD_DIR="./uploads"

cd backend
mvn spring-boot:run
```

- The backend REST API runs on **`http://localhost:8080`**.
- Health check: `GET http://localhost:8080/api/auth/health` returns `{"status":"UP"}`.

### 4. Configure & Start the React Frontend
Open a **second** PowerShell terminal in the project root:

```powershell
npm install
copy .env.example .env
npm run dev:local
```

- The React application runs on **`http://localhost:5173`** and communicates with **`http://localhost:8080/api`** (via `VITE_API_BASE_URL` in `.env`).

---

## Admin & Student Registration
1. **Admin Registration**: Open `http://localhost:5173/Student-Admin/`, click **Admin Login**, and select **Register as Admin**. Fill in Full Name, Admin Email, Employee / Admin ID, Department, Password, and Confirm Password. Spring Boot hashes the password with BCrypt, enforces the `ADMIN` role on the server, prevents duplicate emails or Admin IDs, saves the account in MySQL, and redirects back to **Admin Login**.
2. **Student Registration**: Students register through the **Student Registration** page, which always assigns the `STUDENT` role server-side and prevents duplicate email or roll number registrations.

---

## Deploying Frontend (GitHub Pages) & Backend (Java + MySQL)
This repository includes `.github/workflows/deploy.yml` configured with Vite `base: "/Student-Admin/"` for `https://preethamppreethamp08-star.github.io/Student-Admin/`.

### 1. Deploy the MySQL 8 Database
1. Provision a hosted MySQL 8 instance (e.g., Railway MySQL, Aiven, AWS RDS, or DigitalOcean Managed MySQL).
2. Run `backend/database/schema.sql` against your production MySQL database (or let Hibernate `ddl-auto=update` create tables automatically in `educonnect_db`).

### 2. Deploy the Java Spring Boot Backend (`backend/`)
Deploy the `backend/` folder to any Java/Docker host (e.g., Render Web Service using `backend/Dockerfile`, Railway, AWS EC2, or Azure App Service) and configure these environment variables on the backend host:
- `MYSQL_URL`: `jdbc:mysql://<HOST>:<PORT>/educonnect_db?useSSL=true&serverTimezone=UTC`
- `MYSQL_USER`: `<DB_USER>`
- `MYSQL_PASSWORD`: `<DB_PASSWORD>`
- `EDUCONNECT_JWT_SECRET`: random 32+ character signing secret
- `EDUCONNECT_UPLOAD_DIR`: persistent disk directory (e.g. `/app/uploads`)
- `EDUCONNECT_CORS_ORIGINS`: `https://preethamppreethamp08-star.github.io`

### 3. Configure `VITE_API_BASE_URL` in GitHub Actions
1. In GitHub **Student-Admin** repository, open **Settings → Secrets and variables → Actions → Variables** tab.
2. Click **New repository variable**:
   - **Name**: `VITE_API_BASE_URL`
   - **Value**: `https://<your-hosted-backend-domain>/api` (no trailing slash)
3. Ensure **Settings → Pages → Build and deployment → Source** is set to **GitHub Actions**.
4. Re-run the **Deploy EduConnect Frontend to GitHub Pages** workflow (or push to `main`). Production builds bundle `VITE_API_BASE_URL` without falling back to `localhost:8080`.



