import serveStatic from 'serve-static';

/**
 * What the pages of the admin UI may load and where they may send data: the Registry itself, plus the font the UI
 * takes from Google Fonts. Inline styles are allowed, as Material UI and the JSON editor write their styles into
 * the page; the JSON editor also starts its syntax checker as a worker from a blob.
 */
export const ADMIN_UI_CONTENT_SECURITY_POLICY = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    "connect-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
].join('; ');

/** Serves the built admin UI. Its pages get the content security policy, the scripts and styles need none. */
export function serveAdminUi(directory: string = 'client/dist') {
    return serveStatic(directory, {
        setHeaders(res, filePath) {
            if (filePath.endsWith('.html')) {
                res.setHeader('Content-Security-Policy', ADMIN_UI_CONTENT_SECURITY_POLICY);
            }
        },
    });
}
