import type { CookieOptions } from 'express'

// Frontend (Vercel) and backend (Render) are on different domains, so in
// production the auth cookies must be Secure + SameSite=None to be sent.
export const cookieOptions = (): CookieOptions => {
  const isProd = process.env.NODE_ENV === 'production' || !!process.env.RENDER
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
  }
}

// Frontend base URL without trailing slash (set FRONTEND_URL in production).
export const frontendUrl = (): string =>
  (process.env.FRONTEND_URL ?? 'http://localhost:3000').replace(/\/+$/, '')
