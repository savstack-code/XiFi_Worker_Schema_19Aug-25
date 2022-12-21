import { ServiceResponse } from "../models/response/service.response";
import { DatabaseProvider } from "../database/database.provider";
import { DataUserTokenRepository } from "../database/repositories/data.user.token.repository";
import DataUserTokenModel from "../models/data.user.token.model";
import _ from "lodash";
import { DataUserTokenBalanceRepository } from "../database/repositories/data.user.token.balance.repository";
import DataUserTokenBalanceModel from "../models/data.user.token.balance.model";
import DBConnectionModel from "../models/connection.model";
import logger from "../config/winston.logger";

export class TokenService {
  public async saveTokens(
    dataUserTokenModel: DataUserTokenModel,
    dbConnectionModel: DBConnectionModel
  ): Promise<ServiceResponse> {
    let { tokens, session_time, transactionType } = dataUserTokenModel;
    let serviceResponse = new ServiceResponse();
    let balanceTokens = 0;
    const connection = await DatabaseProvider.getDbConnection(
      dbConnectionModel
    );
    let dataUserTokenBalanceRepository = connection.getCustomRepository(
      DataUserTokenBalanceRepository
    );
    let dataUserTokenBalance = await dataUserTokenBalanceRepository.findOne(
      dataUserTokenModel.userId
    );
    if (dataUserTokenBalance) {
      const { previousSessionTime, previousUses } = dataUserTokenBalance;
      logger.info(
        `userId:${dataUserTokenModel.userId}, tokens:${tokens}, previousSessionTime: ${previousSessionTime}, previousUses :${previousUses} `
      );
      if (typeof session_time === "number" && transactionType === "Dr") {
        if (
          previousSessionTime &&
          previousSessionTime <= session_time &&
          previousUses &&
          previousUses < tokens
        ) {
          tokens = tokens - previousUses;
        }
        dataUserTokenBalance.previousSessionTime = session_time;
        dataUserTokenBalance.previousUses = tokens;
      }

      balanceTokens =
        dataUserTokenModel.transactionType == "Dr"
          ? dataUserTokenBalance.tokens - tokens
          : dataUserTokenBalance.tokens + tokens;
      dataUserTokenBalance.tokens = balanceTokens;

      dataUserTokenBalance.modifiedOn = new Date();
      dataUserTokenBalance = await dataUserTokenBalanceRepository.update(
        dataUserTokenBalance
      );
    } else {
      balanceTokens = tokens;
      let dataUserTokenBalanceModel: DataUserTokenBalanceModel = {
        userId: dataUserTokenModel.userId,
        tokens: balanceTokens,
        status: "Active",
      };
      dataUserTokenBalance = await dataUserTokenBalanceRepository.createAndSave(
        dataUserTokenBalanceModel
      );
    }
    let dataUserTokenRepository = connection.getCustomRepository(
      DataUserTokenRepository
    );
    dataUserTokenModel.balance = balanceTokens;
    let dataUserToken = await dataUserTokenRepository.createAndSave(
      dataUserTokenModel
    );
    serviceResponse.success = true;
    serviceResponse.statusCode = "200";
    serviceResponse.result = {
      dataUserTokenId: dataUserToken.identifier,
      tokensEarned: tokens,
      totalTokens: dataUserTokenBalance.tokens,
    };
    return serviceResponse;
  }
}
export const tokenService = new TokenService();
