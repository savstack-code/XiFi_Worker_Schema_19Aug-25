import { EntityRepository, Repository, EntityManager, In } from "typeorm";
import DataUserToken from "../entities/DataUserToken";
import DataUserTokenModel from "../../models/data.user.token.model";
import { subMilliseconds } from "date-fns";

@EntityRepository()
export class DataUserTokenRepository {
  constructor(private manager: EntityManager) {}

  createAndSave = async (dataUserTokenModel: DataUserTokenModel) => {
    const dataUserToken = new DataUserToken();
    dataUserToken.userId = dataUserTokenModel.userId;
    dataUserToken.tokens = dataUserTokenModel.tokens;
    dataUserToken.balance = dataUserTokenModel.balance;
    dataUserToken.referenceNo = dataUserTokenModel.referenceNo;
    dataUserToken.status = dataUserTokenModel.status;
    dataUserToken.transactionType = dataUserTokenModel.transactionType;
    dataUserToken.source = dataUserTokenModel.source;
    dataUserToken.modifiedBy = "System";
    dataUserToken.createdBy = "System";
    dataUserToken.createdOn = new Date();
    return this.manager.save(dataUserToken);
  };

  update = async (dataUserToken: DataUserToken) => {
    return this.manager.save(dataUserToken);
  };

  findByReferenceNo(source: string, userId: string, referenceNo: string) {
    return this.manager.findOne(DataUserToken, {
      order: {
        createdOn: "DESC",
      },
      where: { source: source, userId: userId, referenceNo: referenceNo },
    });
  }

  findTokensByIdentifiers(identifiers: number[]) {
    if (!Array.isArray(identifiers) || identifiers.length === 0) {
      return Promise.resolve([]);
    }
    const findOptions: any = {
      order: {
        createdOn: "DESC",
      },
      select: ["tokens", "balance"],
      where: { identifier: In(identifiers) },
    };
    return this.manager.find(DataUserToken, findOptions);
  }
}
