import { Connection } from "typeorm";
// import Bottleneck from "bottleneck";
import { UserRepository } from "../../database/repositories/user.repository";
import logger from "../../config/winston.logger";
import User from "../../database/entities/User";
import { getSessionHistory, IDataUses } from "../../utils/soap/sessionHistory";
import { DataUserTokenBalanceRepository } from "../../database/repositories/data.user.token.balance.repository";
import { DataAccountingRepository } from "../../database/repositories/data.accounting.repository";
import DataUserTokenModel from "../../models/data.user.token.model";
import { getMiliSecond } from "../../utils/timeUtil";
import { tokenService } from "../token.service";
import DBConnectionModel from "../../models/connection.model";
import DataAccounting from "../../database/entities/DataAccounting";
import { mediatorService } from "../mediator.service";

export class UserDataService {
  constructor(
    private dbCon: Connection,
    private dbConnModel: DBConnectionModel
  ) {}
  async fetchAndProcessUser() {
    const userRepo = this.dbCon.getCustomRepository(UserRepository);
    const users = await userRepo.findRailTelUsers();
    // const limiter = new Bottleneck({
    //   maxConcurrent: parseInt(process.env.MAX_CONCURRENT || "1"),
    //   minTime: 333,
    // });
    logger.info(`Total user to process: ${users.length}`);
    Promise.all(
      users.map((u) => {
        return this.processUser(u);
      })
    )
      .then(() => {
        logger.info("all user processed");
      })
      .catch((err) => {
        logger.error(`Unable to process: ${err.message}`);
      });
    // users.map((u) => {
    //   limiter
    //     .schedule(() => {
    //       return this.processUser(u);
    //     })
    //     .then((result) => {
    //       logger.info("All user processed");
    //     })
    //     .catch((err) => {
    //       logger.error(`Error on processing user's data: ${err.message}`);
    //     });
    // });
  }
  async processUser(user: User) {
    if (!user.railTelOrgNo) {
      logger.debug(`User doesn't have orgNo`);
      return Promise.resolve();
    }
    const userData = await getSessionHistory(user.railTelOrgNo);
    if (!userData) {
      logger.debug(`No uses history found for user ${user.userID} `);
      return Promise.resolve();
    }
    logger.debug(
      `Got uses history ${userData.length} for user ${user.userID} user.railTelLastSessId: ${user.railTelLastSessId}`
    );
    logger.debug(`Processing data: ${JSON.stringify(userData)}`);
    for (const ud of userData) {
      if (user.railTelLastSessId) {
        logger.debug(
          `user: ${user.userID}, railTelLastSessId: ${user.railTelLastSessId}, currentSesId: ${ud.sesNo}`
        );
        if (user.railTelLastSessId < ud.sesNo) {
          await this.deductUserToken(user, ud);
        } else {
          logger.debug(
            `user: ${user.userID}, not deducting because current session has already deducted`
          );
        }
      } else {
        await this.deductUserToken(user, ud);
      }
    }
  }
  async deductUserToken(userInfo: User, dataUses: IDataUses) {
    const userRepo = this.dbCon.getCustomRepository(UserRepository);
    /** get updated user */
    const user = await userRepo.findByUserId(userInfo.userID);
    if (!user) {
      logger.error("no user found");
      return Promise.resolve();
    }

    const totalUses = dataUses.total;
    const tokens = Math.round(totalUses / 1000000); // convert it to MB
    logger.debug(
      `token deduct for user ${user.userID}, totaluses: ${totalUses}, tokens: ${tokens}, state: ${dataUses.state}`
    );
    const dataAccountingRepo = this.dbCon.getCustomRepository(
      DataAccountingRepository
    );
    const activeSessions = await dataAccountingRepo.findUsersActiveSessions(
      user.apUserName
    );
    let dataAccounting: DataAccounting;
    const dataAccountingModel = {
      userName: user.apUserName,
      startTime: dataUses.startDt,
      //    sessionTime: dataUses.duration
      dataUsed: totalUses,
      sessionTotalData: totalUses,

      calledStation: dataUses.macaddr,
      callingStation: dataUses.macaddr,
      planId: user.currentPlanId,
      category: user.currentPlanId,
      status: dataUses.state === "C" ? "SessionComplete" : "SessionStart",
    };
    if (activeSessions.length > 0) {
      logger.debug(
        `updating existing session: ${user.userID}, tokens: ${totalUses} state: ${dataUses.state}`
      );
      const firstSess = activeSessions[0];
      if (dataUses.state === "C") {
        firstSess.status = "SessionStop";
      } else {
        firstSess.status = "SessionUpdate";
      }
      firstSess.dataUsed = firstSess.dataUsed + totalUses;
      await dataAccountingRepo.updateMany([firstSess]);
      dataAccounting = firstSess;
    } else {
      logger.debug(
        `creating new session: ${user.userID}, tokens: ${totalUses} state: ${dataUses.state}`
      );
      dataAccounting = await dataAccountingRepo.createAndSave(
        dataAccountingModel
      );
    }
    if (dataUses.state == "C" && tokens >= 1) {
      logger.debug(
        `Deducting token for user: ${user.userID}, tokens: ${tokens},`
      );
      let dataUserTokenModel: DataUserTokenModel = {
        userId: user.userID,
        referenceNo: dataUses.actName,
        transactionType: "Dr",
        status: "Debited",
        tokens: tokens,
        source: "XiFiFree",
        session_time: getMiliSecond(dataUses.duration),
      };
      let createTokenResponse = await tokenService.saveTokens(
        dataUserTokenModel,
        this.dbConnModel
      );
      const dataUserTokenIds = [];
      if (createTokenResponse.success) {
        dataAccounting.referenceId = createTokenResponse.result.dataUserTokenId;
        dataUserTokenIds.push(parseInt(dataAccounting.referenceId));
        await dataAccountingRepo.update(dataAccounting);
      }

      mediatorService.publish({
        dbConnection: this.dbConnModel,
        dataSessionModel: dataAccountingModel,
        dataUserTokenIds,
      });

      //   const dataUserTokenBalRepo = this.dbCon.getCustomRepository(
      //     DataUserTokenBalanceRepository
      //   );
      //   await dataUserTokenBalRepo.createAndSave({
      //     userId: user.userID,
      //     tokens: Math.round(tokens),
      //     status: "Active",
      //   });
    }
    if (user.railTelLastSessId) {
      if (user.railTelLastSessId < dataUses.sesNo) {
        user.railTelLastSessId = dataUses.sesNo;
      }
    } else {
      user.railTelLastSessId = dataUses.sesNo;
    }
    await userRepo.update(user);
  }
}
