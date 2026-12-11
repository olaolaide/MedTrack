// Convert DD/MM/YYYY or YYYY-MM-DD into a valid JavaScript Date
export const parseDate = (date) => {
    if (!date) return null;

    // Handle DD/MM/YYYY
    if (typeof date === 'string' && date.includes('/')) {
        const [day, month, year] = date.split('/').map(Number);

        if (!day || !month || !year) return null;

        const parsedDate = new Date(year, month - 1, day);

        // Validate the actual calendar date
        if (
            parsedDate.getFullYear() !== year ||
            parsedDate.getMonth() !== month - 1 ||
            parsedDate.getDate() !== day
        ) {
            return null;
        }

        return parsedDate;
    }

    // Handle YYYY-MM-DD or existing Date values
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return null;
    }

    return parsedDate;
};

/** Case-insensitive exact-match RegExp built from user input (regex-escaped). */
export const exactInsensitive = (value) =>
    new RegExp(`^${String(value).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

export const isBlank = (v) => typeof v !== 'string' || v.trim() === '';

export const isNumeric = (v) =>
    v !== undefined && v !== '' && Number.isFinite(Number(v));