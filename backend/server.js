/**
 * Subtask 1.4: Express web server entry point.
 * Imports the Mongoose model (Subtask 1.2) and the MongoDB connection (Subtask 1.3).
 * All REST routes (Subtasks 1.5 - 1.11 plus supporting endpoints) are defined here.
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import env from './config/env.js';
import Patient from './models/Patient.js';
import {connectDB, disconnectDB} from './config/database.js';
import {resetPatientsFromCsv} from './data/seedHelper.js';
import {
    parseDate,
    exactInsensitive,
    isBlank,
    isNumeric,
} from './config/conversion-helper.js';

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({origin: '*', credentials: false}));
app.use(express.json());

/* ------------------------------------------------------------------ */
/* Helper: generate the next unique PatientID (e.g. UKH-1061)          */

/* ------------------------------------------------------------------ */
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

/* ------------------------------------------------------------------ */
/* Health check                                                        */
/* ------------------------------------------------------------------ */
app.get('/api/health', (req, res) => {
    res.status(200).json({success: true, status: 'ok', collection: Patient.collection.name});
});

/* ------------------------------------------------------------------ */
/* Subtask 1.5: POST /api/patients: add a record (all 12 fields)       */
/* ------------------------------------------------------------------ */
app.post('/api/patients', async (req, res) => {
    const {
        PatientID, PatientName, Age, Gender, City, Department,
        AdmissionDate, Diagnosis, DoctorAssigned, Status, LengthOfStay, TreatmentCost,
    } = req.body;

    const parsedDate = parseDate(AdmissionDate);
    if (!parsedDate) {
        return res.status(400).json({
            success: false,
            message: 'Invalid AdmissionDate. Use DD/MM/YYYY or YYYY-MM-DD',
        });
    }

    const resolvedPatientID = !isBlank(PatientID)
        ? PatientID.trim()
        : await generateNextPatientId();

    if (await Patient.exists({PatientID: resolvedPatientID})) {
        return res.status(409).json({success: false, message: 'Patient ID already exists'});
    }

    // db.PatientData.insertOne({...12 fields})
    const savedPatient = await new Patient({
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
    }).save();

    res.status(201).json({
        success: true,
        message: 'Patient added successfully',
        data: savedPatient,
    });
});

/* ------------------------------------------------------------------ */
/* Subtask 1.6: POST /api/patients/update: update one record by ID     */
/* ------------------------------------------------------------------ */
const UPDATABLE_FIELDS = [
    'PatientName', 'Age', 'Gender', 'City', 'Department', 'AdmissionDate',
    'Diagnosis', 'DoctorAssigned', 'Status', 'LengthOfStay', 'TreatmentCost',
];

app.post('/api/patients/update', async (req, res) => {
    const {PatientID} = req.body;
    if (isBlank(PatientID)) {
        return res.status(400).json({success: false, message: 'PatientID is required'});
    }

    const updates = Object.fromEntries(
        UPDATABLE_FIELDS.filter((f) => req.body[f] !== undefined).map((f) => [f, req.body[f]]),
    );
    if (Object.keys(updates).length === 0) {
        return res.status(400).json({success: false, message: 'No changes were provided'});
    }

    if (updates.AdmissionDate !== undefined) {
        const parsed = parseDate(updates.AdmissionDate);
        if (!parsed) {
            return res.status(400).json({
                success: false,
                message: 'Invalid AdmissionDate. Use DD/MM/YYYY or YYYY-MM-DD',
            });
        }
        updates.AdmissionDate = parsed;
    }

    // db.PatientData.findOneAndUpdate({PatientID}, {$set: updates}, {new: true})
    const updated = await Patient.findOneAndUpdate(
        {PatientID: PatientID.trim()},
        {$set: updates},
        {new: true, runValidators: true},
    );
    if (!updated) {
        return res.status(404).json({success: false, message: 'Patient not found'});
    }
    res.status(200).json({success: true, message: 'Patient updated successfully', data: updated});
});

/* ------------------------------------------------------------------ */
/* Subtask 1.7: POST /api/patients/delete: delete by City and Status   */
/* ------------------------------------------------------------------ */
app.post('/api/patients/delete', async (req, res) => {
    const City = req.body.City ?? req.body.city;
    const Status = req.body.Status ?? req.body.status;
    if (isBlank(City) || isBlank(Status)) {
        return res.status(400).json({success: false, message: 'City and Status are required'});
    }

    // db.PatientData.deleteMany({City: /^city$/i, Status: /^status$/i})
    const result = await Patient.deleteMany({
        City: exactInsensitive(City),
        Status: exactInsensitive(Status),
    });
    res.status(200).json({
        success: true,
        message: `${result.deletedCount} patient(s) deleted successfully`,
        deletedCount: result.deletedCount,
        city: City.trim(),
        status: Status.trim(),
    });
});

/* ------------------------------------------------------------------ */
/* Subtask 1.8: GET /api/stats/:department: total cost + avg stay      */
/* ------------------------------------------------------------------ */
app.get('/api/stats/:department', async (req, res) => {
    // db.PatientData.aggregate([{$match}, {$group}])
    const data = await Patient.aggregate([
        {$match: {Department: exactInsensitive(req.params.department)}},
        {
            $group: {
                _id: '$Department',
                NumberOfPatients: {$sum: 1},
                TotalTreatmentCost: {$sum: '$TreatmentCost'},
                AverageLengthOfStay: {$avg: '$LengthOfStay'},
            },
        },
    ]);
    res.status(200).json({success: true, data});
});

/* ------------------------------------------------------------------ */
/* Static GET routes under /api/patients/*                             */
/* These MUST be registered before '/api/patients/:patientID'          */
/* ------------------------------------------------------------------ */
app.get('/api/patients', async (req, res) => {
    // db.PatientData.find({}).sort({PatientID: 1})
    const patients = await Patient.find({}).sort({PatientID: 1}).lean();
    res.status(200).json({success: true, count: patients.length, data: patients});
});

app.get('/api/patients/next-id', async (req, res) => {
    res.status(200).json({success: true, nextPatientId: await generateNextPatientId()});
});

// Subtask 1.9: first 10 records where LengthOfStay > minStay for a Department
app.get('/api/patients/long-stay', async (req, res) => {
    const {department, minStay} = req.query;
    if (isBlank(department) || !isNumeric(minStay)) {
        return res.status(400).json({
            success: false,
            message: 'Department and valid minimum stay are required',
        });
    }

    // db.PatientData.find({Department, LengthOfStay: {$gt: minStay}}).sort({LengthOfStay: -1}).limit(10)
    const data = await Patient.find({
        Department: exactInsensitive(department),
        LengthOfStay: {$gt: Number(minStay)},
    })
        .sort({LengthOfStay: -1})
        .limit(10)
        .lean();
    res.status(200).json({success: true, count: data.length, data});
});

// Subtask 1.10: all records if Department average TreatmentCost > minAverageCost
app.get('/api/patients/high-avg-cost', async (req, res) => {
    const {department, minAverageCost} = req.query;
    if (isBlank(department) || !isNumeric(minAverageCost)) {
        return res.status(400).json({
            success: false,
            message: 'Department and valid average cost are required',
        });
    }

    const deptRegex = exactInsensitive(department);
    const threshold = Number(minAverageCost);

    // db.PatientData.aggregate([{$match: {Department}}, {$group: {_id: '$Department', AverageTreatmentCost: {$avg: '$TreatmentCost'}}}])
    const [group] = await Patient.aggregate([
        {$match: {Department: deptRegex}},
        {$group: {_id: '$Department', AverageTreatmentCost: {$avg: '$TreatmentCost'}}},
    ]);
    if (!group) {
        return res.status(404).json({success: false, message: 'No patients found for this department'});
    }

    const averageTreatmentCost = group.AverageTreatmentCost;
    if (averageTreatmentCost <= threshold) {
        return res.status(200).json({
            success: true,
            message: 'Department average treatment cost does not exceed the specified value',
            averageTreatmentCost,
            count: 0,
            data: [],
        });
    }

    // db.PatientData.find({Department})
    const data = await Patient.find({Department: deptRegex}).lean();
    res.status(200).json({
        success: true,
        message: 'Department average treatment cost exceeds the specified value',
        averageTreatmentCost,
        count: data.length,
        data,
    });
});

// Supporting: preview records matching City and Status before deleting (Subtask 1.7)
app.get('/api/patients/preview', async (req, res) => {
    const {city, status} = req.query;
    if (isBlank(city) || isBlank(status)) {
        return res.status(400).json({success: false, message: 'City and Status are required'});
    }

    const filter = {City: exactInsensitive(city), Status: exactInsensitive(status)};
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
});

// Must stay AFTER every static /api/patients/* GET above
app.get('/api/patients/:patientID', async (req, res) => {
    const patient = await Patient.findOne({PatientID: req.params.patientID});
    if (!patient) {
        return res.status(404).json({success: false, message: 'Patient not found'});
    }
    res.status(200).json({success: true, message: 'Patient loaded successfully', data: patient});
});

/* ------------------------------------------------------------------ */
/* Supporting: POST /api/patients/reset: restore from UKHospitalData.csv */
/* ------------------------------------------------------------------ */
app.post('/api/patients/reset', async (req, res) => {
    try {
        const count = await resetPatientsFromCsv();
        res.status(200).json({
            success: true,
            message: 'Dataset reset successfully from UKHospitalData.csv',
            count,
        });
    } catch (error) {
        const status = error.message?.includes('not found') ? 404 : 500;
        res.status(status).json({success: false, message: error.message});
    }
});

/* ------------------------------------------------------------------ */
/* Subtask 1.11: GET /api/summary: count, avg stay, total cost / dept  */
/* ------------------------------------------------------------------ */
app.get('/api/summary', async (req, res) => {
    // db.PatientData.aggregate([{$group: {...}}, {$sort: {NumberOfPatients: -1}}])
    const summary = await Patient.aggregate([
        {
            $group: {
                _id: '$Department',
                NumberOfPatients: {$sum: 1},
                AverageLengthOfStay: {$avg: '$LengthOfStay'},
                TotalTreatmentCost: {$sum: '$TreatmentCost'},
            },
        },
        {$sort: {NumberOfPatients: -1}},
    ]);

    const totalPatients = summary.reduce((t, d) => t + d.NumberOfPatients, 0);
    const totalCost = summary.reduce((t, d) => t + d.TotalTreatmentCost, 0);
    const totalPatientDays = summary.reduce(
        (t, d) => t + d.AverageLengthOfStay * d.NumberOfPatients,
        0,
    );

    const departments = summary.map((d) => ({
        Department: d._id,
        NumberOfPatients: d.NumberOfPatients,
        PatientShare: totalPatients ? (d.NumberOfPatients / totalPatients) * 100 : 0,
        AverageLengthOfStay: d.AverageLengthOfStay,
        TotalTreatmentCost: d.TotalTreatmentCost,
        CostPerPatient: d.NumberOfPatients ? d.TotalTreatmentCost / d.NumberOfPatients : 0,
    }));

    res.status(200).json({
        success: true,
        data: {
            departments,
            totals: {
                NumberOfPatients: totalPatients,
                PatientShare: totalPatients ? 100 : 0,
                AverageLengthOfStay: totalPatients ? totalPatientDays / totalPatients : 0,
                TotalTreatmentCost: totalCost,
                CostPerPatient: totalPatients ? totalCost / totalPatients : 0,
            },
        },
    });
});

/* ------------------------------------------------------------------ */
/* Fallbacks                                                           */
/* ------------------------------------------------------------------ */
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.method} ${req.originalUrl} not found`,
    });
});

// Central error handler (Express 5 forwards rejected async handlers here automatically)
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({success: false, message: 'Invalid JSON body'});
    }
    if (err.name === 'ValidationError' || err.name === 'CastError') {
        return res.status(400).json({success: false, message: err.message});
    }
    if (err.code === 11000) {
        return res.status(409).json({success: false, message: 'Patient ID already exists'});
    }
    console.error('[server] Error:', err);
    res.status(500).json({success: false, message: 'Internal server error'});
});

try {
    await connectDB();
    app.listen(env.PORT, () => console.log(`[server] running on port ${env.PORT}`));
} catch (error) {
    console.error('[server] startup failed:', error.message);
    await disconnectDB();
    process.exit(1);
}