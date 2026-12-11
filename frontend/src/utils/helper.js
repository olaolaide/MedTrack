export const DEPARTMENT_COLORS = {
    'Emergency Medicine': '#009d9a',
    Maternity: '#8a3ffc',
    Ophthalmology: '#6929c4',
    Oncology: '#a56eff',
    Urology: '#ba4e00',
    Pediatrics: '#ee5396',
    Paediatrics: '#ee5396',
    'Respiratory Medicine': '#24a148',
    Neurology: '#198038',
    Orthopedics: '#ff832b',
    Orthopaedics: '#ff832b',
    Gastroenterology: '#fa4d56',
    ENT: '#ff7eb6',
    Cardiology: '#0f62fe',
    'General Surgery': '#0043ce',
    Nephrology: '#525252',
    Dermatology: '#f1c21b',
};

export const DEPARTMENTS = [
    'Cardiology',
    'Dermatology',
    'Emergency Medicine',
    'ENT',
    'Gastroenterology',
    'General Surgery',
    'Maternity',
    'Nephrology',
    'Neurology',
    'Oncology',
    'Ophthalmology',
    'Orthopedics',
    'Pediatrics',
    'Respiratory Medicine',
    'Urology',
];

export const UK_CITIES = [
    'London',
    'Manchester',
    'Birmingham',
    'Leeds',
    'Bristol',
    'Liverpool',
    'Edinburgh',
    'Glasgow',
];

export const PATIENT_STATUSES = [
    'Admitted',
    'Under Treatment',
    'Discharged',
];

export const GENDERS = ['Male', 'Female', 'Other'];

export function getDepartmentColor(department) {
    return DEPARTMENT_COLORS[department] || '#526176';
}

export function formatCurrencyGBP(amount) {
    return new Intl.NumberFormat('en-GB', {
        style: 'currency',
        currency: 'GBP',
        maximumFractionDigits: 0,
    }).format(Number(amount ?? 0));
}

export function formatNumber(value) {
    return new Intl.NumberFormat('en-GB').format(Number(value ?? 0));
}

export const formatDays = (days) => {
    const rounded = Math.round(Number(days ?? 0));
    return `${rounded} ${rounded === 1 ? 'day' : 'days'}`;
};

const pad = (n) => String(n).padStart(2, '0');

const isValidYMD = (y, m, d) => {
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (
        dt.getUTCFullYear() === y &&
        dt.getUTCMonth() === m - 1 &&
        dt.getUTCDate() === d
    );
};

/**
 * Normalises any date-ish value to "YYYY-MM-DD" (or '' if unusable).
 * Handles: ISO strings, DD/MM/YYYY, DD-MM-YYYY, YYYY/MM/DD, Date objects,
 * epoch ms (number or numeric string), and Mongo extended JSON ({ $date }).
 */
export function formatDateInput(value) {
    if (value === null || value === undefined || value === '') return '';

    // Mongo extended JSON: { $date: "..." } or { $date: { $numberLong: "..." } }
    if (typeof value === 'object' && !(value instanceof Date) && '$date' in value) {
        const inner = value.$date;
        return formatDateInput(
            typeof inner === 'object' && inner !== null ? Number(inner.$numberLong) : inner
        );
    }

    if (typeof value === 'string') {
        const s = value.trim();

        // ISO-like: take the date part as-is (avoids timezone shifting)
        let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (m) return `${m[1]}-${m[2]}-${m[3]}`;

        // YYYY/MM/DD
        m = s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
        if (m && isValidYMD(+m[1], +m[2], +m[3])) {
            return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
        }

        // DD/MM/YYYY or DD-MM-YYYY (UK format)
        m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
        if (m && isValidYMD(+m[3], +m[2], +m[1])) {
            return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
        }

        // Numeric string => epoch milliseconds
        if (/^\d{10,13}$/.test(s)) {
            return formatDateInput(Number(s.length === 10 ? s * 1000 : s));
        }
    }

    if (typeof value === 'number') {
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
    }

    // Date objects and anything else the engine can parse (e.g. "3 April 2026")
    const parsed = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(parsed.getTime())) return '';

    // Use local parts: for "3 April 2026" style strings, parsing is local-time,
    // so toISOString() could shift the day back by one in UTC+ timezones (e.g. BST).
    return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`;
}