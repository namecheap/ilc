/**
 * Keeps a number within the inclusive range.
 */
export function clamp(value: number, min: number, max: number): number {
    if (min > max) {
        throw new Error(`Invalid range: ${min} > ${max}`);
    }
    if (value < min) {
        return min;
    }
    if (value > max) {
        return max;
    }
    return value;
}
