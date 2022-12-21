import DBConnectionModel from "./connection.model";
import DataSessionModel from "./data.session.model";

export interface DataSessionStopModel {
    dbConnection: DBConnectionModel
    dataSessionModel: DataSessionModel,
    dataUserTokenIds?: number[]
}