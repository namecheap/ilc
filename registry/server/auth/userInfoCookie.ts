import { type RequestHandler, type Response } from 'express';

export const USER_INFO_COOKIE = 'ilcUserInfo';

/**
 * The admin UI reads this cookie to know who is logged in, so it has to live exactly as long as the session cookie.
 * Without `maxAgeMs` it is a browser-session cookie.
 */
export function setUserInfoCookie(res: Response, user: Express.User | undefined, maxAgeMs?: number): void {
    res.cookie(USER_INFO_COOKIE, JSON.stringify(user), maxAgeMs ? { maxAge: maxAgeMs } : {});
}

/**
 * Keeps the user info cookie in step with a rolling session, which gets a new expiration date on every response.
 */
export function refreshUserInfoCookieMiddlewareFactory(maxAgeMs: number): RequestHandler {
    return function refreshUserInfoCookieMiddleware(req, res, next) {
        if (req.session && req.isAuthenticated()) {
            setUserInfoCookie(res, req.user, maxAgeMs);
        }
        next();
    };
}
