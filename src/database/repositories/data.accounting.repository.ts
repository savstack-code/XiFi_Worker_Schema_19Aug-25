import { EntityRepository, EntityManager, Not, Equal, In } from "typeorm";
import DataAccounting from "../entities/DataAccounting";
import DataAccountingModel from "../../models/data.accounting.model";

@EntityRepository()
export class DataAccountingRepository {
  constructor(private manager: EntityManager) { }

  createAndSave = (model: DataAccountingModel) => {
    const dataAccounting = new DataAccounting();
    if (model.hasOwnProperty("userName"))
      dataAccounting.userName = model.userName;
    if (model.hasOwnProperty("startTime"))
      dataAccounting.startTime = model.startTime;
    if (model.hasOwnProperty("sessionTime"))
      dataAccounting.sessionTime = `${model.sessionTime}`;
    if (model.hasOwnProperty("dataUsed"))
      dataAccounting.dataUsed = model.dataUsed;
    if (model.hasOwnProperty("calledStation"))
      dataAccounting.calledStation = model.calledStation;
    if (model.hasOwnProperty("callingStation"))
      dataAccounting.callingStation = model.callingStation;
    if (model.hasOwnProperty("locationId"))
      dataAccounting.locationId = model.locationId;
    if (model.hasOwnProperty("stopTime"))
      dataAccounting.stopTime = model.stopTime;
    if (model.hasOwnProperty("terminateCause"))
      dataAccounting.terminateCause = model.terminateCause;
    if (model.hasOwnProperty("planId")) dataAccounting.planId = model.planId;
    if (model.hasOwnProperty("userPlanId"))
      dataAccounting.userPlanId = model.userPlanId;
    if (model.hasOwnProperty("status")) dataAccounting.status = model.status;
    if (model.hasOwnProperty("sessionStatus"))
      dataAccounting.sessionStatus = model.sessionStatus;
    if (model.hasOwnProperty("category"))
      dataAccounting.category = model.category;
    if (model.hasOwnProperty("referenceId"))
      dataAccounting.referenceId = model.referenceId;
    dataAccounting.modifiedOn = new Date();
    return this.manager.save(dataAccounting);
  };

  update = (dataAccounting: DataAccounting) => {
    return this.manager.save(dataAccounting);
  };

  updateMany = (dataAccountings: DataAccounting[]) => {
    return this.manager.save(dataAccountings);
  };

  findOne = (userName: string) => {
    let findOptions: any = {
      where: { userName: userName },
    };
    return this.manager.findOne(DataAccounting, findOptions);
  };

  findByUserNameStatus = (userName: string, status: string) => {
    let findOptions: any = {
      where: { userName: userName, status: Not(Equal(status)) },
    };
    return this.manager.find(DataAccounting, findOptions);
  };

  findUsersActiveSessions = (userName: string) => {
    let findOptions: any = {
      order: {
        createdOn: "DESC",
        identifier: "DESC",
      },
      where: {
        userName: userName,
        status: Not(In(["Used", "SessionStop", "SessionComplete"])),
      },
    };
    return this.manager.find(DataAccounting, findOptions);
  };

  findAllActiveSessions = () => {
    let findOptions: any = {
      order: {
        createdOn: "DESC",
        identifier: "DESC",
      },
      where: { status: Not(In(["Used", "SessionStop", "SessionComplete"])) },
    };
    return this.manager.find(DataAccounting, findOptions);
  };

  findByUserNamePlanId = (userName: string, planId: String) => {
    let findOptions: any = {
      where: { userName: userName, planId: planId },
    };
    return this.manager.findOne(DataAccounting, findOptions);
  };
}
