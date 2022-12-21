import DataUserTokenBalanceModel from "../models/dataUserTokenBalance.model";

export class DataUserTokenBalanceRepository {


    createAndSave = async (
        dataUserTokenBalanceModel: any
    ) => {
        const dataUserTokenBalance = new DataUserTokenBalanceModel();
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
        return dataUserTokenBalance.save();
    };

    update = async (dataUserTokenBalance: any) => {
        return DataUserTokenBalanceModel.updateOne({ userId: dataUserTokenBalance.userId }, { $set: { dataUserTokenBalance } });
    };

    findOne = async (userId: string) => {
        return DataUserTokenBalanceModel.findOne({ userId: userId });
    }
    deduceToken = async (username: string, usedToken: number) => {
        try {
            let userBalance = await DataUserTokenBalanceModel.findOne({ userId: username }) as any;
            let rToken
            if (userBalance) {
                console.log(userBalance, usedToken, 38)
                rToken = userBalance?.tokens - usedToken;
                console.log(rToken, 40)
                await DataUserTokenBalanceModel.updateOne({ userId: username }, { $set: { tokens: rToken } })
            }
            return rToken
        } catch (e) {
            console.log(e);
        }
    }
}
