import { Request, Response, NextFunction } from "express";
import {
  saveDataAccounting,
  getLogHistory,
} from "./data.accounting.controller";
import DataAccountingSaveRequest, {
  dataAccountingSchema,
} from "../../models/request/data.accounting.save.request";
import { sillyLogger } from "../../config/winston.logger";
import {
  IRouteInfo,
  validateLogFilterRequest,
} from "../../middleware/schemaValidator";
import { railTelDataAccountingService } from "../../services/railtel/data.accounting.service";

const routes: IRouteInfo[] = [
  {
    path: `/api/v${process.env.API_VERSION}/sessionnotify`,
    tags: ["DataAccounting"],
    method: "get",
    // validationSchema: dataAccountingSchema,
    handler: [
      async ({ query, body }: Request, res: Response, next: NextFunction) => {
        try {
          console.log("in route")
          const saveRequest: DataAccountingSaveRequest = body;
          sillyLogger.silly(body);
          const result = await saveDataAccounting(saveRequest);
          res.status(200).send(result);
        } catch (error) {
          next(error);
        }
      },
    ],
  },
  {
    path: `/api/v${process.env.API_VERSION}/datasession/history`,
    tags: ["DataAccounting"],
    method: "get",
    handler: [
      validateLogFilterRequest,
      async ({ query, body }: Request, res: Response, next: NextFunction) => {
        try {
          const result = await getLogHistory(query);
          res.status(200).send(result);
        } catch (error) {
          next(error);
        }
      },
    ],
  },
  {
    path: `/api/v${process.env.API_VERSION}/railTel/UsesHistoryCron`,
    tags: ["DataAccounting"],
    method: "get",
    handler: [
      async (req: Request, res: Response) => {
        const result = await railTelDataAccountingService.fetchAndSave();
        res.status(200).send(result);
        //
      },
    ],
  },
];

export default routes;
