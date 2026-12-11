/**
 * Axios REST API client for the Express backend (Subtasks 2.1 - 2.7).
 */
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  headers: {'Content-Type': 'application/json'},
  timeout: 10000,
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
      error.message =
          error.response?.data?.message ??
          (error.request ? 'Cannot reach the server. Is the backend running?' : error.message);
      return Promise.reject(error);
    },
);

// 2.1 Add Patient (Backend auto-generates PatientID if left empty)
export const addPatient = async (patientData) => {
  const {data} = await api.post('/patients', patientData);
  return data.data ?? data;
};

// Supporting endpoint: Preview next backend-generated PatientID
export const getNextPatientId = async () => {
  const {data} = await api.get('/patients/next-id');
  return data.nextPatientId;
};

// Supporting endpoint: Get all patients
export const getAllPatients = async () => {
  const {data} = await api.get('/patients');
  return data.data ?? data;
};

// 2.2 Update Patient
export const updatePatient = async (patientData) => {
  const {data} = await api.post('/patients/update', patientData);
  return data.data ?? data;
};

// Supporting endpoint: Get patient by ID
export const getPatientById = async (patientID) => {
  const {data} = await api.get(`/patients/${encodeURIComponent(patientID)}`);
  return data.data ?? data;
};

// 2.3 Department Statistics
export const getDepartmentStats = async (department) => {
  const {data} = await api.get(`/stats/${encodeURIComponent(department)}`);
  return data.data ?? data;
};

// Supporting endpoint: Delete preview
export const previewDelete = async (city, status) => {
  const {data} = await api.get('/patients/preview', {
    params: {city, status},
  });
  return data;
};

// 2.4 Delete Patients by City and Status
export const deletePatients = async (city, status) => {
  const {data} = await api.post('/patients/delete', {
    City: city,
    Status: status,
  });
  return data;
};

// 2.5 First 10 Patients with LengthOfStay > value
export const getLongStayPatients = async (department, minStay) => {
  const {data} = await api.get('/patients/long-stay', {
    params: {
      department,
      minStay,
    },
  });
  return data.data ?? data;
};

// 2.6 Average Treatment Cost Condition
export const getPatientsByAverageCost = async (department, minAverageCost) => {
  const {data} = await api.get('/patients/high-avg-cost', {
    params: {
      department,
      minAverageCost,
    },
  });
  return data;
};

// 2.7 Department Summary
export const getDepartmentSummary = async () => {
  const {data} = await api.get('/summary');
  return data.data;
};

export default api;
