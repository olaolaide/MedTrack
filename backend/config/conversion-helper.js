// Convert DD/MM/YYYY or YYYY-MM-DD into a valid JavaScript Date (stored as UTC midnight)
const toUtcDate = (year, month, day) => {
    if (!year || !month || !day) return null;

    const date = new Date(Date.UTC(year, month - 1, day));

    // Validate the actual calendar date (rejects 31/02/2026 etc.)
    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        return null;
    }
    return date;
};

export const parseDate = (value) => {
    if (!value) return null;

    // Existing Date objects
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }

    if (typeof value === 'string') {
        const s = value.trim();

        // DD/MM/YYYY
        let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        if (m) return toUtcDate(+m[3], +m[2], +m[1]);

        // YYYY-MM-DD (optionally followed by a time part, which is ignored)
        m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T)/);
        if (m) return toUtcDate(+m[1], +m[2], +m[3]);
    }

    // Anything else the engine can parse (e.g. timestamps)
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

/** Case-insensitive exact-match RegExp built from user input (regex-escaped). */
export const exactInsensitive = (value) =>
    new RegExp(`^${String(value).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

export const isBlank = (v) => typeof v !== 'string' || v.trim() === '';

export const isNumeric = (v) =>
    v !== undefined && v !== '' && Number.isFinite(Number(v));