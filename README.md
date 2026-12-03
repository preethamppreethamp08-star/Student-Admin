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

## Deploying Frontend to GitHub Pages
This repository includes `.github/workflows/deploy.yml` configured with Vite `base: "/Student-Admin/"` for `https://preethamppreethamp08-star.github.io/Student-Admin/`:

1. Push the repository to GitHub (`main` branch).
2. In GitHub **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions** (do not deploy raw branch files from `/`, because browsers cannot load raw `.tsx` source).
3. GitHub Pages only hosts static frontend assets (`dist/`). Host the **Java Spring Boot REST API**, **MySQL 8 database**, and **local/persistent file upload directory** on a Java-capable server (e.g., Railway, Render, AWS EC2, or Azure App Service).
4. Set GitHub repository variable **`VITE_API_BASE_URL`** (under **Settings → Secrets and variables → Actions → Variables**) to your hosted Spring Boot URL (e.g. `https://your-educonnect-api.example.com/api`), and ensure `EDUCONNECT_CORS_ORIGINS` on the backend includes `https://preethamppreethamp08-star.github.io`.


