import {it,expect} from 'vitest';
import configuration from '../vercel.json';
it('restricts executable content, framing and insecure requests in production',()=>{
 const headers=Object.fromEntries(configuration.headers[0].headers.map(h=>[h.key,h.value]));
 expect(headers['Content-Security-Policy']).toContain("script-src 'self'");
 expect(headers['Content-Security-Policy']).not.toContain("'unsafe-eval'");
 expect(headers['Content-Security-Policy']).toContain("object-src 'none'");
 expect(headers['Content-Security-Policy']).toContain("frame-ancestors 'none'");
 expect(headers['Content-Security-Policy']).toContain("connect-src 'self'");
 expect(headers['X-Content-Type-Options']).toBe('nosniff');expect(headers['Strict-Transport-Security']).toContain('max-age=31536000');
});
