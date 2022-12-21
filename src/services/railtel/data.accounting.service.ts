import * as fs from "fs";
import appRoot from "app-root-path";
import { DatabaseProvider } from "../../database/database.provider";
import { ServiceResponse } from "../../models/response/service.response";
import DBConnectionModel from "../../models/connection.model";
import { UserDataService } from "./user.data.service";
import logger from "../../config/winston.logger";

export class RailTelDataAccountingService {
  public async fetchAndSave() {
    const sr = new ServiceResponse();
    try {
      let dbConfigData = fs.readFileSync(`${appRoot}/db.config.json`, "utf8");
      if (!dbConfigData || dbConfigData.length < 1) {
        return sr.setError("No db config found", "400");
      }
      let dbConnectionsData: {
        connections: DBConnectionModel[];
      } = JSON.parse(dbConfigData);
      if (
        !dbConnectionsData ||
        !dbConnectionsData.connections ||
        dbConnectionsData.connections.length < 1
      ) {
        return sr.setError("No db config found", "400");
      }
      Promise.all(
        dbConnectionsData.connections.map(async (c) => {
          const connection = await DatabaseProvider.getDbConnection(c);
          const userDataService = new UserDataService(connection, c);
          await userDataService.fetchAndProcessUser();
        })
      ).catch((err) => {
        // making it async. only catch required
        logger.error(`Error on processing user data: ${err.message}`);
      });
    } catch (err: any) {
      return sr.setError(`Unable to process:${err.message}`, "400");
    }
    return sr.setSuccess();
  }
}

export const railTelDataAccountingService = new RailTelDataAccountingService();
