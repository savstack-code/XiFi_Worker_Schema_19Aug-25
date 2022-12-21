import 'reflect-metadata';
import { createConnection, Connection, ConnectionOptions, getConnection } from 'typeorm';
import dotenv from "dotenv";
import DataAccounting from './entities/DataAccounting';
import DBConnectionModel from '../models/connection.model';
import _ from 'lodash';
import logger from '../config/winston.logger';
import DataUserPlan from './entities/DataUserPlan';
import User from './entities/User';
import DataUserTokenBalance from './entities/DataUserTokenBalance';
import XiKasuConfig from './entities/XiKasuConfig';
import DataUserToken from './entities/DataUserToken';
import DataSession from './entities/DataSession';

dotenv.config();

export class DatabaseProvider {
  private static connections: Connection[] = [];

  public static async getDbConnection(dbConnection: DBConnectionModel): Promise<Connection> {
    try {
      let connection = _.find(DatabaseProvider.connections, item => item.name == dbConnection.name);
      if (connection) {
        return connection;
      }
      let connectionOpts: ConnectionOptions = {
        name: dbConnection.name,
        type: 'mssql',
        host: dbConnection.host || 'localhost',
        port: Number(process.env.DB_PORT) || 1433,
        username: dbConnection.username,
        password: dbConnection.password,
        database: dbConnection.database,
        entities: [
          User,
          DataAccounting,
          DataUserPlan,
          DataUserToken,
          DataUserTokenBalance,
          XiKasuConfig,
          DataSession
        ],
        extra: {
          trustedConnection: true
        },
        synchronize: false,
      };
      connection = await createConnection(connectionOpts);
      DatabaseProvider.connections.push(connection);
      return connection;
    }
    catch (error: any) {
      console.log(`ERROR:: ${error.message}`);
      logger.error(`ERROR:: ${error.message}`);
      throw new Error(error);
    }
  }
}