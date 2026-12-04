import { RequestHandler } from 'express';
import { setUserInfoCookie } from '../userInfoCookie';

export function localLoginHandlerFactory(sessionMaxAgeMs?: number): RequestHandler {
    return function (req, res) {
        setUserInfoCookie(res, req.user, sessionMaxAgeMs);
        res.sendStatus(200);
    };
}
