import {useEffect, useState} from 'react';
import {AlertCircle, CheckCircle2, Save, Search} from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import {
    DEPARTMENTS,
    GENDERS,
    PATIENT_STATUSES,
    UK_CITIES,
    formatCurrencyGBP,
    formatDateInput,
} from '../utils/helper.js';
import {validatePatientForm} from '../utils/validation.js';
import {
    getAllPatients,
    getPatientById,
    updatePatient,
} from '../services/patientService.js';

// The 11 updatable fields, used to build the "old → new" summary in the dialog
const FIELDS = [
    {key: 'PatientName', label: 'Patient name', type: 'text'},
    {key: 'Age', label: 'Age', type: 'number'},
    {key: 'Gender', label: 'Gender', type: 'text'},
    {key: 'City', label: 'City', type: 'text'},
    {key: 'Department', label: 'Department', type: 'text'},
    {key: 'AdmissionDate', label: 'Admission date', type: 'date'},
    {key: 'Diagnosis', label: 'Diagnosis', type: 'text'},
    {key: 'DoctorAssigned', label: 'Doctor assigned', type: 'text'},
    {key: 'Status', label: 'Status', type: 'text'},
    {key: 'LengthOfStay', label: 'Length of stay (days)', type: 'number'},
    {key: 'TreatmentCost', label: 'Treatment cost', type: 'currency'},
];

const normalise = (field, value) => {
    if (field.type === 'date') return formatDateInput(value);
    if (field.type === 'number' || field.type === 'currency') return Number(value);
    return String(value ?? '').trim();
};

const display = (field, value) => {
    const v = normalise(field, value);
    if (v === '' || Number.isNaN(v)) return '—';
    return field.type === 'currency' ? formatCurrencyGBP(v) : String(v);
};

const getChanges = (original, payload) =>
    FIELDS.filter(
        (field) =>
            normalise(field, original?.[field.key]) !==
            normalise(field, payload[field.key]),
    ).map((field) => ({
        label: field.label,
        value: `${display(field, original?.[field.key])} → ${display(
            field,
            payload[field.key],
        )}`,
    }));

/**
 * Subtask 2.2: Form component for loading and updating a single patient record
 * by PatientID via Axios POST /api/patients/update (Subtask 1.6).
 * The validated payload and a diff against the loaded record are held in
 * `pendingUpdate` until the user confirms.
 */
export default function UpdatePatientPage() {
    const [patients, setPatients] = useState([]);
    const [lookupId, setLookupId] = useState('');
    const [loadedPatientId, setLoadedPatientId] = useState(null);
    const [original, setOriginal] = useState(null);
    const [form, setForm] = useState(null);
    const [loadingLookup, setLoadingLookup] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [successMsg, setSuccessMsg] = useState(null);
    const [pendingUpdate, setPendingUpdate] = useState(null);

    const populateForm = (record) => {
        setLoadedPatientId(record.PatientID);
        setLookupId(record.PatientID);
        setOriginal(record);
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
            setOriginal(null);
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

    // Step 1: validate, work out what changed, then ask for confirmation
    const handleUpdate = (e) => {
        e.preventDefault();
        if (!form || !loadedPatientId) return;

        setError(null);
        setSuccessMsg(null);

        const check = validatePatientForm(form);
        if (check.error) {
            setError(check.error);
            return;
        }

        const payload = {
            PatientID: loadedPatientId,
            PatientName: form.PatientName.trim(),
            Gender: form.Gender,
            City: form.City.trim(),
            Department: form.Department,
            AdmissionDate: form.AdmissionDate,
            Diagnosis: form.Diagnosis.trim(),
            DoctorAssigned: form.DoctorAssigned.trim(),
            Status: form.Status,
            ...check.values, // Age, LengthOfStay, TreatmentCost as validated numbers
        };

        const changes = getChanges(original, payload);
        if (changes.length === 0) {
            setError('No changes to save. Edit at least one field first.');
            return;
        }

        setPendingUpdate({payload, changes});
    };

    // Step 2: user confirmed, send the request
    const handleConfirmUpdate = async () => {
        if (!pendingUpdate) return;

        try {
            setSubmitting(true);
            const updated = await updatePatient(pendingUpdate.payload);
            setPatients((prev) =>
                prev.map((p) => (p.PatientID === updated.PatientID ? updated : p)),
            );
            setOriginal(updated);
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
            setPendingUpdate(null);
        }
    };

    const handleCancelUpdate = () => {
        if (!submitting) setPendingUpdate(null);
    };

    const changeCount = pendingUpdate?.changes.length ?? 0;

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
                        <Search size={15} aria-hidden="true"/>
                        <span>{loadingLookup ? 'Searching...' : 'Load Record'}</span>
                    </button>
                </div>
            </form>

            {error && (
                <div role="alert" className="alert alert-error">
                    <div className="alert-content">
                        <AlertCircle size={16} className="alert-icon" aria-hidden="true"/>
                        <span>{error}</span>
                    </div>
                </div>
            )}

            {successMsg && (
                <div role="status" className="alert alert-success">
                    <div className="alert-content">
                        <CheckCircle2 size={16} className="alert-icon" aria-hidden="true"/>
                        <span>{successMsg}</span>
                    </div>
                </div>
            )}

            {form && loadedPatientId && (
                /* noValidate: let validatePatientForm show our alert instead of browser tooltips */
                <form onSubmit={handleUpdate} noValidate className="form-card">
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
                                    <option key={city} value={city}/>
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
                            <Save size={15} aria-hidden="true"/>
                            <span>{submitting ? 'Updating...' : 'Save Changes'}</span>
                        </button>
                    </div>
                </form>
            )}

            <ConfirmDialog
                open={pendingUpdate !== null}
                variant="primary"
                title={`Save changes to ${pendingUpdate?.payload.PatientID ?? 'this record'}?`}
                message={`Review the ${changeCount} change${
                    changeCount === 1 ? '' : 's'
                } below before they are saved to the database.`}
                details={pendingUpdate?.changes ?? []}
                confirmLabel="Save changes"
                loadingLabel="Updating..."
                loading={submitting}
                onConfirm={handleConfirmUpdate}
                onCancel={handleCancelUpdate}
            />
        </div>
    );
}