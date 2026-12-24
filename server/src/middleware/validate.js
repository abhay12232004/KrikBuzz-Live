import { AppError } from '../utils/AppError.js';

export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message
      }));
      return next(
        new AppError(400, 'VALIDATION_ERROR', details[0]?.message || 'Invalid request data', details)
      );
    }
    if (source === 'body') {
      req.validatedBody = result.data;
    } else if (source === 'query') {
      req.validatedQuery = result.data;
    } else {
      req.validatedParams = result.data;
    }
    return next();
  };
}
