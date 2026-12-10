import { expect } from 'chai';
import express from 'express';
import session from 'express-session';
import supertest from 'supertest';
import { setUserInfoCookie } from './setUserInfoCookie';

const user: Express.User = { authEntityId: 1, identifier: 'root', role: 'admin' };

function createApp(cookie: session.CookieOptions) {
    const app = express();
    app.use(session({ secret: 'testSecret', resave: false, saveUninitialized: false, cookie }));
    app.get('/login', (req, res) => {
        Object.assign(req.session, { loggedIn: true }); // a changed session makes express-session send its cookie
        setUserInfoCookie(req, res, user);
        res.sendStatus(200);
    });
    return app;
}

function cookieOf(response: supertest.Response, name: string): string {
    const cookies = ([] as string[]).concat(response.headers['set-cookie'] ?? []);
    const cookie = cookies.find((value) => value.startsWith(`${name}=`));
    if (cookie === undefined) {
        throw new Error(`The response sets no ${name} cookie`);
    }
    return cookie;
}

function expiresOf(cookie: string): string | undefined {
    return /; Expires=([^;]+)/.exec(cookie)?.[1];
}

describe('setUserInfoCookie', () => {
    it('should expire together with the session cookie', async () => {
        const response = await supertest(createApp({ maxAge: 8 * 60 * 60 * 1000 }))
            .get('/login')
            .expect(200);

        const userInfo = cookieOf(response, 'ilcUserInfo');
        const expires = expiresOf(userInfo);

        expect(userInfo.startsWith(`ilcUserInfo=${encodeURIComponent(JSON.stringify(user))}; Path=/`)).to.be.true;
        expect(expires).to.be.a('string');
        expect(expires).to.equal(expiresOf(cookieOf(response, 'connect.sid')));
        expect(Date.parse(expires ?? '')).to.be.closeTo(Date.now() + 8 * 60 * 60 * 1000, 5000);
    });

    it('should be a browser session cookie when the session cookie has no lifetime', async () => {
        const response = await supertest(createApp({})).get('/login').expect(200);

        expect(expiresOf(cookieOf(response, 'ilcUserInfo'))).to.be.undefined;
    });
});
