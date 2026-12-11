import {useEffect, useState} from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {BarChart3, Clock, PoundSterling, Users} from 'lucide-react';
import StatCard from '../components/StatCard.jsx';
import LoadingState from '../components/LoadingState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import {
  DEPARTMENTS,
  formatCurrencyGBP,
  formatDays,
  formatNumber,
  getDepartmentColor,
} from '../utils/helper.js';
import {
  getDepartmentStats,
  getDepartmentSummary,
} from '../services/patientService.js';

/**
 * Subtask 2.3: Component displaying Total Treatment Cost and Average Length of Stay
 * for a selected Department via Axios GET /api/stats/:department (Subtask 1.8).
 */
export default function DeptStatsPage() {
  const [selectedDept, setSelectedDept] = useState('Oncology');
  const [deptStats, setDeptStats] = useState(null);
  const [hospitalSummary, setHospitalSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = async (dept) => {
    try {
      setLoading(true);
      setError(null);
      const [statsRes, summary] = await Promise.all([
        getDepartmentStats(dept),
        getDepartmentSummary(),
      ]);

      const rawStat = Array.isArray(statsRes) ? statsRes[0] : statsRes;
      const summaryDept = summary?.departments?.find(
        (d) => d.Department?.toLowerCase() === dept.toLowerCase(),
      );

      setDeptStats({
        Department: rawStat?._id ?? rawStat?.Department ?? dept,
        TotalTreatmentCost: Number(
          rawStat?.TotalTreatmentCost ?? summaryDept?.TotalTreatmentCost ?? 0,
        ),
        AverageLengthOfStay: Number(
          rawStat?.AverageLengthOfStay ?? summaryDept?.AverageLengthOfStay ?? 0,
        ),
        NumberOfPatients: Number(
          rawStat?.NumberOfPatients ?? summaryDept?.NumberOfPatients ?? 0,
        ),
        PatientShare: Number(summaryDept?.PatientShare ?? 0),
        CostPerPatient: Number(summaryDept?.CostPerPatient ?? 0),
      });
      setHospitalSummary(summary);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to fetch department stats.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchStats(selectedDept);
  }, [selectedDept]);

  const handleSubmit = (e) => {
    e.preventDefault();
    void fetchStats(selectedDept);
  };

  if (loading && !deptStats) return <LoadingState />;
  if (error && !deptStats) return <ErrorState error={error} />;

  const availableDepartments =
    hospitalSummary?.departments?.length > 0
      ? hospitalSummary.departments.map((d) => d.Department).sort()
      : DEPARTMENTS;

  const deptName = deptStats?.Department ?? selectedDept;
  const totalCost = Number(deptStats?.TotalTreatmentCost ?? 0);
  const avgStay = Number(deptStats?.AverageLengthOfStay ?? 0);
  const patientCount = Number(deptStats?.NumberOfPatients ?? 0);
  const sharePercent = Number(deptStats?.PatientShare ?? 0);
  const costPerPatient =
    Number(deptStats?.CostPerPatient ?? 0) ||
    (patientCount > 0 ? Math.round(totalCost / patientCount) : 0);

  const hospitalTotals = hospitalSummary?.totals ?? {};
  const hospitalAvgStay = Number(hospitalTotals.AverageLengthOfStay ?? 0);
  const hospitalCostPerPatient = Number(hospitalTotals.CostPerPatient ?? 0);

  const deptColor = getDepartmentColor(selectedDept);
  const comparisonData = deptStats
    ? [
        {
          label: `${deptName} Avg`,
          stay: avgStay,
          costPerPatient,
          color: deptColor,
        },
        {
          label: 'Hospital Avg',
          stay: hospitalAvgStay,
          costPerPatient: hospitalCostPerPatient,
          color: '#94a3b8',
        },
      ]
    : [];

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Department statistics</h1>
          <p>
            Inspect total treatment cost and average length of stay for any
            selected hospital department.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="query-bar">
        <div className="form-field col-span-5">
          <label htmlFor="dept-stats-select">Department</label>
          <select
            id="dept-stats-select"
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="form-select"
          >
            {availableDepartments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="button button-full"
          >
            <BarChart3 size={15} aria-hidden="true" />
            <span>{loading ? 'Loading...' : 'Get Department Stats'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="alert alert-error">
          <span>{error}</span>
        </div>
      )}

      {deptStats && (
        <>
          <div className="stats-grid">
            <StatCard
              icon={PoundSterling}
              color="purple"
              label="Total treatment cost"
              value={formatCurrencyGBP(totalCost)}
              detail={`${deptName} total spend`}
            />

            <StatCard
              icon={Clock}
              color="green"
              label="Average length of stay"
              value={formatDays(avgStay)}
              detail={`Hospital avg: ${formatDays(hospitalAvgStay)}`}
            />

            <StatCard
              icon={Users}
              color="blue"
              label="Patients in department"
              value={formatNumber(patientCount)}
              detail={`${sharePercent.toFixed(1)}% of hospital caseload`}
            />

            <StatCard
              icon={BarChart3}
              color="orange"
              label="Average cost per patient"
              value={formatCurrencyGBP(costPerPatient)}
              detail={`Hospital avg: ${formatCurrencyGBP(
                hospitalCostPerPatient,
              )}`}
            />
          </div>

          <div className="charts-grid">
            <div className="panel">
              <h2 className="panel-title">
                Average length of stay vs. hospital benchmark (days)
              </h2>
              <div className="chart-box-stay">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={comparisonData}
                    margin={{top: 10, right: 16, left: 0, bottom: 8}}
                    barSize={44}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#edf0f4"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{fontSize: 12, fill: '#526176'}}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{fontSize: 11, fill: '#5b6b7f'}}
                    />
                    <Tooltip
                      formatter={(val) => [
                        `${Number(val ?? 0).toFixed(1)} days`,
                        'Avg Stay',
                      ]}
                      contentStyle={{
                        borderRadius: '8px',
                        borderColor: '#e4e9f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="stay" radius={[6, 6, 0, 0]}>
                      {comparisonData.map((entry) => (
                        <Cell key={entry.label} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="panel">
              <h2 className="panel-title">
                Average cost per patient vs. hospital benchmark (£)
              </h2>
              <div className="chart-box-stay">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={comparisonData}
                    margin={{top: 10, right: 16, left: 8, bottom: 8}}
                    barSize={44}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#edf0f4"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{fontSize: 12, fill: '#526176'}}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{fontSize: 11, fill: '#5b6b7f'}}
                      tickFormatter={(v) => `£${v}`}
                    />
                    <Tooltip
                      formatter={(val) => [
                        formatCurrencyGBP(Number(val ?? 0)),
                        'Avg Cost / Patient',
                      ]}
                      contentStyle={{
                        borderRadius: '8px',
                        borderColor: '#e4e9f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="costPerPatient" radius={[6, 6, 0, 0]}>
                      {comparisonData.map((entry) => (
                        <Cell key={entry.label} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
