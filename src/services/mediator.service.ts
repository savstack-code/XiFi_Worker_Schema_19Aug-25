import { DatabaseProvider } from "../database/database.provider";
import { DataSessionRepository } from "../database/repositories/data.session.repository";
import { DataSessionStopModel } from "../models/data.session.stop.model";
import { DataUserTokenRepository } from "../database/repositories/data.user.token.repository";
import _ from "lodash";

const Mediator = require("mediator-js").Mediator,
  mediator = new Mediator();

export class MediatorService {
  public subscibe() {
    mediator.subscribe("session-stop", async (data: DataSessionStopModel) => {
      const connection = await DatabaseProvider.getDbConnection(
        data.dbConnection
      );
      let dataSessionRepository = connection.getCustomRepository(
        DataSessionRepository
      );
      let dataUserTokenRepository = connection.getCustomRepository(
        DataUserTokenRepository
      );
      let totalTokens = 0;
      let balanceTokens = 0;
      if (data.dataUserTokenIds) {
        let tokenList = await dataUserTokenRepository.findTokensByIdentifiers(
          data.dataUserTokenIds
        );
        totalTokens = _.sumBy(tokenList, (o) => o.tokens);
        balanceTokens =
          (tokenList && tokenList.length) > 0 ? tokenList[0].balance : 0;
      }
      data.dataSessionModel.xiKasuTokens = totalTokens;
      data.dataSessionModel.xiKasuTokenBalance = balanceTokens;
      let dataSession = await dataSessionRepository.createAndSave(
        data.dataSessionModel
      );
    });
  }

  public publish(data: DataSessionStopModel) {
    mediator.publish("session-stop", data);
  }
}

export const mediatorService = new MediatorService();
