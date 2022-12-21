import { Request, Response, NextFunction } from "express";
import Joi from "joi";
import _ from "lodash";
import { ServiceResponse } from "../models/response/service.response";
import { LogFilterSchema } from "../models/schema/log.filter.schema";
import { IRoute } from "../utils";
import { JoiErrors } from "../utils/joiErrors";
export interface IRequestSchema {
  body?: Joi.ObjectSchema;
  params?: Joi.ObjectSchema;
  query?: Joi.ObjectSchema;
  // user?: Joi.ObjectSchema
  files?: Joi.ObjectSchema;
}
export interface IResponseSchema extends Joi.AnySchema {
  "200"?: Joi.AnySchema;
  "201"?: Joi.AnySchema;
  "202"?: Joi.AnySchema;
  "400"?: Joi.AnySchema;
  "401"?: Joi.AnySchema;
  "402"?: Joi.AnySchema;
  "404"?: Joi.AnySchema;
}
export interface IRouteInfo extends IRoute {
  tags?: string[];
  validationSchema?: IRequestSchema;
  responses?: IResponseSchema;
  description?: string;
  summary?: string;
  jwtAuth?: boolean;
}

const validateWithPromise = async (
  object: any,
  schema: Joi.Schema,
  stripUnknown = true
) =>
  new Promise((resolve, reject) => {
    try {
      const jRes = schema
        .error((errors) => JoiErrors(errors))
        .validate(object, _validationOptions);
      if (jRes.error) {
        return reject(jRes.error);
      }
      resolve(jRes.value);
    } catch (err) {
      reject(err);
    }
  });

export const validateRequest = (joiSchema: IRequestSchema) => async (
  req: IRequestSchema,
  res: Response,
  next: NextFunction
) => {
  const promises: Promise<any>[] = [];
  const keysValidated: ("body" | "params" | "query" | "files")[] = [];

  if (joiSchema.body) {
    keysValidated.push("body");
    promises.push(validateWithPromise(req.body, joiSchema.body));
  }

  if (joiSchema.params) {
    keysValidated.push("params");
    promises.push(validateWithPromise(req.params, joiSchema.params));
  }

  if (joiSchema.query) {
    keysValidated.push("query");
    promises.push(validateWithPromise(req.query, joiSchema.query));
  }

  if (joiSchema.files) {
    keysValidated.push("files");
    promises.push(validateWithPromise(req.files, joiSchema.files, false));
  }

  try {
    const data = await Promise.all(promises);
    keysValidated.forEach((key, index) => {
      req[key] = data[index];
    });
    next();
  } catch (error: any) {
    const serviceResponse = new ServiceResponse();
    const resultObject = getValidationErrors(error.details, serviceResponse);
    res.status(200).send(resultObject);

    // logger.log(
    //   "JoiError:",
    //   error.message,
    //   "Fields:",
    //   keysValidated.map((f) => ({ [f]: req[f] }))
    // );
    // const details = error.details ? formatMessage(error.details) : [];
    // res.status(400).json({
    //   status: 0,
    //   message: `Invalid input: ${details.map((d) => d.message).join(", ")}.`,
    //   details,
    // });
  }
};

// Joi validation options
const _validationOptions = {
  abortEarly: false, // abort after the last validation error
  allowUnknown: false, // allow unknown keys that will be ignored
  stripUnknown: false, // remove unknown keys from the validated data
};

const getValidationErrors = (
  errors: Joi.ValidationErrorItem[],
  responseObject: ServiceResponse
) => {
  responseObject.errors = [];
  _.forEach(errors, (item: any, key: any) => {
    responseObject.errors.push(item.message);
  });
  return responseObject;
};

const validateWithJoy = (
  req: Request,
  res: Response,
  next: NextFunction,
  schema: Joi.ObjectSchema,
  fromBody: boolean = true
) => {
  let data = fromBody ? req.body : req.query;
  const result = Joi.validate(data, schema, _validationOptions);
  if (result.error) {
    let resultObject = getValidationErrors(
      result.error.details,
      new ServiceResponse()
    );
    res.status(200).send(resultObject);
  } else {
    next();
  }
};

export const validateLogFilterRequest = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  validateWithJoy(req, res, next, LogFilterSchema, false);
};
