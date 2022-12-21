import { EntityRepository, Repository, EntityManager } from "typeorm";
import DataUserTokenBalance from "../entities/DataUserTokenBalance";
import DataUserTokenBalanceModel from "../../models/data.user.token.balance.model";

@EntityRepository()
export class DataUserTokenBalanceRepository {
  constructor(private manager: EntityManager) {}

  createAndSave = async (
    dataUserTokenBalanceModel: DataUserTokenBalanceModel
  ) => {
    const dataUserTokenBalance = new DataUserTokenBalance();
    dataUserTokenBalance.userId = dataUserTokenBalanceModel.userId;
    dataUserTokenBalance.tokens = dataUserTokenBalanceModel.tokens;
    dataUserTokenBalance.status = dataUserTokenBalanceModel.status;
    if (typeof dataUserTokenBalanceModel.previousSessionTime === "number") {
      dataUserTokenBalance.previousSessionTime =
        dataUserTokenBalanceModel.previousSessionTime;
    }
    if (typeof dataUserTokenBalanceModel.previousUses === "number") {
      dataUserTokenBalance.previousUses =
        dataUserTokenBalanceModel.previousUses;
    }
    dataUserTokenBalance.modifiedBy = "System";
    dataUserTokenBalance.createdBy = "System";
    dataUserTokenBalance.createdOn = new Date();
    return this.manager.save(dataUserTokenBalance);
  };

  update = async (dataUserTokenBalance: DataUserTokenBalance) => {
    return this.manager.save(dataUserTokenBalance);
  };

  findOne(userId: string) {
    return this.manager.findOne(DataUserTokenBalance, {
      where: { userId: userId },
    });
  }
}
