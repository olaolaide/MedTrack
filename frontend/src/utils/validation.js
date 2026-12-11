// src/utils/validation.js
const toNumber = (v) => (String(v ?? '').trim() === '' ? NaN : Number(v));

export function validatePatientForm(form) {
    const required = ['PatientName', 'City', 'Department', 'AdmissionDate', 'Diagnosis', 'DoctorAssigned'];
    if (required.some((f) => !String(form[f] ?? '').trim())) {
        return {error: 'Please complete all required patient record fields.'};
    }
    const Age = toNumber(form.Age);
    const LengthOfStay = toNumber(form.LengthOfStay);
    const TreatmentCost = toNumber(form.TreatmentCost);

    if (!Number.isInteger(Age) || Age < 0 || Age > 120)
        return {error: 'Age must be a whole number between 0 and 120.'};
    if (!Number.isInteger(LengthOfStay) || LengthOfStay < 0)
        return {error: 'Length of stay must be a whole number of days (0 or more).'};
    if (!Number.isFinite(TreatmentCost) || TreatmentCost < 0)
        return {error: 'Treatment cost must be 0 or greater.'};

    return {values: {Age, LengthOfStay, TreatmentCost}};
}