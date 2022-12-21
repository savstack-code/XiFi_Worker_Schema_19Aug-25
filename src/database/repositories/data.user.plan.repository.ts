import { EntityRepository, EntityManager, MoreThanOrEqual, Not, Equal } from "typeorm";
import DataUserPlanModel from "../../models/data.user.plan.model";
import DataUserPlan from "../entities/DataUserPlan";
import dateFns from 'date-fns';

@EntityRepository()
export class DataUserPlanRepository {
    constructor(private manager: EntityManager) {
    }

    createAndSave = (model: DataUserPlanModel) => {
        const dataUserPlan = new DataUserPlan();
        dataUserPlan.userId = model.userId;
        dataUserPlan.planId = model.planId;
        dataUserPlan.planExpiryDate = model.planExpiryDate;
        dataUserPlan.status = model.status;
        dataUserPlan.remainingData = model.remainingData;
        dataUserPlan.bandwidthLimit = model.bandwidthLimit;
        return this.manager.save(dataUserPlan);
    }

    update = (dataUserPlan: DataUserPlan) => {
        return this.manager.save(dataUserPlan);
    }

    getUserActivePlans(planId: string, status: string, userId: string) {
        return this.manager.find(DataUserPlan, { where: { 'planId': planId, 'status': status, 'userId': userId } });
    }

    findUserValidActivePlan(planId: string, userId: string) {
        let validityDateString = dateFns.format(new Date(), 'YYYY-MM-DD HH:mm:ss.SSS');
        return this.manager.findOne(DataUserPlan, { where: { 'planId': planId, 'planExpiryDate': MoreThanOrEqual(validityDateString), 'userId': userId, 'status': Not(Equal('Used')) } });
    }

    updateMany = (dataUserPlans: DataUserPlan[]) => {
        return this.manager.save(dataUserPlans, { chunk: 10000 });
    }

}