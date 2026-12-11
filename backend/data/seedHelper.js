import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parse} from 'csv-parse/sync';
import Patient from '../models/Patient.js';
import {parseDate} from '../config/conversion-helper.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const CSV_PATH = path.resolve(__dirname, './UKHospitalData.csv');

/**
 * Subtask 1.1: Parses UKHospitalData.csv and loads patient records into the PatientData MongoDB collection.
 */
export async function resetPatientsFromCsv() {
    if (!fs.existsSync(CSV_PATH)) {
        throw new Error(`CSV dataset not found at ${CSV_PATH}`);
    }

    const raw = fs.readFileSync(CSV_PATH, 'utf8');
    const rows = parse(raw, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
    });

    const docs = rows.map((r) => ({
        PatientID: r.PatientID,
        PatientName: r.PatientName,
        Age: Number(r.Age),
        Gender: r.Gender,
        City: r.City,
        Department: r.Department,
        AdmissionDate: parseDate(r.AdmissionDate) || new Date(r.AdmissionDate),
        Diagnosis: r.Diagnosis,
        DoctorAssigned: r.DoctorAssigned,
        Status: r.Status,
        LengthOfStay: Number(r.LengthOfStay),
        TreatmentCost: Number(r.TreatmentCost),
    }));

    await Patient.deleteMany({});
    const inserted = await Patient.insertMany(docs, {ordered: false});
    return inserted.length;
}
