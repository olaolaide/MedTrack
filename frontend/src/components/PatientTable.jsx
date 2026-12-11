import {
    formatCurrencyGBP,
    formatDateInput,
    getDepartmentColor,
} from '../utils/helper.js';

function getStatusClass(status) {
    switch (status) {
        case 'Admitted':
            return 'status-admitted';
        case 'Under Treatment':
            return 'status-treatment';
        case 'Discharged':
            return 'status-discharged';
        default:
            return '';
    }
}

export default function PatientTable({
                                         records,
                                         emptyMessage = 'No patient records match this query.',
                                     }) {
    if (!records || records.length === 0) {
        return (
            <div className="empty-panel">
                <h2>No records found</h2>
                <p>{emptyMessage}</p>
            </div>
        );
    }

    return (
        <div className="table-panel">
            <div className="table-scroll">
                <table className="data-table">
                    <thead>
                    <tr>
                        <th>Patient ID</th>
                        <th>Patient Name</th>
                        <th className="numeric">Age</th>
                        <th>Gender</th>
                        <th>City</th>
                        <th>Department</th>
                        <th>Admission Date</th>
                        <th>Diagnosis</th>
                        <th>Doctor Assigned</th>
                        <th>Status</th>
                        <th className="numeric">Stay (Days)</th>
                        <th className="numeric">Treatment Cost</th>
                    </tr>
                    </thead>
                    <tbody>
                    {records.map((patient) => (
                        <tr key={patient.PatientID}>
                            <td className="font-mono-num">{patient.PatientID}</td>
                            <td>
                                <strong>{patient.PatientName}</strong>
                            </td>
                            <td className="numeric">{patient.Age}</td>
                            <td>{patient.Gender}</td>
                            <td>{patient.City}</td>
                            <td>
                  <span className="department-name">
                    <span
                        className="dept-square"
                        style={{
                            backgroundColor: getDepartmentColor(patient.Department),
                        }}
                        aria-hidden="true"
                    />
                    <span>{patient.Department}</span>
                  </span>
                            </td>
                            <td className="font-mono-num">
                                {formatDateInput(patient.AdmissionDate)}
                            </td>
                            <td className="truncate-cell" title={patient.Diagnosis}>
                                {patient.Diagnosis}
                            </td>
                            <td>{patient.DoctorAssigned}</td>
                            <td className={getStatusClass(patient.Status)}>
                                {patient.Status}
                            </td>
                            <td className="numeric">
                                <strong>{patient.LengthOfStay}</strong>
                            </td>
                            <td className="numeric">
                                <strong>{formatCurrencyGBP(patient.TreatmentCost)}</strong>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
