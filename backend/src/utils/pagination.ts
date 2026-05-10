import { Request } from 'express';

export interface PaginationParams {
  page: number;
  perPage: number;
  offset: number;
  sortBy: string;
  sortDirection: 'asc' | 'desc';
}

export const getPagination = (req: Request): PaginationParams => {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const perPageVal = req.query.per_page || req.query.perPage || req.query.limit || 15;
  let perPage = parseInt(perPageVal as string) || 15;
  if (perPage !== -1) {
    perPage = Math.min(500, Math.max(1, perPage));
  }
  const offset = perPage === -1 ? 0 : (page - 1) * perPage;
  
  const sortBy = (req.query.sort_by as string) || (req.query.sortBy as string) || 'id';
  const sortDirVal = (req.query.sort_direction as string) || (req.query.sortDirection as string) || 'desc';
  const sortDirection = sortDirVal.toLowerCase() === 'asc' ? 'asc' : 'desc';
  
  return { page, perPage, offset, sortBy, sortDirection };
};
