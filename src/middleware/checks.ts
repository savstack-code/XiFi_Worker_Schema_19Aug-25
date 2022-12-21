import { Request, Response, NextFunction } from "express";
import { HTTP400Error } from "../utils/httpErrors";

export const checkDeleteSsidParams = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.params.identifier) {
    throw new HTTP400Error("Missing identifier parameter.");
  } else {
    next();
  }
};

export const checkSsidParams = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.params.identifier) {
    throw new HTTP400Error("Missing identifier parameter.");
  }
  else if (isNaN(Number(req.params.identifier))) {
    throw new HTTP400Error("Identifier parameter should be a number.");
  }
  else {
    next();
  }
};

export const checkCPAuthParams = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.query.waniapptoken) {
    throw new HTTP400Error("Missing waniapptoken parameter");
  } else {
    next();
  }
};