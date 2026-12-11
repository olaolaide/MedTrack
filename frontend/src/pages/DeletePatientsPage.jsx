import {useCallback, useEffect, useMemo, useState} from 'react';
import {AlertCircle, CheckCircle2, Trash2} from 'lucide-react';
import PatientTable from '../components/PatientTable.jsx';
import {PATIENT_STATUSES, UK_CITIES} from '../utils/helper.js';
import {
  deletePatients,
  getAllPatients,
  previewDelete,
} from '../services/patientService.js';

/**
 * Subtask 2.4: Component for deleting patient records by City and Status
 * via Axios POST /api/patients/delete (Subtask 1.7).
 */
export default function DeletePatientsPage() {
  const [allPatients, setAllPatients] = useState([]);
  const [previewInfo, setPreviewInfo] = useState({
    total: 0,
    byDepartment: [],
    records: [],
  });
  const [city, setCity] = useState('London');
  const [status, setStatus] = useState('Discharged');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const loadPreview = useCallback(async (targetCity, targetStatus) => {
    if (!targetCity.trim()) {
      setPreviewInfo({total: 0, byDepartment: [], records: []});
      return;
    }
    try {
      setError(null);
      const preview = await previewDelete(targetCity.trim(), targetStatus);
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
      });
    } catch (err) {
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

  useEffect(() => {
    void loadPreview(city, status);
  }, [city, status, loadPreview]);

  const availableCities = useMemo(() => {
    const unique = new Set(UK_CITIES);
    for (const p of allPatients) {
      if (p.City) unique.add(p.City);
    }
    return Array.from(unique).sort();
  }, [allPatients]);

  const handleDelete = async (e) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (!city.trim()) {
      setError('Please enter or select a city.');
      return;
    }

    try {
      setDeleting(true);
      const response = await deletePatients(city.trim(), status);
      setResult(response);
      await loadPreview(city.trim(), status);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to delete patient records.',
      );
    } finally {
      setDeleting(false);
    }
  };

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

      <form onSubmit={handleDelete} className="query-bar">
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
              <option key={c} value={c} />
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
            disabled={deleting || previewInfo.total === 0}
            className="button button-danger button-full"
          >
            <Trash2 size={15} aria-hidden="true" />
            <span>
              {deleting
                ? 'Deleting...'
                : `Delete ${previewInfo.total} Matching Record${
                    previewInfo.total === 1 ? '' : 's'
                  }`}
            </span>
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

      {result && (
        <div role="status" className="alert alert-success">
          <div className="alert-content">
            <CheckCircle2 size={16} className="alert-icon" aria-hidden="true" />
            <span>
              Deleted <strong>{result.deletedCount}</strong> record
              {result.deletedCount === 1 ? '' : 's'} for{' '}
              <strong>
                {city.trim()} · {status}
              </strong>
              .
            </span>
          </div>
        </div>
      )}

      <div className="section-meta-bar">
        <span className="section-meta-title">
          Matching records preview ({previewInfo.total})
        </span>
        <span className="section-meta-sub">
          {city || '—'} · {status}
        </span>
      </div>

      <PatientTable
        records={previewInfo.records}
        emptyMessage={`No patient records currently match City "${city}" and Status "${status}".`}
      />
    </div>
  );
}
