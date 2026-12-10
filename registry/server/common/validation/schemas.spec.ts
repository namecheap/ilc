import { expect } from 'chai';
import express from 'express';
import supertest from 'supertest';
import { z } from 'zod';

import errorHandler from '../../errorHandler';
import { rangeQuerySchema } from './schemas';
import { validated } from './validated';

describe('rangeQuerySchema', () => {
    it('should accept the first and the last position of a page, and leave the value as it came', () => {
        expect(rangeQuerySchema.parse('[0,24]')).to.equal('[0,24]');
        expect(rangeQuerySchema.parse('[5, 5]')).to.equal('[5, 5]');
    });

    it('should accept positions sent as strings, which the query builder reads as numbers', () => {
        expect(rangeQuerySchema.parse('["0","9"]')).to.equal('["0","9"]');
    });

    it('should accept a missing range, which means the whole list', () => {
        expect(rangeQuerySchema.parse(undefined)).to.equal(undefined);
    });

    for (const range of ['[0,9', 'abc', '', '{}', '[]', '[0]', '[0,9,18]', '[-1,9]', '[0.5,9]', '[9,0]', '[null,9]']) {
        it(`should reject ${JSON.stringify(range)}`, () => {
            expect(rangeQuerySchema.safeParse(range).success).to.equal(false);
        });
    }

    it('should make a list route answer a broken range with 422 instead of an internal error', async () => {
        let handled = false;
        const app = express();
        app.get(
            '/',
            validated({ query: z.object({ range: rangeQuerySchema }) }, async (input, req, res) => {
                handled = true;
                res.status(200).send('handled');
            }),
        );
        app.use(errorHandler);

        const response = await supertest(app).get('/').query({ range: '[0,9' }).expect(422);

        expect(response.text).to.include('Expected the first and the last position as a JSON array, e.g. [0,24]');
        expect(response.text).to.include('range');
        expect(handled).to.equal(false);
        await supertest(app).get('/').query({ range: '[0,9]' }).expect(200, 'handled');
    });
});
