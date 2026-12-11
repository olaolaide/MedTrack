import {useEffect, useState} from 'react';
import {AlertCircle, CheckCircle2, Save, Search} from 'lucide-react';
import {
  DEPARTMENTS,
  GENDERS,
  PATIENT_STATUSES,
  UK_CITIES,
  formatDateInput,
} from '../utils/helper.js';
import {
  getAllPatients,
  getPatientById,
  updatePatient,
} from '../services/patientService.js';

/**
 * Subtask 2.2: Form component for loading and updating a single patient record
 * by PatientID via Axios POST /api/patients/update (Subtask 1.6).
 */
export default function UpdatePatientPage() {
  const [patients, setPatients] = useState([]);
  const [lookupId, setLookupId] = useState('');
  const [loadedPatientId, setLoadedPatientId] = useState(null);
  const [form, setForm] = useState(null);
  const [loadingLookup, setLoadingLookup] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const populateForm = (record) => {
    setLoadedPatientId(record.PatientID);
    setLookupId(record.PatientID);
    setForm({
      PatientName: record.PatientName ?? '',
      Age: String(record.Age ?? ''),
      Gender: record.Gender ?? 'Male',
      City: record.City ?? '',
      Department: record.Department ?? DEPARTMENTS[0],
      AdmissionDate: formatDateInput(record.AdmissionDate),
      Diagnosis: record.Diagnosis ?? '',
      DoctorAssigned: record.DoctorAssigned ?? '',
      Status: record.Status ?? 'Admitted',
      LengthOfStay: String(record.LengthOfStay ?? ''),
      TreatmentCost: String(record.TreatmentCost ?? ''),
    });
  };

  useEffect(() => {
    let active = true;
    getAllPatients()
      .then((list) => {
        if (!active || !Array.isArray(list)) return;
        setPatients(list);
        if (list.length > 0) {
          populateForm(list[0]);
        }
      })
      .catch(() => {
        // User can still load any PatientID directly via lookup
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLookup = async (e) => {
    if (e) e.preventDefault();
    if (!lookupId.trim()) return;
    setError(null);
    setSuccessMsg(null);
    try {
      setLoadingLookup(true);
      const record = await getPatientById(lookupId.trim());
      populateForm(record);
    } catch (err) {
      setForm(null);
      setLoadedPatientId(null);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          `PatientID "${lookupId}" not found.`,
      );
    } finally {
      setLoadingLookup(false);
    }
  };

  const handleSelectPatient = (id) => {
    setLookupId(id);
    setError(null);
    setSuccessMsg(null);
    const match = patients.find((p) => p.PatientID === id);
    if (match) {
      populateForm(match);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!form || !loadedPatientId) return;

    setError(null);
    setSuccessMsg(null);

    const age = Number(form.Age);
    const lengthOfStay = Number(form.LengthOfStay);
    const treatmentCost = Number(form.TreatmentCost);

    if (
      !form.PatientName.trim() ||
      !form.City.trim() ||
      !form.Department.trim() ||
      !form.AdmissionDate.trim() ||
      !form.Diagnosis.trim() ||
      !form.DoctorAssigned.trim()
    ) {
      setError('All patient fields are required.');
      return;
    }

    if (Number.isNaN(age) || age < 0 || age > 120) {
      setError('Age must be between 0 and 120.');
      return;
    }

    if (Number.isNaN(lengthOfStay) || lengthOfStay < 0) {
      setError('Length of stay must be 0 or greater.');
      return;
    }

    if (Number.isNaN(treatmentCost) || treatmentCost < 0) {
      setError('Treatment cost must be 0 or greater.');
      return;
    }

    const payload = {
      PatientID: loadedPatientId,
      PatientName: form.PatientName.trim(),
      Age: age,
      Gender: form.Gender,
      City: form.City.trim(),
      Department: form.Department,
      AdmissionDate: form.AdmissionDate,
      Diagnosis: form.Diagnosis.trim(),
      DoctorAssigned: form.DoctorAssigned.trim(),
      Status: form.Status,
      LengthOfStay: lengthOfStay,
      TreatmentCost: treatmentCost,
    };

    try {
      setSubmitting(true);
      const updated = await updatePatient(payload);
      setPatients((prev) =>
        prev.map((p) => (p.PatientID === updated.PatientID ? updated : p)),
      );
      setSuccessMsg(
        `Updated record ${updated.PatientID} (${updated.PatientName}) successfully.`,
      );
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to update patient record.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-stack page-stack-narrow">
      <div className="page-header">
        <div>
          <h1>Update patient record</h1>
          <p>
            Look up a patient by Patient ID and update any of their 11 clinical
            and billing fields.
          </p>
        </div>
      </div>

      <form onSubmit={handleLookup} className="query-bar">
        <div className="form-field col-span-5">
          <label htmlFor="lookup-select">Select existing patient</label>
          <select
            id="lookup-select"
            value={loadedPatientId || ''}
            onChange={(e) => handleSelectPatient(e.target.value)}
            className="form-select"
          >
            {patients.length === 0 && (
              <option value="">Enter a Patient ID to load</option>
            )}
            {patients.map((p) => (
              <option key={p.PatientID} value={p.PatientID}>
                {p.PatientID} — {p.PatientName} ({p.Department})
              </option>
            ))}
          </select>
        </div>

        <div className="form-field col-span-4">
          <label htmlFor="lookup-id-input">Or enter Patient ID</label>
          <input
            id="lookup-id-input"
            type="text"
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
            placeholder="e.g. UKH-1001"
            className="form-input font-mono-num"
          />
        </div>

        <div className="col-span-3">
          <button
            type="submit"
            disabled={loadingLookup}
            className="button button-outline button-full"
          >
            <Search size={15} aria-hidden="true" />
            <span>{loadingLookup ? 'Searching...' : 'Load Record'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="alert alert-error">
          <div className="alert-content">
            <AlertCircle size={16} className="alert-icon" aria-hidden="true" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {successMsg && (
        <div role="status" className="alert alert-success">
          <div className="alert-content">
            <CheckCircle2 size={16} className="alert-icon" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        </div>
      )}

      {form && loadedPatientId && (
        <form onSubmit={handleUpdate} className="form-card">
          <div className="form-header-row">
            <h2>
              Editing Patient ID:{' '}
              <span className="font-mono-num" style={{color: '#0f62fe'}}>
                {loadedPatientId}
              </span>
            </h2>
            <span className="section-meta-sub">11 updatable fields</span>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="upd-name">Patient Name</label>
              <input
                id="upd-name"
                type="text"
                required
                value={form.PatientName}
                onChange={(e) =>
                  setForm({...form, PatientName: e.target.value})
                }
                className="form-input"
              />
            </div>

            <div className="form-field">
              <label htmlFor="upd-age">Age (years)</label>
              <input
                id="upd-age"
                type="number"
                min={0}
                max={120}
                required
                value={form.Age}
                onChange={(e) => setForm({...form, Age: e.target.value})}
                className="form-input tabular-nums"
              />
            </div>

            <div className="form-field">
              <label htmlFor="upd-gender">Gender</label>
              <select
                id="upd-gender"
                value={form.Gender}
                onChange={(e) => setForm({...form, Gender: e.target.value})}
                className="form-select"
              >
                {GENDERS.map((gender) => (
                  <option key={gender} value={gender}>
                    {gender}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="upd-city">City</label>
              <input
                id="upd-city"
                type="text"
                list="upd-cities-list"
                required
                value={form.City}
                onChange={(e) => setForm({...form, City: e.target.value})}
                className="form-input"
              />
              <datalist id="upd-cities-list">
                {UK_CITIES.map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>
            </div>

            <div className="form-field">
              <label htmlFor="upd-department">Department</label>
              <select
                id="upd-department"
                value={form.Department}
                onChange={(e) => setForm({...form, Department: e.target.value})}
                className="form-select"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="upd-date">Admission Date</label>
              <input
                id="upd-date"
                type="date"
                required
                value={form.AdmissionDate}
                onChange={(e) =>
                  setForm({...form, AdmissionDate: e.target.value})
                }
                className="form-input font-mono-num"
              />
            </div>

            <div className="form-field form-grid-span-2">
              <label htmlFor="upd-diagnosis">Diagnosis</label>
              <input
                id="upd-diagnosis"
                type="text"
                required
                value={form.Diagnosis}
                onChange={(e) => setForm({...form, Diagnosis: e.target.value})}
                className="form-input"
              />
            </div>

            <div className="form-field">
              <label htmlFor="upd-doctor">Doctor Assigned</label>
              <input
                id="upd-doctor"
                type="text"
                required
                value={form.DoctorAssigned}
                onChange={(e) =>
                  setForm({...form, DoctorAssigned: e.target.value})
                }
                className="form-input"
              />
            </div>

            <div className="form-field">
              <label htmlFor="upd-status">Status</label>
              <select
                id="upd-status"
                value={form.Status}
                onChange={(e) => setForm({...form, Status: e.target.value})}
                className="form-select"
              >
                {PATIENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="upd-los">Length of Stay (days)</label>
              <input
                id="upd-los"
                type="number"
                min={0}
                required
                value={form.LengthOfStay}
                onChange={(e) =>
                  setForm({...form, LengthOfStay: e.target.value})
                }
                className="form-input tabular-nums"
              />
            </div>

            <div className="form-field">
              <label htmlFor="upd-cost">Treatment Cost (£)</label>
              <input
                id="upd-cost"
                type="number"
                min={0}
                required
                value={form.TreatmentCost}
                onChange={(e) =>
                  setForm({...form, TreatmentCost: e.target.value})
                }
                className="form-input tabular-nums"
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" disabled={submitting} className="button">
              <Save size={15} aria-hidden="true" />
              <span>{submitting ? 'Updating...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
