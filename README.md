# MedTrack — Hospital Patient Records & Analytics

**MedTrack** is a full-stack web application built for **CN5006 Web and Mobile Application Development** coursework. It manages UK hospital admission records (`UKHospitalData.csv`) and provides department-level clinical and financial analytics using a separated **Node.js / Express / MongoDB / Mongoose** REST API backend and a **React / React Router / Axios / Vanilla CSS** frontend.

---

## System Architecture

![MedTrack system architecture](docs/architecture.png)

### Data flow

1. **Frontend (React + Vite).** The user interacts with React page components (forms, tables, charts). Vite provides the build tooling and dev server.
2. **HTTP client (Axios).** Components never call the API directly. They go through `frontend/src/services/patientService.js`, which wraps every REST endpoint in an Axios call.
3. **Backend (Node.js + Express).** `backend/server.js` receives each request. `helmet` and `cors` are applied first, then `express.json()` parses the body. The route handler validates input and runs the Mongoose query.
4. **ODM (Mongoose).** `backend/models/Patient.js` defines the schema and validation rules (required, min, enum). All queries go through the `Patient` model.
5. **Database (MongoDB).** Records live in the `PatientData` collection, seeded from `UKHospitalData.csv`.
6. **Response.** The API returns JSON in a consistent `{ success, message?, data }` shape, and the frontend renders it.

### Repository layout

```text
MedTrack/
├── backend/
│   ├── config/
│   │   ├── conversion-helper.js   # parseDate (DD/MM/YYYY & YYYY-MM-DD → UTC Date) + input helpers
│   │   ├── database.js            # Subtask 1.3: MongoDB/Atlas connection importing Patient model
│   │   └── env.js                 # Environment variable configuration
│   ├── data/
│   │   ├── seed.js                # CLI importer script (npm run seed)
│   │   ├── seedHelper.js          # Subtask 1.1: CSV parser & PatientData collection reset
│   │   └── UKHospitalData.csv     # Coursework dataset
│   ├── models/
│   │   └── Patient.js             # Subtasks 1.1 & 1.2: Mongoose Schema & PatientData model
│   ├── tests/
│   │   └── smoke.test.js          # Automated endpoint smoke tests
│   ├── .env.example               # Backend environment template
│   ├── package.json
│   └── server.js                  # Subtask 1.4: Express server + all REST routes (1.5 – 1.11)
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── EmptyState.jsx
│   │   │   ├── ErrorState.jsx
│   │   │   ├── InsightCard.jsx
│   │   │   ├── Layout.jsx             # Sidebar & responsive navigation shell
│   │   │   ├── LoadingState.jsx
│   │   │   ├── OverviewCharts.jsx     # Recharts donut & department comparison charts
│   │   │   ├── PatientTable.jsx       # 12-column patient records table
│   │   │   └── StatCard.jsx
│   │   ├── pages/
│   │   │   ├── OverviewPage.jsx       # Hospital KPIs, charts & clinical insights
│   │   │   ├── AddPatientPage.jsx     # Subtask 2.1: Add patient form (all 12 fields)
│   │   │   ├── UpdatePatientPage.jsx  # Subtask 2.2: Lookup & update by PatientID
│   │   │   ├── DeptStatsPage.jsx      # Subtask 2.3: Department total cost & average stay
│   │   │   ├── DeletePatientsPage.jsx # Subtask 2.4: Delete by City & Status with preview
│   │   │   ├── LongStayPage.jsx       # Subtask 2.5: First 10 records with LengthOfStay > X
│   │   │   ├── AvgCostPage.jsx        # Subtask 2.6: Department records where avg cost > X
│   │   │   └── SummaryPage.jsx        # Subtask 2.7: Tabular summary across all departments
│   │   ├── services/
│   │   │   └── patientService.js      # Axios REST API client
│   │   ├── utils/
│   │   │   ├── departmentAnalytics.js # Client-side summary normalisation & rankings
│   │   │   └── helper.js              # Currency, date, number formatters & lookup lists
│   │   ├── App.jsx                    # Subtask 2.8: React Router application
│   │   ├── index.css                  # Plain vanilla CSS stylesheet
│   │   └── main.jsx                   # React DOM entry point
│   ├── .env.example                   # Frontend environment template
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── docs/
│   └── architecture.png               # System architecture diagram
├── .gitignore
└── README.md
```

> **Design note:** the brief asks for the REST queries to be written in `server.js`, so every endpoint (Subtasks 1.5 – 1.11 and the supporting routes) is defined there. Shared helpers (`parseDate`, `exactInsensitive`, `isBlank`, `isNumeric`) live in `backend/config/conversion-helper.js`.

---

## Tech Stack

- **Backend**: Node.js (ES Modules), Express 5, Mongoose 9, MongoDB / MongoDB Atlas, `csv-parse`, `cors`, `helmet`, `dotenv`
- **Frontend**: React 19 (JavaScript / JSX), React Router v6 (`react-router-dom`), Axios, Recharts, Lucide React, Vite, Vanilla CSS
- **Testing**: Node's built-in test runner (`node --test`) with `mongodb-memory-server`

---

## Dataset Schema (`PatientData` Collection)

All records follow the 12 columns from `UKHospitalData.csv`:

| Field | Type | Description |
| --- | --- | --- |
| `PatientID` | `String` (unique) | Unique patient identifier (auto-generated on backend if omitted) |
| `PatientName` | `String` | Full patient name |
| `Age` | `Number` | Age in years (`>= 0`) |
| `Gender` | `String` | `Male`, `Female`, or `Other` |
| `City` | `String` | Patient's UK city |
| `Department` | `String` | Hospital department (e.g. `Cardiology`, `Oncology`) |
| `AdmissionDate` | `Date` | Date admitted (accepts `DD/MM/YYYY` or `YYYY-MM-DD`; stored as UTC midnight) |
| `Diagnosis` | `String` | Primary medical condition |
| `DoctorAssigned` | `String` | Assigned consultant |
| `Status` | `String` | `Admitted`, `Discharged`, or `Under Treatment` |
| `LengthOfStay` | `Number` | Days spent in hospital (`>= 0`) |
| `TreatmentCost` | `Number` | Estimated treatment cost in GBP (£) (`>= 0`) |

---

## Installation & Setup

### Prerequisites

- **Node.js** v18 or higher
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/medtrack`) or a **MongoDB Atlas** connection URI
- The coursework dataset at `backend/data/UKHospitalData.csv`

### 1. Clone the repository

```bash
git clone https://github.com/olaolaide/MedTrack.git
cd MedTrack
```

### 2. Backend setup

```bash
cd backend
npm install
```

Create `backend/.env` from `backend/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/medtrack
```

> If using MongoDB Atlas, replace `MONGO_URI` with your Atlas connection string.

Import the CSV dataset into the `PatientData` collection:

```bash
npm run seed
```

Start the Express API server:

```bash
npm start
# Or for auto-reload during development:
npm run server
```

The API runs at `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

### 3. Frontend setup

Open a **second terminal** from the repository root:

```bash
cd frontend
npm install
```

Create `frontend/.env` from `frontend/.env.example` (optional if you are using the defaults):

```env
VITE_API_BASE_URL="http://localhost:5000/api"
```

Start the Vite development server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser. The backend must be running first, or every page will show a connection error.

---

## How to Use MedTrack

1. **Overview (`/`)** — View hospital-wide KPIs (total patients, average stay, total cost, average cost per patient), interactive Recharts visualisations (caseload donut chart, cost per department, average length of stay benchmark), and clinical insights.
2. **Add Patient (`/add`)** — Enter patient details across all 12 fields and submit to store a new record in MongoDB (`PatientID` can be entered manually or left blank for automatic backend generation).
3. **Update Patient (`/update`)** — Select a patient from the dropdown or enter a `PatientID` and click **Load Record**, modify any of the 11 clinical/billing fields, and save changes.
4. **Delete Patients (`/delete`)** — Enter or choose a `City` and `Status`. A live preview table shows matching records and total count before confirming deletion.
5. **Dept Stats (`/dept-stats`)** — Select a hospital department to view its total treatment cost, average length of stay, patient count, and benchmark comparisons against the hospital average.
6. **Long Stay (`/long-stay`)** — Choose a department from the list and enter a minimum stay in days to display up to the first 10 matching patient records sorted by longest stay.
7. **Avg Cost (`/avg-cost`)** — Enter a department name and a cost threshold (£). If the department's average treatment cost exceeds that threshold, all patient records (all 12 columns) for that department are displayed.
8. **Summary (`/summary`)** — Displays a full tabular breakdown of patient count, caseload share, average length of stay, total treatment cost, and cost per patient for every department, alongside a hospital totals footer and cost comparison chart.

### Resetting the Dataset (Backend)

Dataset seeding and resets are handled exclusively on the backend:

- **CLI**: Run `npm run seed` inside `backend/`.
- **API**: Send `POST http://localhost:5000/api/patients/reset` to drop `PatientData` and re-import `backend/data/UKHospitalData.csv`.

---

## REST API Endpoints

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description | Task |
| --- | --- | --- | --- |
| `GET` | `/health` | Server health & collection status | Supporting |
| `POST` | `/patients` | Add a new patient record (auto-generates `PatientID` if omitted) | **1.5** |
| `POST` | `/patients/update` | Update a single patient record by `PatientID` | **1.6** |
| `POST` | `/patients/delete` | Delete records matching `City` and `Status` | **1.7** |
| `GET` | `/stats/:department` | Get total treatment cost & avg length of stay for a department | **1.8** |
| `GET` | `/patients/long-stay` | Get first 10 records where `LengthOfStay > minStay` for `department` | **1.9** |
| `GET` | `/patients/high-avg-cost` | Get all 12-column records if `department` avg cost `> minAverageCost` | **1.10** |
| `GET` | `/summary` | Get patient count, avg stay, and total cost per department | **1.11** |
| `GET` | `/patients` | List all patient records | Supporting |
| `GET` | `/patients/next-id` | Preview next auto-generated `PatientID` | Supporting |
| `GET` | `/patients/preview` | Preview records matching `city` and `status` prior to deletion | Supporting |
| `GET` | `/patients/:patientID` | Fetch a single patient record by `PatientID` | Supporting |
| `POST` | `/patients/reset` | Restore `PatientData` collection from `UKHospitalData.csv` | Supporting |

---

## Coursework Subtask Coverage

### Sub Task 1: Backend Application

| Subtask | Requirement | Implementation |
| --- | --- | --- |
| **1.1** | Create MongoDB collection `PatientData` from CSV | `backend/models/Patient.js` (`collection: 'PatientData'`), `backend/data/seedHelper.js`, `backend/data/seed.js` |
| **1.2** | Separate Mongoose Schema & Model file | `backend/models/Patient.js` (`patientSchema` & `Patient` model) |
| **1.3** | Separate DB file importing model & connecting to MongoDB/Atlas | `backend/config/database.js` (imports `Patient` & runs `mongoose.connect`) |
| **1.4** | Express `server.js` importing files from 1.2 & 1.3 | `backend/server.js` (imports `Patient` & `connectDB`/`disconnectDB`) |
| **1.5** | `POST` endpoint to add all 12 fields | `POST /api/patients` in `backend/server.js` |
| **1.6** | Separate `POST` endpoint to update single record by `PatientID` | `POST /api/patients/update` in `backend/server.js` |
| **1.7** | `POST` endpoint to delete records for a given `City` and `Status` | `POST /api/patients/delete` in `backend/server.js` |
| **1.8** | `GET` endpoint for total `TreatmentCost` & avg `LengthOfStay` by `Department` | `GET /api/stats/:department` in `backend/server.js` |
| **1.9** | Endpoint returning first 10 records where `LengthOfStay > value` for selected `Department` | `GET /api/patients/long-stay` in `backend/server.js` |
| **1.10** | Endpoint returning all records (all columns) where avg `TreatmentCost` for `Department` > value | `GET /api/patients/high-avg-cost` in `backend/server.js` |
| **1.11** | `GET` endpoint for patient count, avg `LengthOfStay`, & total `TreatmentCost` per `Department` | `GET /api/summary` in `backend/server.js` |

### Sub Task 2: Frontend Application (React + Axios + Vanilla CSS)

| Subtask | Requirement | Component / File |
| --- | --- | --- |
| **2.1** | Form UI for adding all 12 fields via Axios (Endpoint 1.5) | `frontend/src/pages/AddPatientPage.jsx` (`addPatient`) |
| **2.2** | Form UI for updating a patient record by `PatientID` (Endpoint 1.6) | `frontend/src/pages/UpdatePatientPage.jsx` (`getPatientById`, `updatePatient`) |
| **2.3** | UI showing total `TreatmentCost` & avg `LengthOfStay` for a `Department` (Endpoint 1.8) | `frontend/src/pages/DeptStatsPage.jsx` (`getDepartmentStats`) |
| **2.4** | UI for deleting records by `City` and `Status` (Endpoint 1.7) | `frontend/src/pages/DeletePatientsPage.jsx` (`previewDelete`, `deletePatients`) |
| **2.5** | UI displaying first 10 records where `LengthOfStay > value` for a selected `Department` (Endpoint 1.9) | `frontend/src/pages/LongStayPage.jsx` (`getLongStayPatients`) |
| **2.6** | UI displaying all records where `Department` avg `TreatmentCost` > value (Endpoint 1.10) | `frontend/src/pages/AvgCostPage.jsx` (`getPatientsByAverageCost`) |
| **2.7** | Tabular UI for patient count, avg stay, & total cost per `Department` (Endpoint 1.11) | `frontend/src/pages/SummaryPage.jsx` (`getDepartmentSummary`) |
| **2.8** | React Router application integrating all components | `frontend/src/App.jsx` & `frontend/src/components/Layout.jsx` |

---

## Testing & Verification

### Backend smoke tests

Uses Node's built-in test runner (`node --test`) and `mongodb-memory-server` (or `TEST_MONGO_URI` if set) to verify every REST endpoint:

```bash
cd backend
npm test
```

### Frontend build & lint

```bash
cd frontend
npm run build
npm run lint
```