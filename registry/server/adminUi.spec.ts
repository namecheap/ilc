import { expect } from 'chai';
import express from 'express';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import supertest from 'supertest';

import { ADMIN_UI_CONTENT_SECURITY_POLICY, serveAdminUi } from './adminUi';

describe('serveAdminUi', () => {
    let directory: string;
    let request: ReturnType<typeof supertest>;

    before(() => {
        directory = mkdtempSync(path.join(tmpdir(), 'admin-ui-'));
        writeFileSync(path.join(directory, 'index.html'), '<html></html>');
        writeFileSync(path.join(directory, 'index.js'), '');
        request = supertest(express().use('/', serveAdminUi(directory)));
    });

    after(() => {
        rmSync(directory, { recursive: true });
    });

    it('serves the page of the admin UI with the content security policy', async () => {
        const response = await request.get('/').expect(200);

        expect(response.headers['content-security-policy']).to.equal(ADMIN_UI_CONTENT_SECURITY_POLICY);
    });

    it('serves the other files without it', async () => {
        const response = await request.get('/index.js').expect(200);

        expect(response.headers).to.not.have.property('content-security-policy');
    });

    it('lets the admin UI load scripts only from the Registry, and send data only to it', () => {
        expect(ADMIN_UI_CONTENT_SECURITY_POLICY).to.include("script-src 'self';");
        expect(ADMIN_UI_CONTENT_SECURITY_POLICY).to.include("connect-src 'self';");
        expect(ADMIN_UI_CONTENT_SECURITY_POLICY).to.include("img-src 'self' data:;");
    });
});
