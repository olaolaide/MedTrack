import {Router} from 'express';
import {
  addPatient,
  updatePatient,
  deletePatient,
  previewDelete,
  resetPatients,
  getAllPatients,
  getNextPatientId,
  getPatientById,
  getDepartmentStats,
  getLongStayPatients,
  getPatientsByAverageCost,
  getDepartmentSummary,
} from '../controllers/patientController.js';

const router = Router();

// Subtasks 1.5, 1.6, 1.7: Create, update, and delete endpoints + backend CSV reset
router.post('/patients', addPatient);                          // Subtask 1.5
router.post('/patients/update', updatePatient);                // Subtask 1.6
router.post('/patients/delete', deletePatient);                // Subtask 1.7
router.post('/patients/reset', resetPatients);

// Read and analytics endpoints. Static paths must be registered BEFORE '/patients/:patientID'
// so Express does not treat "long-stay", "high-avg-cost", "preview", or "next-id" as a PatientID.
router.get('/patients', getAllPatients);
router.get('/patients/next-id', getNextPatientId);
router.get('/patients/long-stay', getLongStayPatients);        // Subtask 1.9
router.get('/patients/high-avg-cost', getPatientsByAverageCost); // Subtask 1.10
router.get('/patients/preview', previewDelete);
router.get('/patients/:patientID', getPatientById);

router.get('/stats/:department', getDepartmentStats);          // Subtask 1.8
router.get('/summary', getDepartmentSummary);                  // Subtask 1.11

export default router;
