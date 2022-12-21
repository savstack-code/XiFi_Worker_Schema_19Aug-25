import DataUserTokenModel from "../models/dataUserToken.model";
import { subMilliseconds } from "date-fns";

export class DataUserTokenRepository {

    createAndSave = async (dataUserTokenModel: any) => {
        const dataUserToken = new DataUserTokenModel();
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
        return dataUserToken.save();
    };

    update = async (dataUserToken: any) => {
        return DataUserTokenModel.updateOne({ userId: dataUserToken.userId }, { $set: { dataUserToken } });
    };

    findByReferenceNo(source: string, userId: string, referenceNo: string) {
        return DataUserTokenModel.findOne({ $and: [{ source: source }, { userId: userId }, { referenceNo: referenceNo }] });
    }

    findTokensByIdentifiers(identifiers: any) {
        if (!Array.isArray(identifiers) || identifiers.length === 0) {
            return Promise.resolve([]);
        }
        return DataUserTokenModel.find({ identifiers: { $in: identifiers } });
    }
}
