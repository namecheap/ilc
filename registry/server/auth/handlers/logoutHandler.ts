import { type RequestHandler } from 'express';
import { USER_INFO_COOKIE } from '../userInfoCookie';

export function logoutHandlerFactory(): RequestHandler {
    return function logoutHandler(req, res, next) {
        req.logout((err) => {
            if (err) return next(err);
            res.clearCookie(USER_INFO_COOKIE);

            if (req.session) {
                req.session.regenerate((err) => {
                    if (err) {
                        next(err);
                    }
                    res.redirect('/');
                });
            } else {
                res.redirect('/');
            }
        });
    };
}
