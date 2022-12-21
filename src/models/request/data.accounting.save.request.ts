import Joi from "joi";
import { IRequestSchema } from "../../middleware/schemaValidator";

export interface IAccountingStartReq {
  username: string;
  start_time: string;
  session_time: string;
  download: string;
  upload: string;
  called_station: string;
  calling_station: string;
  location_id: string;
  stop_time?: string;
  terminate_cause?: string;
}

export interface IAccountingUpdateReq {
  username: string;
  start_time: string;
  session_time: string;
  download: string;
  upload: string;
  called_station: string;
  calling_station: string;
  location_id: string;
  stop_time?: string;
  terminate_cause?: string;
}

export interface IAccountingStopReq {
  username: string;
  start_time: string;
  session_time: string;
  download: string;
  upload: string;
  called_station: string;
  calling_station: string;
  location_id: string;
  stop_time: string;
  terminate_cause: string;
}
export default interface DataAccountingSaveRequest {
  accounting_start: Array<IAccountingStartReq>;
  accounting_update: Array<IAccountingUpdateReq>;
  accounting_stop: Array<IAccountingStopReq>;
}

const joiAccounting = Joi.object({
  username: Joi.string().allow(""),
  start_time: Joi.string().allow(""),
  session_time: Joi.string().allow(""),
  download: Joi.string().allow(""),
  upload: Joi.string().allow(""),
  called_station: Joi.string().allow(""),
  calling_station: Joi.string().allow(""),
  location_id: Joi.string().allow(""),
});

const joiAccountingStop = joiAccounting.keys({
  stop_time: Joi.string().allow(""),
  terminate_cause: Joi.string().allow(""),
});

export const dataAccountingSchema: IRequestSchema = {
  body: Joi.object({
    accounting_start: Joi.array().items(joiAccounting),
    accounting_update: Joi.array().items(joiAccounting),
    accounting_stop: Joi.array().items(joiAccountingStop),
  }),
};
