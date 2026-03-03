export const COOKIE_ACCESS_TOKEN = 'accessToken';
export const COOKIE_REFRESH_TOKEN = 'refreshToken';

/** Idade máxima do cookie de access token em segundos (ex.: 15 min) */
export const ACCESS_TOKEN_COOKIE_MAX_AGE = 15 * 60;

/** Idade máxima do cookie de refresh token em segundos (ex.: 7 dias) */
export const REFRESH_TOKEN_COOKIE_MAX_AGE = 7 * 24 * 60 * 60;
