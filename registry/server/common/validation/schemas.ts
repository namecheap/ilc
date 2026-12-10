import { z } from 'zod';

/** A JSON object, what `Joi.object()` accepted. Arrays and other values are rejected. */
export const jsonObjectSchema = z.record(z.string(), z.json());

/** A URL, trimmed first */
export const urlSchema = z.string().trim().pipe(z.url());

/** `versionId` is sent back by the Admin UI with every record, it is accepted and dropped. */
export const versionIdSchema = z.string().min(1).optional();

/**
 * Reads null as a missing value, like the Joi schemas defaulted with `.empty(null)` did,
 * so an optional field sent as null is left out instead of being set to NULL
 */
export function nullAsMissing<T extends z.ZodType>(schema: T) {
    return z.preprocess((value) => (value === null ? undefined : value), schema);
}

const numberPattern = /^\s*[+-]?(?:(?:\d+(?:\.\d*)?)|(?:\.\d+))(?:e([+-]?\d+))?\s*$/i;

/** Accepts a number sent as a string, as Joi's number() did, e.g. "10" or " 1e3 " */
export function numeric<T extends z.ZodType>(schema: T) {
    return z.preprocess(
        (value) => (typeof value === 'string' && numberPattern.test(value) ? parseFloat(value.trim()) : value),
        schema,
    );
}

/** Accepts "true" and "false" in any case, as Joi's boolean() did */
export function booleanish<T extends z.ZodType>(schema: T) {
    return z.preprocess((value) => {
        if (typeof value !== 'string') {
            return value;
        }
        const normalized = value.trim().toLowerCase();
        return normalized === 'true' ? true : normalized === 'false' ? false : value;
    }, schema);
}

function isPosition(value: unknown): boolean {
    return typeof value === 'number'
        ? Number.isInteger(value) && value >= 0
        : typeof value === 'string' && /^\d+$/.test(value);
}

function isRange(value: string): boolean {
    let range: unknown;
    try {
        range = JSON.parse(value);
    } catch {
        return false;
    }
    return (
        Array.isArray(range) && range.length === 2 && range.every(isPosition) && Number(range[1]) >= Number(range[0])
    );
}

/**
 * The `range` query parameter of a list: the first and the last position of the page as JSON, e.g. "[0,24]".
 * It stays a string, the `range()` query builder of `db/range.ts` reads it.
 */
export const rangeQuerySchema = z
    .string()
    .refine(isRange, { error: 'Expected the first and the last position as a JSON array, e.g. [0,24]' })
    .optional();
