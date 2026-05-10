import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { validationError } from '../utils/response';

/**
 * Middleware ສັງລວມສຳລັບການກວດສອບຄວາມຖືກຕ້ອງຂອງຂໍ້ມູນ (Zod Validation)
 * ຮອງຮັບທັງ body, query, ແລະ params
 */
export const validate = (schema: any) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      return next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors: Record<string, string> = {};
        const validationIssues = error.issues || (error as any).errors || [];
        
        validationIssues.forEach((err: any) => {
          // err.path is an array like ['body', 'name']
          const field = err.path.length > 1 ? String(err.path[1]) : String(err.path[0]);
          errors[field] = err.message;
        });

        return validationError(res, errors);
      }
      return next(error);
    }
  };
};
