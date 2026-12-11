import {useCallback, useEffect, useState} from 'react';
import {AlertCircle, CheckCircle2, PoundSterling, Search} from 'lucide-react';
import PatientTable from '../components/PatientTable.jsx';
import {DEPARTMENTS, formatCurrencyGBP} from '../utils/helper.js';
import {getPatientsByAverageCost} from '../services/patientService.js';

/**
 * Subtask 2.6: Component displaying all patient records (all 12 columns) when a
 * user-entered Department's average TreatmentCost exceeds a threshold via Axios GET /api/patients/high-avg-cost (Subtask 1.10).
 */
export default function AvgCostPage() {
  const [departmentInput, setDepartmentInput] = useState('Oncology');
  const [thresholdInput, setThresholdInput] = useState('5000');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const runQuery = useCallback(async (dept, threshold) => {
    try {
      setLoading(true);
      setError(null);
      const response = await getPatientsByAverageCost(dept, threshold);
      const patients = Array.isArray(response?.data) ? response.data : [];
      const averageTreatmentCost = Number(response?.averageTreatmentCost ?? 0);
      setResult({
        department: dept,
        threshold,
        averageTreatmentCost,
        conditionMet: averageTreatmentCost > threshold && patients.length > 0,
        patients,
        emptyDepartment: false,
      });
    } catch (err) {
      if (err?.response?.status === 404) {
        setResult({
          department: dept,
          threshold,
          averageTreatmentCost: 0,
          conditionMet: false,
          patients: [],
          emptyDepartment: true,
        });
      } else {
        setError(
          err?.response?.data?.message ||
            err?.message ||
            'Unable to evaluate average cost query.',
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void runQuery('Oncology', 5000);
  }, [runQuery]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!departmentInput.trim()) {
      setError('Please enter a department name.');
      return;
    }
    const parsedThreshold = Number(thresholdInput);
    if (Number.isNaN(parsedThreshold) || parsedThreshold < 0) {
      setError('Average treatment cost threshold must be 0 or greater.');
      return;
    }
    void runQuery(departmentInput.trim(), parsedThreshold);
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Department average cost filter</h1>
          <p>
            Display all patient records (all 12 columns) when the
            department&apos;s average treatment cost exceeds your specified
            threshold.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="query-bar">
        <div className="form-field col-span-5">
          <label htmlFor="avg-cost-dept">Department</label>
          <input
            id="avg-cost-dept"
            type="text"
            list="avg-cost-dept-list"
            value={departmentInput}
            onChange={(e) => setDepartmentInput(e.target.value)}
            placeholder="e.g. Oncology"
            className="form-input"
          />
          <datalist id="avg-cost-dept-list">
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept} />
            ))}
          </datalist>
        </div>

        <div className="form-field col-span-4">
          <label htmlFor="avg-cost-threshold">
            Average Treatment Cost greater than (£)
          </label>
          <input
            id="avg-cost-threshold"
            type="number"
            min={0}
            step={100}
            required
            value={thresholdInput}
            onChange={(e) => setThresholdInput(e.target.value)}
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
            <span>{loading ? 'Evaluating...' : 'Check & Display Records'}</span>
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
        <>
          {result.emptyDepartment ? (
            <div className="empty-panel">
              <p>
                No records found for department{' '}
                <strong>{result.department}</strong>.
              </p>
            </div>
          ) : result.conditionMet ? (
            <div className="alert alert-success">
              <div className="alert-content">
                <CheckCircle2
                  size={16}
                  className="alert-icon"
                  aria-hidden="true"
                />
                <span>
                  Condition met: <strong>{result.department}</strong> average
                  treatment cost is{' '}
                  <strong className="tabular-nums">
                    {formatCurrencyGBP(result.averageTreatmentCost)}
                  </strong>{' '}
                  (&gt; {formatCurrencyGBP(result.threshold)}).
                </span>
              </div>
              <strong className="tabular-nums">
                {result.patients.length} patient records shown
              </strong>
            </div>
          ) : (
            <div className="alert alert-warning">
              <div className="alert-content">
                <PoundSterling
                  size={16}
                  className="alert-icon"
                  aria-hidden="true"
                />
                <span>
                  Condition not met: <strong>{result.department}</strong>{' '}
                  average treatment cost is{' '}
                  <strong className="tabular-nums">
                    {formatCurrencyGBP(result.averageTreatmentCost)}
                  </strong>
                  , which is not greater than{' '}
                  {formatCurrencyGBP(result.threshold)}.
                </span>
              </div>
            </div>
          )}

          <PatientTable
            records={result.patients}
            emptyMessage={
              result.emptyDepartment
                ? `No records exist for "${result.department}".`
                : `Records are hidden because ${result.department}'s average treatment cost (${formatCurrencyGBP(
                    result.averageTreatmentCost,
                  )}) does not exceed ${formatCurrencyGBP(
                    result.threshold,
                  )}. Lower the threshold to display records.`
            }
          />
        </>
      )}
    </div>
  );
}
