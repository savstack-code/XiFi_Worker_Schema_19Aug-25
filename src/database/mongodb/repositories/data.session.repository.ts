import DataSessionModel from "../models/dataSession.model";

export class DataSessionRepository {


    createAndSave = (model: any) => {
        const dataSession = new DataSessionModel();
        if (model.hasOwnProperty("sessionId"))
            dataSession.sessionId = model.sessionId;
        if (model.hasOwnProperty("userName"))
            dataSession.userName = model.userName;
        if (model.hasOwnProperty("startTime"))
            dataSession.startTime = model.startTime;
        if (model.hasOwnProperty("sessionTime"))
            dataSession.sessionTime = `${model.sessionTime}`;
        if (model.hasOwnProperty("sessionTotalData"))
            dataSession.dataUsed = model.sessionTotalData;
        if (model.hasOwnProperty("calledStation"))
            dataSession.calledStation = model.calledStation;
        if (model.hasOwnProperty("callingStation"))
            dataSession.callingStation = model.callingStation;
        if (model.hasOwnProperty("locationId"))
            dataSession.locationId = model.locationId;
        if (model.hasOwnProperty("stopTime")) dataSession.stopTime = model.stopTime;
        if (model.hasOwnProperty("terminateCause"))
            dataSession.terminateCause = model.terminateCause;
        if (model.hasOwnProperty("planId")) dataSession.planId = model.planId;
        if (model.hasOwnProperty("userPlanId"))
            dataSession.userPlanId = model.userPlanId;
        if (model.hasOwnProperty("status")) dataSession.status = model.status;
        if (model.hasOwnProperty("category")) dataSession.category = model.category;
        if (model.hasOwnProperty("xiKasuTokens"))
            dataSession.xiKasuTokens = model.xiKasuTokens;
        if (model.hasOwnProperty("xiKasuTokenBalance"))
            dataSession.xiKasuTokenBalance = model.xiKasuTokenBalance;

        dataSession.createdOn = new Date();
        dataSession.modifiedOn = new Date();
        return dataSession.save();
    };

    update = (dataSession: any) => {
        return DataSessionModel.updateOne({ userName: dataSession.userName }, { $set: { dataSession } });
    };

    updateMany = (dataSessions: any) => {
        return DataSessionModel.updateMany({ userName: dataSessions.userName }, { $set: { dataSessions } });
    };
    findOne = (sessionId: any) => {
        return DataSessionModel.findOne({ sessionId: sessionId })
    }
}
