import DataAccountingSaveRequest, {
    IAccountingStartReq,
    IAccountingStopReq,
    IAccountingUpdateReq,
} from "../models/request/data.accounting.save.request";
import { ServiceResponse } from "../models/response/service.response";
import { DatabaseProvider } from "../database/database.provider";
import { DataAccountingRepository } from "../database/mongodb/repositories/data.accounting.repository";
import { DataUserTokenBalanceRepository } from "../database/mongodb/repositories/data.user.token.balance.repository";
import { DataSessionRepository } from "../database/mongodb/repositories/data.session.repository";
import _, { cond } from "lodash";
import DataAccountingModel from "../models/data.accounting.model";
import * as fs from "fs";
import appRoot from "app-root-path";
import DBConnectionModel from "../models/connection.model";
import logger, { sillyLogger } from "../config/winston.logger";
import DataAccounting from "../database/entities/DataAccounting";
import { DataUserPlanRepository } from "../database/repositories/data.user.plan.repository";
import { UserRepository } from "../database/repositories/user.repository";
import { QueryOptions } from "winston";
import { XiKasuConfigRepository } from "../database/mongodb/repositories/xiKasu.config.repository";
import DataUserTokenModel from "../models/data.user.token.model";
import { tokenService } from "./token.service";
import { TerminateCauseEnum } from "../enums/terminate-cause.enum";
import DataSessionModel from "../models/data.session.model";
import { DataSessionStopModel } from "../models/data.session.stop.model";
import { mediatorService } from "./mediator.service";
import { setError, setErrorWithStatus } from "../utils/shared";
const axios = require('axios')
const moment = require("moment")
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
    dataAccountingRepository: DataAccountingRepository
    xiKasuConfigRepository: XiKasuConfigRepository
    dataUserTokenBalanceRepository: DataUserTokenBalanceRepository
    dataSessionRepository: DataSessionRepository
    constructor() {
        this.dataAccountingRepository = new DataAccountingRepository();
        this.xiKasuConfigRepository = new XiKasuConfigRepository();
        this.dataUserTokenBalanceRepository = new DataUserTokenBalanceRepository();
        this.dataSessionRepository = new DataSessionRepository();
    }
    public async saveDataAccounting(
        dataAccountingRequest: DataAccountingSaveRequest
    ): Promise<ServiceResponse> {
        let serviceResponse = new ServiceResponse();
        console.log("in service")
        let pageFlag = true
        let page = 1
        // for active session
        console.log("Opened Session")
        while (pageFlag) {
            pageFlag = await this.dataAccountOpenSession(page, pageFlag)
            page++
        }
        // for closed sessions
        console.log("Closed Session")
        page = 1
        pageFlag = true
        while (pageFlag) {
            pageFlag = await this.dataAccountClosedSession(page, pageFlag)
            page++
        }
        serviceResponse.result = "Sessonify Called"
        serviceResponse.success = true;
        serviceResponse.statusCode = "200";
        return serviceResponse
    }

    public async dataAccountOpenSession(page: number, pageFlag: boolean) {
        let flag = false
        let apiUrl = `${process.env.CONTROLLER_URL}${process.env.API_VERSION}/freeradius/accounting?is_open=true&page=${page}`
        console.log(apiUrl)
        const r = await axios({
            method: 'get',
            url: apiUrl,
            headers: { "Authorization": "Bearer " + process.env.CONTROLLER_XIFI_ORG_UUID + " " + process.env.CONTROLLER_XIFI_ORG_TOKEN },
        }).catch((err: any) => {
            flag = true
        });
        if (flag) {
            return false
        }
        if (pageFlag && r.data) {
            for (let d of r.data) {
                try {
                    // console.log("D", d)
                    const condition = { $and: [{ sessionId: d.session_id }, { userName: d.username }] }
                    const existedSession = await this.dataAccountingRepository.findOne(condition)
                    // console.log("119", existedSession)
                    if (existedSession) {
                        // console.log("session existed 121")
                        const conditionTime = moment().subtract(7, "minutes").format('YYYY-MM-DD[T]HH:mm:ss.SSSSSS')
                        console.log("duplicate entry : ", d.update_time, conditionTime, d.update_time > conditionTime)
                        if (d.update_time >= conditionTime) {
                            console.log("update call")
                            //data deductions
                            // console.log(existedSession?.dataUsed?.download, "download")
                            // console.log(existedSession?.dataUsed?.upload, "upload")
                            const updated = await this.dataAccountingRepository.update(d)
                            // console.log(updated)
                            if (updated && existedSession?.dataUsed?.download && existedSession?.dataUsed?.upload) {
                                const ud = existedSession?.dataUsed?.download
                                const uu = existedSession?.dataUsed?.upload
                                const download = d.input_octets - ud
                                const upload = d.output_octets - uu
                                const usedDataDownload = await this.calculateTokensByBandwidth(download)
                                const usedDataUpload = await this.calculateTokensByBandwidth(upload)
                                const usedData = usedDataUpload + usedDataDownload
                                console.log("used Data : ", usedData)
                                const rtoken = await this.dataUserTokenBalanceRepository.deduceToken(existedSession.userName, usedData)
                                console.log("Balance :", rtoken)
                            }
                        }
                    } else {
                        console.log("create Call")
                        await this.dataAccountingRepository.createAndSave(d);
                    }
                } catch (e) {
                    console.log("error 123", e)
                }
            }
        }
        return true;
    }

    public async dataAccountClosedSession(page: number, pageFlag: boolean) {
        let flag = false
        let apiUrl = `${process.env.CONTROLLER_URL}${process.env.API_VERSION}/freeradius/accounting?is_open=false&page=${page}`
        console.log(apiUrl)
        const r = await axios({
            method: 'get',
            url: apiUrl,
            headers: { "Authorization": "Bearer " + process.env.CONTROLLER_XIFI_ORG_UUID + " " + process.env.CONTROLLER_XIFI_ORG_TOKEN },
        }).catch((err: any) => {
            flag = true
        });
        if (flag) {
            return false
        }
        if (pageFlag && r.data) {
            for (let d of r.data) {
                try {
                    // console.log("D", d)
                    const conditionTime = moment().subtract(7, "minutes").format('YYYY-MM-DD[T]HH:mm:ss.SSSSSS')
                    if (d.stop_time >= conditionTime) {
                        console.log("updating data")
                        //logic of closed session data deduction
                        const condition = { $and: [{ sessionId: d.session_id }, { userName: d.username }] }
                        const existedSession = await this.dataAccountingRepository.findOne(condition)
                        if (!existedSession) {
                            await this.dataAccountingRepository.createAndSave(d);
                        } else {
                            const existedSessions = await this.dataSessionRepository.findOne(existedSession.sessionId)
                            console.log(existedSessions, "existedSession")
                            if (!existedSessions) {
                                const updated = await this.dataAccountingRepository.update(d)
                                if (updated && existedSession?.dataUsed?.download && existedSession?.dataUsed?.upload) {
                                    const ud = existedSession?.dataUsed?.download
                                    const uu = existedSession?.dataUsed?.upload
                                    const download = d.input_octets - ud
                                    const upload = d.output_octets - uu
                                    const usedDataDownload = await this.calculateTokensByBandwidth(download)
                                    const usedDataUpload = await this.calculateTokensByBandwidth(upload)
                                    const usedData = usedDataUpload + usedDataDownload
                                    console.log("used Data : ", usedData)
                                    const remainingBalance = await this.dataUserTokenBalanceRepository.deduceToken(existedSession.userName, usedData)
                                    const dataSessionModel: any = {}
                                    dataSessionModel.sessionId = existedSession.sessionId
                                    dataSessionModel.userName = updated.userName
                                    dataSessionModel.startTime = updated.startTime
                                    dataSessionModel.sessionTime = updated.sessionTime
                                    dataSessionModel.sessionTotalData = d.input_octets + d.output_octets
                                    dataSessionModel.calledStation = updated.calledStation
                                    dataSessionModel.callingStation = updated.callingStation
                                    dataSessionModel.locationId = "7032"
                                    dataSessionModel.stopTime = updated.stopTime
                                    dataSessionModel.terminateCause = updated.terminateCause
                                    dataSessionModel.status = "SessionComplete"
                                    dataSessionModel.category = "XiFiConnect"
                                    dataSessionModel.xiKasuTokens = await this.calculateTokensByBandwidth(d.input_octets + d.output_octets)
                                    dataSessionModel.xiKasuTokenBalance = remainingBalance
                                    await this.dataSessionRepository.createAndSave(dataSessionModel)
                                }
                            }
                        }
                    }
                } catch (e) {
                    console.log("error 123", e)
                }
            }
        }
        return true;
    }

    private async calculateTokensByBandwidth(
        dataUsed: number
    ): Promise<number> {
        let usedTokens = 0;
        let xiKasuConfigs = await this.xiKasuConfigRepository.findByCategory(
            "XiFiConnect"
        );
        if (xiKasuConfigs) {
            let configTokens = xiKasuConfigs?.xiKasuTokens || 1;
            let configBandwidth = xiKasuConfigs?.bandwidth;
            //50 - 50 policy
            usedTokens =
                Math.round(dataUsed / Number(configBandwidth)) * configTokens;
        }
        return usedTokens;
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