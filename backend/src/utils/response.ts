import { Response } from 'express';

/**
 * Standard Success Response
 */
export function successResponse(res: Response, data: any, message = 'Success', statusCode = 200) {
  return res.status(statusCode).json({ success: true, message, data });
}

/**
 * Standard Error Response
 */
export function errorResponse(res: Response, message = 'Something went wrong', statusCode = 500, errors?: any) {
  return res.status(statusCode).json({ success: false, message, errors });
}

/**
 * Aliases
 */
export function success(res: Response, data: any, message = 'Success', statusCode = 200) {
  return successResponse(res, data, message, statusCode);
}

export function error(res: Response, message = 'Something went wrong', statusCode = 500, errors?: any) {
  return errorResponse(res, message, statusCode, errors);
}

/**
 * Resource Created (201)
 */
export function created(res: Response, data: any, message = 'Created successfully') {
  return successResponse(res, data, message, 201);
}

/**
 * Not Found (404)
 */
export function notFound(res: Response, message = 'Resource not found') {
  return errorResponse(res, message, 404);
}

/**
 * Unauthorized (401)
 */
export function unauthorized(res: Response, message = 'Unauthorized') {
  return errorResponse(res, message, 401);
}

/**
 * Forbidden (403)
 */
export function forbidden(res: Response, message = 'Forbidden') {
  return errorResponse(res, message, 403);
}

/**
 * Validation Error (422)
 */
export function validationError(res: Response, errors: any) {
  return errorResponse(res, 'Validation failed', 422, errors);
}

/**
 * Paginated Response
 */
export function paginated(res: Response, data: any[], total: number, page: number, perPage: number) {
  return res.status(200).json({
    success: true,
    data,
    meta: {
      total,
      page,
      perPage,
      lastPage: Math.ceil(total / perPage),
    },
  });
}
