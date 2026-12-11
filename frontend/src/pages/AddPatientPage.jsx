import {useEffect, useState} from 'react';
import {AlertCircle, CheckCircle2, UserPlus} from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import {
    DEPARTMENTS,
    GENDERS,
    PATIENT_STATUSES,
    UK_CITIES,
    formatCurrencyGBP,
} from '../utils/helper.js';
import {validatePatientForm} from '../utils/validation.js';
import {addPatient, getNextPatientId} from '../services/patientService.js';

// Local (not UTC) calendar date, so the default is correct just after midnight BST
const todayLocal = () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const createDefaultForm = () => ({
    PatientID: '',
    PatientName: '',
    Age: '',
    Gender: 'Male',
    City: 'London',
    Department: 'Cardiology',
    AdmissionDate: todayLocal(),
    Diagnosis: '',
    DoctorAssigned: '',
    Status: 'Admitted',
    LengthOfStay: '',
    TreatmentCost: '',
});

/**
 * Subtask 2.1: Form component for adding a new patient record (all 12 fields)
 * via Axios POST /api/patients (Subtask 1.5).
 * The validated payload is held in `pendingPayload` until the user confirms.
 */
export default function AddPatientPage() {
    const [form, setForm] = useState(createDefaultForm);
    const [suggestedId, setSuggestedId] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [createdRecord, setCreatedRecord] = useState(null);
    const [pendingPayload, setPendingPayload] = useState(null);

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

    // Step 1: validate, then ask for confirmation
    const handleSubmit = (e) => {
        e.preventDefault();
        setError(null);
        setCreatedRecord(null);

        const check = validatePatientForm(form);
        if (check.error) {
            setError(check.error);
            return;
        }

        setPendingPayload({
            ...(form.PatientID.trim() ? {PatientID: form.PatientID.trim()} : {}),
            PatientName: form.PatientName.trim(),
            Gender: form.Gender,
            City: form.City.trim(),
            Department: form.Department,
            AdmissionDate: form.AdmissionDate,
            Diagnosis: form.Diagnosis.trim(),
            DoctorAssigned: form.DoctorAssigned.trim(),
            Status: form.Status,
            ...check.values, // Age, LengthOfStay, TreatmentCost as validated numbers
        });
    };

    // Step 2: user confirmed, send the request
    const handleConfirmAdd = async () => {
        if (!pendingPayload) return;

        try {
            setSubmitting(true);
            const saved = await addPatient(pendingPayload);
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
            setPendingPayload(null);
        }
    };

    const handleCancelAdd = () => {
        if (!submitting) setPendingPayload(null);
    };

    const confirmDetails = pendingPayload
        ? [
            {label: 'Patient', value: pendingPayload.PatientName},
            {
                label: 'Patient ID',
                value:
                    pendingPayload.PatientID ??
                    (suggestedId
                        ? `Auto-generated (next: ${suggestedId})`
                        : 'Auto-generated'),
            },
            {label: 'Department', value: pendingPayload.Department},
            {label: 'City', value: pendingPayload.City},
            {label: 'Admission date', value: pendingPayload.AdmissionDate},
            {label: 'Status', value: pendingPayload.Status},
            {
                label: 'Treatment cost',
                value: formatCurrencyGBP(pendingPayload.TreatmentCost),
            },
        ]
        : [];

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

            {/* noValidate: let validatePatientForm show our alert instead of browser tooltips */}
            <form onSubmit={handleSubmit} noValidate className="form-card">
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

            <ConfirmDialog
                open={pendingPayload !== null}
                variant="primary"
                title="Add this patient record?"
                message="A new admission record will be saved to the PatientData collection."
                details={confirmDetails}
                confirmLabel="Add record"
                loadingLabel="Saving..."
                loading={submitting}
                onConfirm={handleConfirmAdd}
                onCancel={handleCancelAdd}
            />
        </div>
    );
}