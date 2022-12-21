import DataAccountingSaveRequest, {
  IAccountingStartReq,
  IAccountingStopReq,
  IAccountingUpdateReq,
} from "../models/request/data.accounting.save.request";
import { ServiceResponse } from "../models/response/service.response";
import { DatabaseProvider } from "../database/database.provider";
import { DataAccountingRepository } from "../database/repositories/data.accounting.repository";
import _ from "lodash";
import DataAccountingModel from "../models/data.accounting.model";
import * as fs from "fs";
import appRoot from "app-root-path";
import DBConnectionModel from "../models/connection.model";
import logger, { sillyLogger } from "../config/winston.logger";
import DataAccounting from "../database/entities/DataAccounting";
import { DataUserPlanRepository } from "../database/repositories/data.user.plan.repository";
import { UserRepository } from "../database/repositories/user.repository";
import { QueryOptions } from "winston";
import { XiKasuConfigRepository } from "../database/repositories/xiKasu.config.repository";
import DataUserTokenModel from "../models/data.user.token.model";
import { tokenService } from "./token.service";
import { TerminateCauseEnum } from "../enums/terminate-cause.enum";
import DataSessionModel from "../models/data.session.model";
import { DataSessionStopModel } from "../models/data.session.stop.model";
import { mediatorService } from "./mediator.service";
import { setError, setErrorWithStatus } from "../utils/shared";
const axios = require('axios')

interface IAccountingStart extends IAccountingStartReq {
  status: "SessionStart";
}
interface IAccountingUpdate extends IAccountingUpdateReq {
  status: "SessionUpdate";
}
interface IAccountingStop extends IAccountingStopReq {
  status: "SessionStop";
}
export class DataAccountingService {
  public async saveDataAccounting(
    dataAccountingRequest: DataAccountingSaveRequest
  ): Promise<ServiceResponse> {
    let serviceResponse = new ServiceResponse();

    //axios controller api call accounting
    // https://controller.xifi-janwani.com/api/v1/freeradius/accounting?username=t@gmail.com
    let apiUrl = `${process.env.CONTROLLER_URL}${process.env.API_VERSION}/freeradius/accounting?username=t@gmail.com`
    const r = await axios({
      method: 'post',
      url: apiUrl,
    });
    if (r.data.success == false) {
      return setErrorWithStatus(
        serviceResponse,
        r.data.errors[0],
        r.data.statusCode
      );
    }
    console.log(r.data.result)

    // let dbConfigData = await fs.readFileSync(
    //   `${appRoot}/db.config.json`,
    //   "utf8"
    // );
    // if (dbConfigData && dbConfigData.length > 0) {
    //   let dbConnectionsData = JSON.parse(dbConfigData);
    //   if (
    //     dbConnectionsData &&
    //     dbConnectionsData.connections &&
    //     dbConnectionsData.connections.length > 0
    //   ) {
    let accountingStartData = _.map<IAccountingStartReq, IAccountingStart>(
      dataAccountingRequest.accounting_start,
      (item) => {
        // item.status = "SessionStart";
        // return item;
        return { ...item, status: "SessionStart" };
      }
    );
    let accountingUpdateData = _.map<
      IAccountingUpdateReq,
      IAccountingUpdate
    >(dataAccountingRequest.accounting_update, (item: any) => {
      item.status = "SessionUpdate";
      return item;
    });
    let accountingStopData = _.map<IAccountingStopReq, IAccountingStop>(
      dataAccountingRequest.accounting_stop,
      (item: any) => {
        item.status = "SessionStop";
        return item;
      }
    );

    let totalData = _.concat<
      IAccountingStart | IAccountingStop | IAccountingUpdate
    >(accountingStartData, accountingUpdateData, accountingStopData);
    let groupedData = _.groupBy(totalData, "username");

    // _.forEach(dbConnectionsData.connections, async (connection: any) => {
    //   let dbConnection: DBConnectionModel = {
    //     name: connection.name,
    //     host: connection.host,
    //     username: connection.username,
    //     password: connection.password,
    //     database: connection.database,
    //   };
    // let response = await this.saveData(dbConnection, groupedData);
    // if (response.success) {
    //   logger.info(`Session data saved in ${connection.database}.`);
    // } else {
    //   logger.info(`Session data not saved in ${connection.database}.`);
    // }
    // });
    // }
    // }

    serviceResponse.success = true;
    serviceResponse.statusCode = "200";
    serviceResponse.result = {
      message: "Data Saved successfully",
    };
    return serviceResponse;
  }

  private async saveData(
    dbConnection: DBConnectionModel,
    groupedData: {
      [useName: string]: (
        | IAccountingStart
        | IAccountingStop
        | IAccountingUpdate
      )[];
    }
  ): Promise<ServiceResponse> {
    let serviceResponse = new ServiceResponse();

    const connection = await DatabaseProvider.getDbConnection(dbConnection);
    let dataUserRepository = connection.getCustomRepository(UserRepository);
    let dataUsers = await dataUserRepository.findApUsers();
    if (dataUsers && dataUsers.length > 0) {
      let dataAccountingRepository = await connection.getCustomRepository(
        DataAccountingRepository
      );
      let dataAccountings = await dataAccountingRepository.findAllActiveSessions();
      _.forEach(groupedData, async (items, useName) => {
        let dataUser = _.find(dataUsers, (x) => x.apUserName == useName);
        if (dataUser) {
          let userAccountings = _.filter(
            dataAccountings,
            (x) => x.userName == useName
          );
          let sessionStart = _.find(items, (x) => x.status == "SessionStart");
          let sessionUpdate = _.find(items, (x) => x.status == "SessionUpdate");
          let sessionStop = _.find(items, (x) => x.status == "SessionStop");
          let latestRecord:
            | IAccountingStart
            | IAccountingStop
            | IAccountingUpdate
            | undefined;
          if (sessionStart) {
            latestRecord = _.assign(latestRecord, sessionStart);
          }
          if (sessionUpdate) {
            latestRecord = _.assign(latestRecord, sessionUpdate);
          }
          if (
            sessionStop &&
            sessionStart &&
            sessionStart.start_time == sessionStop.start_time
          ) {
            latestRecord = _.assign(latestRecord, sessionStop);
          } else if (sessionStop) {
            latestRecord = _.assign(latestRecord, sessionStop);
          }
          let currentPlanId = dataUser.currentPlanId;
          if (currentPlanId == "XiFiConnect") {
            if (latestRecord) {
              let dataAccountingModel = this.buildDataAccountingModel(
                latestRecord,
                undefined,
                "XiFiConnect"
              );
              if (userAccountings && userAccountings.length > 0) {
                let userAccounting = _.find(
                  userAccountings,
                  (x) => x.category == currentPlanId
                );
                if (userAccounting && latestRecord) {
                  //Existed session
                  if (
                    userAccounting.startTime.toString() ==
                    latestRecord.start_time
                  ) {
                    let dataConsumedSoFar = _.chain(userAccountings)
                      .filter((x) => {
                        return x.startTime == dataAccountingModel.startTime;
                      })
                      .sumBy((o) => {
                        return parseFloat(o.dataUsed);
                      })
                      .value();

                    let dataUsed =
                      dataConsumedSoFar &&
                        parseFloat(dataAccountingModel.dataUsed) -
                        dataConsumedSoFar >=
                        0
                        ? parseFloat(dataAccountingModel.dataUsed) -
                        dataConsumedSoFar
                        : dataAccountingModel.dataUsed;
                    dataAccountingModel.dataUsed = dataUsed;
                  }
                }
              }
              let sessionSaveRespone = await this.saveSession(
                userAccountings,
                dataAccountingRepository,
                dbConnection,
                dataAccountingModel
              );
            }
          } else {
            if (sessionStart && sessionStop) {
              if (sessionStart.start_time == sessionStop.start_time) {
                //if exist with current plan, update with stop
                if (userAccountings && userAccountings.length > 0) {
                  let userAccounting = _.find(
                    userAccountings,
                    (x) => x.planId == currentPlanId
                  );
                  if (userAccounting) {
                    let response = await this.saveSessions(
                      dataUser.userID,
                      dbConnection,
                      sessionStop,
                      currentPlanId,
                      userAccounting,
                      dataAccountingRepository
                    );
                  } else {
                    //if not exist with current plan, create with stop
                    let response = await this.saveSessions(
                      dataUser.userID,
                      dbConnection,
                      sessionStop,
                      currentPlanId,
                      userAccounting,
                      dataAccountingRepository
                    );
                  }
                }
              } else {
                //Assumes Plan Change Here //compare with previuos plan start time and update with stop
                if (userAccountings && userAccountings.length > 0) {
                  let userAccounting = _.find(
                    userAccountings,
                    (x) => x.planId != currentPlanId
                  );
                  if (userAccounting) {
                    // if (sessionStop.startTime == userAccounting.startTime) {
                    // possible better solution then this
                    if (
                      sessionStop.start_time ==
                      userAccounting.startTime.toString()
                    ) {
                      let response = await this.saveSessions(
                        dataUser.userID,
                        dbConnection,
                        sessionStop,
                        userAccounting.planId,
                        userAccounting,
                        dataAccountingRepository
                      );
                    }
                  }
                }
              }
            } else {
              if (
                userAccountings &&
                userAccountings.length > 0 &&
                latestRecord
              ) {
                let userAccounting = _.find(
                  userAccountings,
                  (x) => x.planId == currentPlanId
                );
                if (userAccounting) {
                  let response = await this.saveSessions(
                    dataUser.userID,
                    dbConnection,
                    latestRecord,
                    currentPlanId,
                    userAccounting,
                    dataAccountingRepository
                  );
                } else {
                  //if not exist with current plan, create with stop
                  let response = await this.saveSessions(
                    dataUser.userID,
                    dbConnection,
                    latestRecord,
                    currentPlanId,
                    userAccounting,
                    dataAccountingRepository
                  );
                }
              }
            }
          }
        }
      });
    }

    serviceResponse.success = true;
    serviceResponse.statusCode = "200";
    serviceResponse.result = {
      message: "Data Saved successfully",
    };
    return serviceResponse;
  }

  private async saveSession(
    userAccountings: DataAccounting[],
    dataAccountingRepository: DataAccountingRepository,
    dbConnection: DBConnectionModel,
    dataAccountingModel: DataAccountingModel
  ): Promise<ServiceResponse> {
    let serviceResponse = new ServiceResponse();
    let currentSessionAccountings: DataAccounting[] = [];
    if (dataAccountingModel.sessionStatus == "SessionStop") {
      if (userAccountings && userAccountings.length > 0) {
        currentSessionAccountings = _.chain(userAccountings)
          .filter((x) => {
            return x.startTime == dataAccountingModel.startTime;
          })
          .map((x) => {
            x.status = "SessionComplete";
            return x;
          })
          .value();

        let updateManyResponse = await dataAccountingRepository.updateMany(
          currentSessionAccountings
        );
        dataAccountingModel.status = "SessionComplete";
      }
    }

    let dataAccounting = await dataAccountingRepository.createAndSave(
      dataAccountingModel
    );
    if (
      dataAccountingModel.terminateCause != TerminateCauseEnum.SessionTimeout
    ) {
      let tokens = await this.calculateTokensByBandwidth(
        dbConnection,
        parseFloat(dataAccountingModel.dataUsed)
      );
      if (tokens > 0) {
        let dataUserTokenModel: DataUserTokenModel = {
          userId: dataAccountingModel.userName.replace("@xifi", ""),
          referenceNo: dataAccounting.identifier.toString(),
          transactionType: "Dr",
          status: "Debited",
          tokens: tokens,
          source: dataAccountingModel.category,
          session_time: dataAccountingModel.sessionTime,
        };
        let createTokenResponse = await tokenService.saveTokens(
          dataUserTokenModel,
          dbConnection
        );
        if (createTokenResponse.success) {
          dataAccounting.referenceId =
            createTokenResponse.result.dataUserTokenId;
          dataAccounting = await dataAccountingRepository.update(
            dataAccounting
          );
        }
      }
      if (dataAccountingModel.sessionStatus == "SessionStop") {
        let dataSessionModel: DataSessionModel = Object.assign(
          {},
          dataAccountingModel
        );
        let dataUserTokenIds = _.chain(currentSessionAccountings)
          .filter((x) => {
            return x.referenceId != null;
          })
          .map((x) => parseInt(x.referenceId))
          .value();

        if (dataAccounting && dataAccounting.referenceId) {
          dataUserTokenIds.push(parseInt(dataAccounting.referenceId));
        }
        let dataSessionStopModel: DataSessionStopModel = {
          dbConnection: dbConnection,
          dataSessionModel: dataSessionModel,
          dataUserTokenIds:
            dataUserTokenIds && dataUserTokenIds.length > 0
              ? dataUserTokenIds
              : [],
        };
        mediatorService.publish(dataSessionStopModel);
      }
    }

    serviceResponse.success = true;
    serviceResponse.statusCode = "200";
    serviceResponse.result = {
      message: "Data Session successfully saved.",
    };
    return serviceResponse;
  }

  private async calculateTokensByBandwidth(
    dbConnection: DBConnectionModel,
    dataUsed: number
  ): Promise<number> {
    let usedTokens = 0;
    const connection = await DatabaseProvider.getDbConnection(dbConnection);
    let xiKasuConfigRepository = connection.getCustomRepository(
      XiKasuConfigRepository
    );
    let xiKasuConfigs = await xiKasuConfigRepository.findByCategory(
      "XiFiConnect"
    );
    if (xiKasuConfigs && xiKasuConfigs.length > 0) {
      let configTokens = xiKasuConfigs[0].xiKasuTokens;
      let configBandwidth = xiKasuConfigs[0].bandwidth;
      //50 - 50 policy
      usedTokens =
        Math.round(dataUsed / parseInt(configBandwidth)) * configTokens;
    }
    return usedTokens;
  }

  private async updateDataAccounting(
    dataAccounting: DataAccounting,
    dataAccouningRepository: DataAccountingRepository,
    dataAccountingModel: DataAccountingModel
  ) {
    let serviceResponse = new ServiceResponse();

    dataAccounting.startTime = dataAccountingModel.startTime;
    if (dataAccountingModel.sessionTime) {
      dataAccounting.sessionTime = `${dataAccountingModel.sessionTime}`;
    }
    dataAccounting.dataUsed = dataAccountingModel.dataUsed;
    dataAccounting.calledStation = dataAccountingModel.calledStation;
    dataAccounting.callingStation = dataAccountingModel.callingStation;
    dataAccounting.locationId = dataAccountingModel.locationId;
    dataAccounting.stopTime = dataAccountingModel.stopTime;
    dataAccounting.terminateCause = dataAccountingModel.terminateCause;
    dataAccounting.planId = dataAccountingModel.planId;
    dataAccounting.status = dataAccountingModel.status;
    dataAccounting.category = dataAccountingModel.category
      ? dataAccountingModel.category
      : null;
    dataAccounting.referenceId = dataAccountingModel.referenceId
      ? dataAccountingModel.referenceId
      : null;
    dataAccounting.modifiedOn = new Date();
    let updatedRecord = await dataAccouningRepository.update(dataAccounting);

    serviceResponse.success = true;
    serviceResponse.statusCode = "200";
    serviceResponse.result = updatedRecord;
    return serviceResponse;
  }

  private buildDataAccountingModel(
    accountingRecord: IAccountingStart | IAccountingStop | IAccountingUpdate,
    planId?: string,
    planType?: string
  ): DataAccountingModel {
    let dataUsed: any = 0;
    if (Object.keys(accountingRecord).length > 0) {
      if (accountingRecord.hasOwnProperty("download")) {
        dataUsed = parseFloat(accountingRecord.download);
      }
      if (accountingRecord.hasOwnProperty("upload")) {
        dataUsed = dataUsed + parseFloat(accountingRecord.upload);
      }
    }

    let dataAccountingModel: DataAccountingModel = {
      userName: accountingRecord.username || "",

      startTime: accountingRecord.hasOwnProperty("start_time")
        ? this.convertTime(accountingRecord.start_time)
        : null,
      sessionTime: accountingRecord.session_time
        ? parseFloat(accountingRecord.session_time)
        : 0,
      dataUsed: dataUsed,
      sessionTotalData: dataUsed,
      calledStation: accountingRecord.hasOwnProperty("called_station")
        ? accountingRecord.called_station
        : null,
      callingStation: accountingRecord.hasOwnProperty("calling_station")
        ? accountingRecord.calling_station
        : null,
      locationId: accountingRecord.hasOwnProperty("location_id")
        ? accountingRecord.location_id
        : null,
      stopTime: accountingRecord.stop_time
        ? this.convertTime(accountingRecord.stop_time)
        : null,
      terminateCause: accountingRecord.hasOwnProperty("terminate_cause")
        ? accountingRecord.terminate_cause
        : null,
      planId: planId ? planId : null,
      category: planType ? planType : null,
      status: accountingRecord.hasOwnProperty("status")
        ? accountingRecord.status
        : null,
      sessionStatus: accountingRecord.hasOwnProperty("status")
        ? accountingRecord.status
        : null,
    };

    return dataAccountingModel;
  }

  /** returns ts + 10:30 */
  private convertTime(ts: string) {
    return new Date(
      new Date("2020-11-23 13:18:56").getTime() + (10 * 60 + 30) * 60 * 1000
    );
  }

  private async updateDataUserPlan(
    userId: string,
    dbConnection: DBConnectionModel,
    userName: string,
    planId: string,
    dataUsed: any
  ): Promise<ServiceResponse> {
    let serviceResponse = new ServiceResponse();
    const connection = await DatabaseProvider.getDbConnection(dbConnection);
    let dataUserPlanRepository = connection.getCustomRepository(
      DataUserPlanRepository
    );
    let dataUserPlan = await dataUserPlanRepository.findUserValidActivePlan(
      planId,
      userId
    );
    if (dataUserPlan) {
      //deduce useddata
      let remainingData =
        parseInt(dataUserPlan.remainingData) - parseInt(dataUsed);
      if (remainingData <= 0) {
        dataUserPlan.status = "Used";
      }
      dataUserPlan.remainingData = remainingData.toString();
      let updateRecord = await dataUserPlanRepository.update(dataUserPlan);
      logger.info(
        `Data updated for the user ${userName}, used data is ${dataUsed} and remaining data is ${remainingData}`
      );
      serviceResponse.result = updateRecord;
      serviceResponse.success = true;
      serviceResponse.statusCode = "200";
      return serviceResponse;
    }
    return serviceResponse;
  }

  private async saveSessions(
    userId: string,
    dbConnection: DBConnectionModel,
    sessionData: IAccountingStart | IAccountingStop | IAccountingUpdate,
    planId: string,
    dataAccounting: DataAccounting | any,
    dataAccountingRepository: DataAccountingRepository
  ) {
    let serviceResponse = new ServiceResponse();
    let dataAccountingModel = this.buildDataAccountingModel(
      sessionData,
      planId
    );
    let dataUsed =
      dataAccounting &&
        dataAccounting.dataUsed &&
        !isNaN(dataAccounting.dataUsed as any) &&
        parseFloat(dataAccountingModel.dataUsed) -
        parseFloat(dataAccounting.dataUsed) >=
        0
        ? parseFloat(dataAccountingModel.dataUsed) -
        parseFloat(dataAccounting.dataUsed)
        : dataAccountingModel.dataUsed;
    let response = await this.updateDataUserPlan(
      userId,
      dbConnection,
      dataAccountingModel.userName,
      dataAccountingModel.planId,
      dataUsed
    );
    if (response.success) {
      let dataUserPlan = response.result;
      dataAccountingModel.userPlanId = dataUserPlan.id;
      if (dataUserPlan.status == "Used") {
        dataAccountingModel.status = "Used";
      }
    }
    if (dataAccounting) {
      let dataAccountingUpdateResponse = await this.updateDataAccounting(
        dataAccounting,
        dataAccountingRepository,
        dataAccountingModel
      );
    } else {
      let dataAccountingCreateResponse = await dataAccountingRepository.createAndSave(
        dataAccountingModel
      );
    }
    serviceResponse.success = true;
    serviceResponse.statusCode = "200";
    return serviceResponse;
  }

  public async getLogHistory(query: any): Promise<ServiceResponse> {
    let serviceResponse = new ServiceResponse();
    let fromMS =
      new Date().getTime() - parseInt(query.days) * 24 * 60 * 60 * 1000;
    const options: QueryOptions = {
      from: new Date(fromMS),
      until: new Date(),
      limit: query.pageSize,
      start: (query.currentPage - 1) * query.pageSize,
      order: "desc",
      fields: ["message"],
    };

    return new Promise(function (resolve, reject) {
      // Do async job
      sillyLogger.query(options, (err: any, results: any) => {
        if (err) {
          /* TODO: handle me */
          //throw err;
          reject(err);
        } else {
          let history = _.map(results.file, (item: any) => item.message);
          serviceResponse.result = history;
          serviceResponse.success = true;
          serviceResponse.statusCode = "200";
          resolve(serviceResponse);
        }
      });
    });
  }
}

export const dataAccountingService = new DataAccountingService();
