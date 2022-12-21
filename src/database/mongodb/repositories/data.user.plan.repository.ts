import DataUserPlanModel from "../models/dataUserPlan.model";
import dateFns from 'date-fns';
export class DataUserPlanRepository {
    createAndSave = (model: any) => {
        const dataUserPlan = new DataUserPlanModel();
        dataUserPlan.userId = model.userId;
        dataUserPlan.planId = model.planId;
        dataUserPlan.planExpiryDate = model.planExpiryDate;
        dataUserPlan.status = model.status;
        dataUserPlan.remainingData = model.remainingData;
        dataUserPlan.bandwidthLimit = model.bandwidthLimit;
        return dataUserPlan.save();
    }

    update = (dataUserPlan: any) => {
        return DataUserPlanModel.updateOne({ userId: dataUserPlan.userId }, { $set: { dataUserPlan } });
    }

    getUserActivePlans(planId: string, status: string, userId: string) {
        return DataUserPlanModel.find({ $and: [{ planId: planId }, { status: status }, { userId: userId }] })
    }

    findUserValidActivePlan(planId: string, userId: string) {
        let validityDateString = dateFns.format(new Date(), 'YYYY-MM-DD HH:mm:ss.SSS');
        return DataUserPlanModel.findOne({ $and: [{ planId: planId }, { planExpiryDate: { $ge: { validityDateString } } }, { userId: userId }, { status: { $ne: "used" } }] })
    }

    updateMany = (dataUserPlans: any) => {
        return DataUserPlanModel.updateMany({ userId: dataUserPlans.userId }, { $set: { dataUserPlans } })
    }

}