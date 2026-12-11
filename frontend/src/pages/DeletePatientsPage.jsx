import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AlertCircle, CheckCircle2, Trash2} from 'lucide-react';
import PatientTable from '../components/PatientTable.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import {PATIENT_STATUSES, UK_CITIES, formatNumber} from '../utils/helper.js';
import {
    deletePatients,
    getAllPatients,
    previewDelete,
} from '../services/patientService.js';

const PREVIEW_DEBOUNCE_MS = 300;

// forCity / forStatus record which filter the preview was loaded for, so the
// delete button stays disabled while the preview is out of date.
const EMPTY_PREVIEW = {
    total: 0,
    byDepartment: [],
    records: [],
    forCity: null,
    forStatus: null,
};

const plural = (count, word) => `${formatNumber(count)} ${word}${count === 1 ? '' : 's'}`;

/**
 * Subtask 2.4: Component for deleting patient records by City and Status
 * via Axios POST /api/patients/delete (Subtask 1.7).
 * A danger confirmation dialog summarises exactly what will be removed.
 */
export default function DeletePatientsPage() {
    const [allPatients, setAllPatients] = useState([]);
    const [previewInfo, setPreviewInfo] = useState(EMPTY_PREVIEW);
    const [city, setCity] = useState('London');
    const [status, setStatus] = useState('Discharged');
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState(null);
    const [result, setResult] = useState(null);
    const [pendingDelete, setPendingDelete] = useState(null);

    // Ignore preview responses that arrive after a newer request was started
    const requestIdRef = useRef(0);

    const loadPreview = useCallback(async (targetCity, targetStatus) => {
        const requestId = ++requestIdRef.current;
        const trimmedCity = targetCity.trim();

        if (!trimmedCity) {
            setPreviewInfo({
                ...EMPTY_PREVIEW,
                forCity: '',
                forStatus: targetStatus,
            });
            return;
        }

        try {
            setError(null);
            const preview = await previewDelete(trimmedCity, targetStatus);
            if (requestId !== requestIdRef.current) return;

            const records = Array.isArray(preview?.data)
                ? preview.data
                : Array.isArray(preview?.sample)
                    ? preview.sample
                    : [];
            setPreviewInfo({
                total: Number(preview?.total ?? records.length),
                byDepartment: Array.isArray(preview?.byDepartment)
                    ? preview.byDepartment
                    : [],
                records,
                forCity: trimmedCity,
                forStatus: targetStatus,
            });
        } catch (err) {
            if (requestId !== requestIdRef.current) return;
            setError(
                err?.response?.data?.message ||
                err?.message ||
                'Unable to load matching patient records.',
            );
        }
    }, []);

    useEffect(() => {
        getAllPatients()
            .then((records) => {
                setAllPatients(Array.isArray(records) ? records : []);
            })
            .catch(() => {
                // Fallback to static UK_CITIES datalist
            });
    }, []);

    // Debounced so typing a city does not fire a request per keystroke
    useEffect(() => {
        const timer = setTimeout(() => {
            void loadPreview(city, status);
        }, PREVIEW_DEBOUNCE_MS);
        return () => clearTimeout(timer);
    }, [city, status, loadPreview]);

    const availableCities = useMemo(() => {
        const unique = new Set(UK_CITIES);
        for (const p of allPatients) {
            if (p.City) unique.add(p.City);
        }
        return Array.from(unique).sort();
    }, [allPatients]);

    const previewIsCurrent =
        previewInfo.forCity === city.trim() && previewInfo.forStatus === status;

    // Step 1: validate, then ask for confirmation
    const handleDeleteRequest = (e) => {
        e.preventDefault();
        setError(null);
        setResult(null);

        if (!city.trim()) {
            setError('Please enter or select a city.');
            return;
        }
        if (!previewIsCurrent || previewInfo.total === 0) return;

        setPendingDelete({
            city: city.trim(),
            status,
            total: previewInfo.total,
            departments: previewInfo.byDepartment.length,
        });
    };

    // Step 2: user confirmed, send the request
    const handleConfirmDelete = async () => {
        if (!pendingDelete) return;
        const {city: targetCity, status: targetStatus} = pendingDelete;

        try {
            setDeleting(true);
            const response = await deletePatients(targetCity, targetStatus);
            setResult({...response, city: targetCity, status: targetStatus});
            await loadPreview(targetCity, targetStatus);
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                'Failed to delete patient records.',
            );
        } finally {
            setDeleting(false);
            setPendingDelete(null);
        }
    };

    const handleCancelDelete = () => {
        if (!deleting) setPendingDelete(null);
    };

    const buttonLabel = deleting
        ? 'Deleting...'
        : !previewIsCurrent
            ? 'Updating preview...'
            : `Delete ${plural(previewInfo.total, 'Matching Record')}`;

    return (
        <div className="page-stack">
            <div className="page-header">
                <div>
                    <h1>Delete records by city &amp; status</h1>
                    <p>
                        Remove patient records matching a specific city and admission
                        status. Matching records are previewed below before deletion.
                    </p>
                </div>
            </div>

            <form onSubmit={handleDeleteRequest} className="query-bar">
                <div className="form-field col-span-4">
                    <label htmlFor="del-city">City</label>
                    <input
                        id="del-city"
                        type="text"
                        list="del-cities-list"
                        value={city}
                        onChange={(e) => {
                            setCity(e.target.value);
                            setResult(null);
                        }}
                        placeholder="e.g. London"
                        className="form-input"
                    />
                    <datalist id="del-cities-list">
                        {availableCities.map((c) => (
                            <option key={c} value={c}/>
                        ))}
                    </datalist>
                </div>

                <div className="form-field col-span-4">
                    <label htmlFor="del-status">Status</label>
                    <select
                        id="del-status"
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            setResult(null);
                        }}
                        className="form-select"
                    >
                        {PATIENT_STATUSES.map((s) => (
                            <option key={s} value={s}>
                                {s}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="col-span-4">
                    <button
                        type="submit"
                        disabled={deleting || !previewIsCurrent || previewInfo.total === 0}
                        className="button button-danger button-full"
                    >
                        <Trash2 size={15} aria-hidden="true"/>
                        <span>{buttonLabel}</span>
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

            {result && (
                <div role="status" className="alert alert-success">
                    <div className="alert-content">
                        <CheckCircle2 size={16} className="alert-icon" aria-hidden="true"/>
                        <span>
              Deleted <strong>{result.deletedCount}</strong> record
                            {result.deletedCount === 1 ? '' : 's'} for{' '}
                            <strong>
                {result.city} · {result.status}
              </strong>
              .
            </span>
                    </div>
                </div>
            )}

            <div className="section-meta-bar">
        <span className="section-meta-title">
          Matching records preview ({formatNumber(previewInfo.total)})
        </span>
                <span className="section-meta-sub">
          {city || '—'} · {status}
                    {previewInfo.total > previewInfo.records.length
                        ? ` · showing first ${previewInfo.records.length}`
                        : ''}
        </span>
            </div>

            <PatientTable
                records={previewInfo.records}
                emptyMessage={`No patient records currently match City "${city}" and Status "${status}".`}
            />

            <ConfirmDialog
                open={pendingDelete !== null}
                variant="danger"
                title={`Delete ${plural(pendingDelete?.total ?? 0, 'patient record')}?`}
                message="This permanently removes every matching record from the PatientData collection. This action cannot be undone."
                details={
                    pendingDelete
                        ? [
                            {label: 'City', value: pendingDelete.city},
                            {label: 'Status', value: pendingDelete.status},
                            {
                                label: 'Records to delete',
                                value: formatNumber(pendingDelete.total),
                            },
                            {
                                label: 'Departments affected',
                                value: formatNumber(pendingDelete.departments),
                            },
                        ]
                        : []
                }
                confirmLabel={`Delete ${plural(pendingDelete?.total ?? 0, 'record')}`}
                loadingLabel="Deleting..."
                loading={deleting}
                onConfirm={handleConfirmDelete}
                onCancel={handleCancelDelete}
            />
        </div>
    );
}