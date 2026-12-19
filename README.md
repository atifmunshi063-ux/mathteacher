# Mathematics Excellence Center (MEC) — Full Stack Platform

Enterprise Educational Management & Learning Platform for Mathematics, powered by Cloud Firestore and Firebase Authentication as the backend data infrastructure with Express REST API middleware.

---

## 🏗️ Architecture Overview

- **User Identity & Auth**: Firebase Authentication (Email/Password, Google Sign-In, Firebase ID tokens) with dual-mode JWT support.
- **Application Database**: Cloud Firestore (NoSQL, document-oriented).
- **Backend API Server**: Express.js (`server/index.js`) using the Firebase Admin SDK (`server/firebaseAdmin.js`).
- **Data Security Model**:
  - Direct client reads & writes to Firestore application collections are **blocked by default** via `firestore.rules` (`allow read, write: if false;`).
  - All operations route through authenticated Express API endpoints (`/api/*`).
  - Server-side role enforcement (`TEACHER`, `STUDENT`, `PARENT`, `ADMIN`) and data isolation.
- **Transactional Consistency**: Atomic operations (e.g. Join Request approval, roll number generation, duplicate prevention) executed through `firestore.runTransaction`.

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- npm (v9+)
- A Firebase project with Firestore and Authentication enabled (e.g., `math-teacher-85289`)

### 1. Environment Setup
Copy the template configuration:
```bash
cp .env.example .env
```
Fill in the credentials in `.env`:
- `GOOGLE_SERVICE_ACCOUNT_KEY`: Base64-encoded Firebase Service Account JSON credentials (or set `GOOGLE_APPLICATION_CREDENTIALS` path).
- `FIREBASE_PROJECT_ID`: Your Firebase project ID (default: `math-teacher-85289`).
- `JWT_SECRET`: Random 64-character secret for local HMAC JWT verification.
- `VITE_FIREBASE_*`: Frontend Firebase Web SDK configuration.

### 2. Install Dependencies
```bash
npm install
```

### 3. Run SQLite to Cloud Firestore Migration (If migrating legacy data)
```bash
npm run migrate:firestore
```
*Note: Existing SQLite database (`server/database.sqlite`) is backed up to `server/database.sqlite.backup` and preserved safely.*

### 4. Start Development Servers
Run both backend Express server and Vite frontend simultaneously:
```bash
npm run dev
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:3001/api`

---

## 🧪 Testing & Verification

Run the automated integration and security test suite:
```bash
npm run test:firebase
```

The test suite covers:
1. **Health & Firebase Admin SDK Connectivity** (`/api/health`)
2. **Authentication Enforcement** (401 on missing tokens, 403 on invalid tokens)
3. **Role Scoping & Isolation** (Teacher batch isolation, student private data shielding)
4. **Join Request Security** (Server forcibly assigns status `pending`, blocking client privilege escalation)
5. **Concurrent Approvals & Firestore Transactions** (Simultaneous approval attempts handled safely; exactly 1 student created, 0 race conditions)
6. **Idempotency & Failure Handling** (Double approvals rejected with 400)
7. **Bulk Operations** (Bulk attendance creation and Firestore consistency)
8. **CRUD & Schema Consistency** (Question Bank and Syllabus tracking)

---

## 🔒 Firestore Security Rules

Deploy the least-privilege security rules to your Firebase project:
```bash
firebase deploy --only firestore:rules
```
Under this architecture, clients access Firestore solely through the authenticated backend API, preventing client-side data tampering.
