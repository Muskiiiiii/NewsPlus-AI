import { createHttpError } from './errorHandler.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Validates the MVP anonymous user UUID passed via `x-user-id` header
 * (or fallback query/body `userId`).
 * Note: Anonymous UUID identification is an MVP scoping mechanism, not production auth.
 */
export function requireUserUuid(req, _res, next) {
  const rawUserId =
    req.headers['x-user-id'] ||
    req.query?.userId ||
    req.body?.userId ||
    '';

  const userId = String(rawUserId).trim();

  if (!userId || !UUID_REGEX.test(userId)) {
    return next(
      createHttpError(
        400,
        'Valid anonymous user UUID is required in the x-user-id header.'
      )
    );
  }

  req.userId = userId.toLowerCase();
  next();
}

export function optionalUserUuid(req, _res, next) {
  const rawUserId = req.headers['x-user-id'] || req.query?.userId || '';
  const userId = String(rawUserId).trim();
  req.userId = UUID_REGEX.test(userId) ? userId.toLowerCase() : null;
  next();
}
