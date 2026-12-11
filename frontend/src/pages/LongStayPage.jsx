import {useCallback, useEffect, useState} from 'react';
import {Clock, Search} from 'lucide-react';
import PatientTable from '../components/PatientTable.jsx';
import {DEPARTMENTS} from '../utils/helper.js';
import {
  getDepartmentSummary,
  getLongStayPatients,
} from '../services/patientService.js';

/**
 * Subtask 2.5: Component displaying up to the first 10 patient records where
 * LengthOfStay > user-entered value for a selected Department via Axios GET /api/patients/long-stay (Subtask 1.9).
 */
export default function LongStayPage() {
  const [department, setDepartment] = useState('Oncology');
  const [availableDepts, setAvailableDepts] = useState(DEPARTMENTS);
  const [minDaysInput, setMinDaysInput] = useState('5');
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [appliedFilter, setAppliedFilter] = useState({
    department: 'Oncology',
    minDays: 5,
  });

  useEffect(() => {
    getDepartmentSummary()
      .then((summary) => {
        const liveDepts = (summary?.departments ?? [])
          .map((d) => d.Department)
          .filter(Boolean);
        if (liveDepts.length > 0) {
          setAvailableDepts(
            Array.from(new Set([...DEPARTMENTS, ...liveDepts])).sort(),
          );
        }
      })
      .catch(() => {
        // Keep default DEPARTMENTS list
      });
  }, []);

  const runQuery = useCallback(async (dept, minDays) => {
    try {
      setLoading(true);
      setError(null);
      const data = await getLongStayPatients(dept, minDays);
      setRecords(Array.isArray(data) ? data : []);
      setAppliedFilter({department: dept, minDays});
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to query long stay records.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void runQuery('Oncology', 5);
  }, [runQuery]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const parsed = Number(minDaysInput);
    if (Number.isNaN(parsed) || parsed < 0) {
      setError('Minimum length of stay must be 0 or greater.');
      return;
    }
    void runQuery(department, parsed);
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Long stay patients (first 10)</h1>
          <p>
            Display up to the first 10 patient records where Length of Stay is
            greater than your entered number of days for a selected department.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="query-bar">
        <div className="form-field col-span-5">
          <label htmlFor="long-stay-dept">Select Department</label>
          <select
            id="long-stay-dept"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="form-select"
          >
            {availableDepts.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field col-span-4">
          <label htmlFor="long-stay-days">
            Length of Stay greater than (days)
          </label>
          <input
            id="long-stay-days"
            type="number"
            min={0}
            step={1}
            required
            value={minDaysInput}
            onChange={(e) => setMinDaysInput(e.target.value)}
            className="form-input tabular-nums"
          />
        </div>

        <div className="col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="button button-full"
          >
            <Search size={15} aria-hidden="true" />
            <span>{loading ? 'Querying...' : 'Find Records'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="alert alert-error">
          <span>{error}</span>
        </div>
      )}

      <div className="section-meta-bar">
        <span className="section-meta-title">
          <Clock size={16} color="#0f62fe" aria-hidden="true" />
          <span>
            Showing {records.length} record{records.length === 1 ? '' : 's'}{' '}
            (max 10)
          </span>
        </span>
        <span className="section-meta-sub">
          {appliedFilter.department} · LengthOfStay &gt; {appliedFilter.minDays}{' '}
          days
        </span>
      </div>

      <PatientTable
        records={records}
        emptyMessage={`No patients in ${appliedFilter.department} have a Length of Stay greater than ${appliedFilter.minDays} days.`}
      />
    </div>
  );
}
