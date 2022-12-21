
import User from "../models/user.model";

export class UserRepository {

    update = (user: any) => {
        return User.updateOne({ userId: user.userId }, { $set: { user } });
    };

    findByMobileNumber = (mobileNumber: string) => {
        return User.findOne({ mobileNumber: mobileNumber });
    };

    findByUserId = (userId: string) => {
        return User.findOne({ userId: userId });

    }
    findByApUserName = (apUserName: string) => {
        return User.findOne({ apuserName: apUserName });
    };

    findApUsers = () => {
        return User.find({ apuserName: { $ne: null } });
    };

    async generateKey(manager: any, objectType: any) {
        const rawData = await manager.query(`EXEC SP_GENERATE_KEY '${objectType}'`);
        return rawData[0].UserId;
    }

    async findRailTelUsers() {
        return User.find({ railTelOrgNo: { $ne: null } });
    }
}
