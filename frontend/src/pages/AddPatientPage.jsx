import {useEffect, useState} from 'react';
import {AlertCircle, CheckCircle2, UserPlus} from 'lucide-react';
import {
    DEPARTMENTS,
    GENDERS,
    PATIENT_STATUSES,
    UK_CITIES,
    formatCurrencyGBP,
} from '../utils/helper.js';
import {addPatient, getNextPatientId} from '../services/patientService.js';

const createDefaultForm = () => ({
    PatientID: '',
    PatientName: '',
    Age: '',
    Gender: 'Male',
    City: 'London',
    Department: 'Cardiology',
    AdmissionDate: new Date().toISOString().slice(0, 10),
    Diagnosis: '',
    DoctorAssigned: '',
    Status: 'Admitted',
    LengthOfStay: '',
    TreatmentCost: '',
});

/**
 * Subtask 2.1: Form component for adding a new patient record (all 12 fields)
 * via Axios POST /api/patients (Subtask 1.5).
 */
export default function AddPatientPage() {
    const [form, setForm] = useState(createDefaultForm);
    const [suggestedId, setSuggestedId] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [createdRecord, setCreatedRecord] = useState(null);

    const refreshSuggestedId = async () => {
        try {
            const nextId = await getNextPatientId();
            setSuggestedId(nextId || '');
        } catch {
            setSuggestedId('');
        }
    };

    useEffect(() => {
        void refreshSuggestedId();
    }, []);

    const handleChange = (field, value) => {
        setForm((prev) => ({...prev, [field]: value}));
        setError(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setCreatedRecord(null);

        if (
            !form.PatientName.trim() ||
            !form.City.trim() ||
            !form.Department.trim() ||
            !form.AdmissionDate.trim() ||
            !form.Diagnosis.trim() ||
            !form.DoctorAssigned.trim()
        ) {
            setError('Please complete all required patient record fields.');
            return;
        }

        const age = Number(form.Age);
        const lengthOfStay = Number(form.LengthOfStay);
        const treatmentCost = Number(form.TreatmentCost);

        if (Number.isNaN(age) || age < 0 || age > 120) {
            setError('Age must be a valid number between 0 and 120.');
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
            ...(form.PatientID.trim() ? {PatientID: form.PatientID.trim()} : {}),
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
            const saved = await addPatient(payload);
            setCreatedRecord(saved);
            setForm(createDefaultForm());
            void refreshSuggestedId();
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                'Failed to add patient record.',
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="page-stack page-stack-narrow">
            <div className="page-header">
                <div>
                    <h1>Add patient record</h1>
                    <p>
                        Register a new hospital admission with all 12 patient fields. Leave
                        Patient ID blank to let the backend generate the next ID
                        automatically.
                    </p>
                </div>
            </div>

            {error && (
                <div role="alert" className="alert alert-error">
                    <div className="alert-content">
                        <AlertCircle size={16} className="alert-icon" aria-hidden="true"/>
                        <span>{error}</span>
                    </div>
                </div>
            )}

            {createdRecord && (
                <div role="status" className="alert alert-success">
                    <div className="alert-content">
                        <CheckCircle2 size={16} className="alert-icon" aria-hidden="true"/>
                        <span>
              Added <strong>{createdRecord.PatientName}</strong> with Patient ID{' '}
                            <strong className="font-mono-num">
                {createdRecord.PatientID}
              </strong>{' '}
                            to {createdRecord.Department} (
                            {formatCurrencyGBP(createdRecord.TreatmentCost)}).
            </span>
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmit} className="form-card">
                <div className="form-grid">
                    <div className="form-field">
                        <label htmlFor="add-patient-id">Patient ID (optional)</label>
                        <input
                            id="add-patient-id"
                            type="text"
                            value={form.PatientID}
                            onChange={(e) => handleChange('PatientID', e.target.value)}
                            placeholder={
                                suggestedId
                                    ? `Auto-generated (next: ${suggestedId})`
                                    : 'Auto-generated by backend'
                            }
                            className="form-input font-mono-num"
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="add-patient-name">Patient Name</label>
                        <input
                            id="add-patient-name"
                            type="text"
                            required
                            value={form.PatientName}
                            onChange={(e) => handleChange('PatientName', e.target.value)}
                            placeholder="Full name"
                            className="form-input"
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="add-age">Age (years)</label>
                        <input
                            id="add-age"
                            type="number"
                            min={0}
                            max={120}
                            required
                            value={form.Age}
                            onChange={(e) => handleChange('Age', e.target.value)}
                            placeholder="e.g. 54"
                            className="form-input tabular-nums"
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="add-gender">Gender</label>
                        <select
                            id="add-gender"
                            value={form.Gender}
                            onChange={(e) => handleChange('Gender', e.target.value)}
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
                        <label htmlFor="add-city">City</label>
                        <input
                            id="add-city"
                            type="text"
                            list="uk-cities-list"
                            required
                            value={form.City}
                            onChange={(e) => handleChange('City', e.target.value)}
                            placeholder="e.g. London"
                            className="form-input"
                        />
                        <datalist id="uk-cities-list">
                            {UK_CITIES.map((city) => (
                                <option key={city} value={city}/>
                            ))}
                        </datalist>
                    </div>

                    <div className="form-field">
                        <label htmlFor="add-department">Department</label>
                        <select
                            id="add-department"
                            value={form.Department}
                            onChange={(e) => handleChange('Department', e.target.value)}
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
                        <label htmlFor="add-admission-date">Admission Date</label>
                        <input
                            id="add-admission-date"
                            type="date"
                            required
                            value={form.AdmissionDate}
                            onChange={(e) => handleChange('AdmissionDate', e.target.value)}
                            className="form-input font-mono-num"
                        />
                    </div>

                    <div className="form-field form-grid-span-2">
                        <label htmlFor="add-diagnosis">Diagnosis</label>
                        <input
                            id="add-diagnosis"
                            type="text"
                            required
                            value={form.Diagnosis}
                            onChange={(e) => handleChange('Diagnosis', e.target.value)}
                            placeholder="Primary medical diagnosis"
                            className="form-input"
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="add-doctor">Doctor Assigned</label>
                        <input
                            id="add-doctor"
                            type="text"
                            required
                            value={form.DoctorAssigned}
                            onChange={(e) => handleChange('DoctorAssigned', e.target.value)}
                            placeholder="e.g. Dr. Eleanor Vance"
                            className="form-input"
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="add-status">Status</label>
                        <select
                            id="add-status"
                            value={form.Status}
                            onChange={(e) => handleChange('Status', e.target.value)}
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
                        <label htmlFor="add-los">Length of Stay (days)</label>
                        <input
                            id="add-los"
                            type="number"
                            min={0}
                            step="1"
                            required
                            value={form.LengthOfStay}
                            onChange={(e) => handleChange('LengthOfStay', e.target.value)}
                            placeholder="e.g. 5"
                            className="form-input tabular-nums"
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="add-cost">Treatment Cost (£)</label>
                        <input
                            id="add-cost"
                            type="number"
                            min={0}
                            step="1"
                            required
                            value={form.TreatmentCost}
                            onChange={(e) => handleChange('TreatmentCost', e.target.value)}
                            placeholder="e.g. 4250"
                            className="form-input tabular-nums"
                        />
                    </div>
                </div>

                <div className="form-actions">
                    <button
                        type="button"
                        onClick={() => {
                            setForm(createDefaultForm());
                            setError(null);
                        }}
                        className="button button-outline"
                    >
                        Clear Fields
                    </button>
                    <button type="submit" disabled={submitting} className="button">
                        <UserPlus size={15} aria-hidden="true"/>
                        <span>{submitting ? 'Saving Record...' : 'Add Patient Record'}</span>
                    </button>
                </div>
            </form>
        </div>
    );
}
