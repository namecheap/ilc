import { expect } from 'chai';
import { clamp } from './clamp';

describe('clamp', () => {
    it('returns the value when it is within the range', () => {
        expect(clamp(5, 1, 10)).to.equal(5);
    });

    it('returns the lower bound for a smaller value', () => {
        expect(clamp(-1, 1, 10)).to.equal(1);
    });
});
