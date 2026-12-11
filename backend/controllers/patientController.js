import Patient from '../models/Patient.js';
import {parseDate} from '../config/conversion-helper.js';
import {resetPatientsFromCsv} from '../data/seedHelper.js';

/**
 * Builds a case-insensitive exact-match RegExp from a user-entered string.
 */
function exactInsensitiveRegex(value) {
  const escaped = String(value)
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escaped}$`, 'i');
}

/**
 * Generates the next unique PatientID on the backend based on existing
 * records in the PatientData collection (e.g. UKH-1061 or P-1001).
 */
async function generateNextPatientId() {
  const existing = await Patient.find({}, {PatientID: 1, _id: 0}).lean();

  let prefix = 'UKH-';
  let maxNumber = 1000;
  let minWidth = 4;

  for (const doc of existing) {
    const id = String(doc.PatientID || '').trim();
    const match = id.match(/^([A-Za-z-]+?)(\d+)$/);
    if (!match) continue;

    const [, docPrefix, numStr] = match;
    const num = Number(numStr);
    if (!Number.isNaN(num) && num >= maxNumber) {
      maxNumber = num;
      prefix = docPrefix;
      minWidth = Math.max(minWidth, numStr.length);
    } else if (!Number.isNaN(num) && existing.length === 1) {
      maxNumber = num;
      prefix = docPrefix;
      minWidth = numStr.length;
    }
  }

  let nextNum = maxNumber + 1;
  let candidate = `${prefix}${String(nextNum).padStart(minWidth, '0')}`;

  // Guarantee uniqueness even under concurrent inserts
  while (await Patient.exists({PatientID: candidate})) {
    nextNum += 1;
    candidate = `${prefix}${String(nextNum).padStart(minWidth, '0')}`;
  }

  return candidate;
}

export const getNextPatientId = async (req, res) => {
  try {
    const nextPatientId = await generateNextPatientId();
    res.status(200).json({
      success: true,
      nextPatientId,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getAllPatients = async (req, res) => {
  try {
    const patients = await Patient.find({}).sort({PatientID: 1}).lean();
    res.status(200).json({
      success: true,
      count: patients.length,
      data: patients,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Subtask 1.5: POST /api/patients — Add a new patient record (all 12 fields) to PatientData
export const addPatient = async (req, res) => {
  try {
    const {
      PatientID,
      PatientName,
      Age,
      Gender,
      City,
      Department,
      AdmissionDate,
      Diagnosis,
      DoctorAssigned,
      Status,
      LengthOfStay,
      TreatmentCost,
    } = req.body;

    // Validate and convert AdmissionDate
    const parsedDate = parseDate(AdmissionDate);

    if (!parsedDate) {
      return res.status(400).json({
        success: false,
        message: 'Invalid AdmissionDate. Use DD/MM/YYYY or YYYY-MM-DD',
      });
    }

    // Use provided PatientID or generate one automatically on the backend
    const resolvedPatientID =
      typeof PatientID === 'string' && PatientID.trim().length > 0
        ? PatientID.trim()
        : await generateNextPatientId();

    // Check whether PatientID already exists
    const existingPatient = await Patient.findOne({PatientID: resolvedPatientID});

    if (existingPatient) {
      return res.status(409).json({
        success: false,
        message: 'Patient ID already exists',
      });
    }

    const newPatient = new Patient({
      PatientID: resolvedPatientID,
      PatientName,
      Age,
      Gender,
      City,
      Department,
      AdmissionDate: parsedDate,
      Diagnosis,
      DoctorAssigned,
      Status,
      LengthOfStay,
      TreatmentCost,
    });

    const savedPatient = await newPatient.save();

    res.status(201).json({
      success: true,
      message: 'Patient added successfully',
      data: savedPatient,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Subtask 1.6: POST /api/patients/update — Update a single patient record by PatientID
export const updatePatient = async (req, res) => {
  try {
    const {PatientID, ...updateData} = req.body;

    if (!PatientID) {
      return res.status(400).json({
        success: false,
        message: 'PatientID is required',
      });
    }

    const allowedFields = [
      'PatientName',
      'Age',
      'Gender',
      'City',
      'Department',
      'AdmissionDate',
      'Diagnosis',
      'DoctorAssigned',
      'Status',
      'LengthOfStay',
      'TreatmentCost',
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        updates[field] = updateData[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No changes were provided',
      });
    }

    if (updates.AdmissionDate !== undefined) {
      const parsedDate = parseDate(updates.AdmissionDate);

      if (!parsedDate) {
        return res.status(400).json({
          success: false,
          message: 'Invalid AdmissionDate. Use DD/MM/YYYY or YYYY-MM-DD',
        });
      }

      updates.AdmissionDate = parsedDate;
    }

    const updatedPatient = await Patient.findOneAndUpdate(
      {PatientID},
      {$set: updates},
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedPatient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Patient updated successfully',
      data: updatedPatient,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const getPatientById = async (req, res) => {
  try {
    const {patientID} = req.params;

    const patient = await Patient.findOne({
      PatientID: patientID,
    });

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Patient loaded successfully',
      data: patient,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Subtask 1.7: POST /api/patients/delete — Delete patient records matching a given City and Status
export const deletePatient = async (req, res) => {
  try {
    const rawCity = req.body.City ?? req.body.city;
    const rawStatus = req.body.Status ?? req.body.status;
    const City = typeof rawCity === 'string' ? rawCity.trim() : '';
    const Status = typeof rawStatus === 'string' ? rawStatus.trim() : '';

    if (!City || !Status) {
      return res.status(400).json({
        success: false,
        message: 'City and Status are required',
      });
    }

    const result = await Patient.deleteMany({
      City: exactInsensitiveRegex(City),
      Status: exactInsensitiveRegex(Status),
    });

    res.status(200).json({
      success: true,
      message: `${result.deletedCount} patient(s) deleted successfully`,
      deletedCount: result.deletedCount,
      city: City,
      status: Status,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Subtask 1.8: GET /api/stats/:department — Total TreatmentCost and average LengthOfStay for a Department
export const getDepartmentStats = async (req, res) => {
  try {
    const {department} = req.params;

    const result = await Patient.aggregate([
      {
        $match: {
          Department: exactInsensitiveRegex(department),
        },
      },
      {
        $group: {
          _id: '$Department',
          NumberOfPatients: {$sum: 1},
          TotalTreatmentCost: {$sum: '$TreatmentCost'},
          AverageLengthOfStay: {$avg: '$LengthOfStay'},
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Subtask 1.9: GET /api/patients/long-stay — First 10 records where LengthOfStay > minStay for a Department
export const getLongStayPatients = async (req, res) => {
  try {
    const {department, minStay} = req.query;

    if (
      !department ||
      !String(department).trim() ||
      minStay === undefined ||
      minStay === '' ||
      !Number.isFinite(Number(minStay))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Department and valid minimum stay are required',
      });
    }

    const patients = await Patient.find({
      Department: exactInsensitiveRegex(department),
      LengthOfStay: {
        $gt: Number(minStay),
      },
    })
      .sort({LengthOfStay: -1})
      .limit(10);

    res.status(200).json({
      success: true,
      count: patients.length,
      data: patients,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Subtask 1.10: GET /api/patients/high-avg-cost — All records (all 12 fields) if Department avg TreatmentCost > threshold
export const getPatientsByAverageCost = async (req, res) => {
  try {
    const {department, minAverageCost} = req.query;

    if (
      !department ||
      !String(department).trim() ||
      minAverageCost === undefined ||
      minAverageCost === '' ||
      !Number.isFinite(Number(minAverageCost))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Department and valid average cost are required',
      });
    }

    const deptRegex = exactInsensitiveRegex(department);
    const threshold = Number(minAverageCost);

    const result = await Patient.aggregate([
      {
        $match: {
          Department: deptRegex,
        },
      },
      {
        $group: {
          _id: '$Department',
          AverageTreatmentCost: {
            $avg: '$TreatmentCost',
          },
        },
      },
    ]);

    if (result.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No patients found for this department',
      });
    }

    const averageCost = result[0].AverageTreatmentCost;

    if (averageCost <= threshold) {
      return res.status(200).json({
        success: true,
        message:
          'Department average treatment cost does not exceed the specified value',
        averageTreatmentCost: averageCost,
        count: 0,
        data: [],
      });
    }

    const patients = await Patient.find({
      Department: deptRegex,
    });

    res.status(200).json({
      success: true,
      message:
        'Department average treatment cost exceeds the specified value',
      averageTreatmentCost: averageCost,
      count: patients.length,
      data: patients,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Subtask 1.11: GET /api/summary — Number of patients, avg LengthOfStay, and total TreatmentCost per Department
export const getDepartmentSummary = async (req, res) => {
  try {
    const summary = await Patient.aggregate([
      {
        $group: {
          _id: '$Department',
          NumberOfPatients: {$sum: 1},
          AverageLengthOfStay: {$avg: '$LengthOfStay'},
          TotalTreatmentCost: {$sum: '$TreatmentCost'},
        },
      },
      {
        $sort: {
          NumberOfPatients: -1,
        },
      },
    ]);

    const totalPatients = summary.reduce(
      (total, dept) => total + dept.NumberOfPatients,
      0,
    );

    const totalTreatmentCost = summary.reduce(
      (total, dept) => total + dept.TotalTreatmentCost,
      0,
    );

    const totalPatientDays = summary.reduce(
      (total, dept) => total + dept.AverageLengthOfStay * dept.NumberOfPatients,
      0,
    );

    const hospitalAverageStay =
      totalPatients > 0 ? totalPatientDays / totalPatients : 0;

    const hospitalCostPerPatient =
      totalPatients > 0 ? totalTreatmentCost / totalPatients : 0;

    const departments = summary.map((dept) => ({
      Department: dept._id,
      NumberOfPatients: dept.NumberOfPatients,
      PatientShare:
        totalPatients > 0 ? (dept.NumberOfPatients / totalPatients) * 100 : 0,
      AverageLengthOfStay: dept.AverageLengthOfStay,
      TotalTreatmentCost: dept.TotalTreatmentCost,
      CostPerPatient:
        dept.NumberOfPatients > 0
          ? dept.TotalTreatmentCost / dept.NumberOfPatients
          : 0,
    }));

    return res.status(200).json({
      success: true,
      data: {
        departments,
        totals: {
          NumberOfPatients: totalPatients,
          PatientShare: totalPatients > 0 ? 100 : 0,
          AverageLengthOfStay: hospitalAverageStay,
          TotalTreatmentCost: totalTreatmentCost,
          CostPerPatient: hospitalCostPerPatient,
        },
      },
    });
  } catch (error) {
    console.error('[getDepartmentSummary] Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve department summary',
    });
  }
};

// Supporting endpoint: Preview patient records matching City and Status prior to Subtask 1.7 delete
export const previewDelete = async (req, res) => {
  try {
    const {city, status} = req.query;
    if (!city || !String(city).trim() || !status || !String(status).trim()) {
      return res
        .status(400)
        .json({success: false, message: 'City and Status are required'});
    }
    const filter = {
      City: exactInsensitiveRegex(city),
      Status: exactInsensitiveRegex(status),
    };
    const [total, byDepartment, matches] = await Promise.all([
      Patient.countDocuments(filter),
      Patient.aggregate([
        {$match: filter},
        {$group: {_id: '$Department', count: {$sum: 1}}},
        {$sort: {count: -1}},
      ]),
      Patient.find(filter).limit(50),
    ]);
    res.status(200).json({
      success: true,
      total,
      byDepartment,
      sample: matches.slice(0, 3),
      data: matches,
    });
  } catch (error) {
    res.status(500).json({success: false, message: error.message});
  }
};

export const resetPatients = async (req, res) => {
  try {
    const count = await resetPatientsFromCsv();
    res.status(200).json({
      success: true,
      message: 'Dataset reset successfully from UKHospitalData.csv',
      count,
    });
  } catch (error) {
    const status = error.message?.includes('not found') ? 404 : 500;
    res.status(status).json({
      success: false,
      message: error.message,
    });
  }
};
