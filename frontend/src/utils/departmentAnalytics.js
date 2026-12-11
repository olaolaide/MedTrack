const normalizeDepartment = (dept) => ({
  ...dept,
  Department: dept.Department ?? dept.department ?? 'Unknown',
  NumberOfPatients: Number(dept.NumberOfPatients ?? dept.patientCount ?? 0),
  PatientShare: Number(dept.PatientShare ?? dept.sharePercent ?? 0),
  AverageLengthOfStay: Number(
    dept.AverageLengthOfStay ?? dept.avgLengthOfStay ?? 0,
  ),
  TotalTreatmentCost: Number(
    dept.TotalTreatmentCost ?? dept.totalTreatmentCost ?? 0,
  ),
  CostPerPatient: Number(dept.CostPerPatient ?? dept.avgCostPerPatient ?? 0),
});

export const getDepartmentAnalytics = (summary) => {
  const rawDepartments = summary?.departments ?? [];
  const totals = summary?.totals ?? summary ?? {};

  if (!rawDepartments.length) {
    return null;
  }

  const departments = rawDepartments.map(normalizeDepartment);

  const sortBy = (key, order = 'desc') =>
    [...departments].sort((a, b) =>
      order === 'desc' ? b[key] - a[key] : a[key] - b[key],
    );

  const deptsByStay = sortBy('AverageLengthOfStay');
  const deptsByCost = sortBy('TotalTreatmentCost');
  const deptsByCostPerPatient = sortBy('CostPerPatient', 'asc');
  const deptsByCaseload = sortBy('NumberOfPatients');

  const longestStayDept = deptsByStay[0];
  const highestCostDept = deptsByCost[0];
  const lowestCostPerPatientDept = deptsByCostPerPatient[0];
  const secondLowestCostDept = deptsByCostPerPatient[1] ?? null;

  const topTwoDepts = deptsByCaseload.slice(0, 2);

  const topTwoShare = topTwoDepts
    .reduce((total, dept) => total + dept.PatientShare, 0)
    .toFixed(1);

  const rawTotalCost =
    totals.TotalTreatmentCost ?? totals.overallTotalCost ?? 0;
  const totalCost = Math.max(Number(rawTotalCost) || 0, 1);

  const topTwoCostShare = (
    (topTwoDepts.reduce(
      (total, dept) => total + dept.TotalTreatmentCost,
      0,
    ) /
      totalCost) *
    100
  ).toFixed(1);

  const longestCostShare = (
    (longestStayDept.TotalTreatmentCost / totalCost) *
    100
  ).toFixed(1);

  const maxStay = Math.max(
    ...deptsByStay.map((dept) => Math.round(dept.AverageLengthOfStay)),
    1,
  );

  return {
    deptsByStay,
    deptsByCost,
    deptsByCostPerPatient,
    deptsByCaseload,
    longestStayDept,
    highestCostDept,
    lowestCostPerPatientDept,
    secondLowestCostDept,
    topTwoDepts,
    topTwoShare,
    topTwoCostShare,
    longestCostShare,
    maxStay,
    totalPatients: Number(
      totals.NumberOfPatients ?? totals.totalPatients ?? 0,
    ),
    totalTreatmentCost: Number(
      totals.TotalTreatmentCost ?? totals.totalTreatmentCost ?? 0,
    ),
    averageLengthOfStay: Number(
      totals.AverageLengthOfStay ?? totals.averageLengthOfStay ?? 0,
    ),
    averageCostPerPatient: Number(
      totals.CostPerPatient ?? totals.averageCostPerPatient ?? 0,
    ),
  };
};
