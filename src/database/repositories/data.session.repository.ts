import { EntityRepository, EntityManager, Not, Equal, In } from "typeorm";
import DataSession from "../entities/DataSession";
import DataSessionModel from "../../models/data.session.model";

@EntityRepository()
export class DataSessionRepository {
  constructor(private manager: EntityManager) {}

  createAndSave = (model: DataSessionModel) => {
    const dataSession = new DataSession();
    if (model.hasOwnProperty("userName")) dataSession.userName = model.userName;
    if (model.hasOwnProperty("startTime"))
      dataSession.startTime = model.startTime;
    if (model.hasOwnProperty("sessionTime"))
      dataSession.sessionTime = `${model.sessionTime}`;
    if (model.hasOwnProperty("sessionTotalData"))
      dataSession.dataUsed = model.sessionTotalData;
    if (model.hasOwnProperty("calledStation"))
      dataSession.calledStation = model.calledStation;
    if (model.hasOwnProperty("callingStation"))
      dataSession.callingStation = model.callingStation;
    if (model.hasOwnProperty("locationId"))
      dataSession.locationId = model.locationId;
    if (model.hasOwnProperty("stopTime")) dataSession.stopTime = model.stopTime;
    if (model.hasOwnProperty("terminateCause"))
      dataSession.terminateCause = model.terminateCause;
    if (model.hasOwnProperty("planId")) dataSession.planId = model.planId;
    if (model.hasOwnProperty("userPlanId"))
      dataSession.userPlanId = model.userPlanId;
    if (model.hasOwnProperty("status")) dataSession.status = model.status;
    if (model.hasOwnProperty("category")) dataSession.category = model.category;
    if (model.hasOwnProperty("xiKasuTokens"))
      dataSession.xiKasuTokens = model.xiKasuTokens;
    if (model.hasOwnProperty("xiKasuTokenBalance"))
      dataSession.xiKasuTokenBalance = model.xiKasuTokenBalance;

    dataSession.modifiedOn = new Date();
    return this.manager.save(dataSession);
  };

  update = (dataSession: DataSession) => {
    return this.manager.save(dataSession);
  };

  updateMany = (dataSessions: DataSession[]) => {
    return this.manager.save(dataSessions);
  };
}
