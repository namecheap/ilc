import { type Request, type Response } from 'express';

/**
 * The admin UI reads this cookie to know who is logged in. It expires together with the session cookie, so the UI
 * does not show a logged in user without a session, or the login page to a user who still has one.
 */
export function setUserInfoCookie(req: Request, res: Response, user: Express.User): void {
    res.cookie('ilcUserInfo', JSON.stringify(user), { expires: req.session.cookie.expires ?? undefined });
}
