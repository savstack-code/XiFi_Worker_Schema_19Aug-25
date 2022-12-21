import { EntityRepository, EntityManager, Not, Equal, IsNull } from "typeorm";
import User from "../entities/User";

@EntityRepository()
export class UserRepository {
  constructor(private manager: EntityManager) { }

  update = (user: User) => {
    return this.manager.save(user);
  };

  findByMobileNumber = (mobileNumber: string) => {
    return this.manager.findOne(User, {
      where: { mobileNumber: mobileNumber },
    });
  };

  findByUserId = (userId: string) => {
    return this.manager.findOne(User, { where: { userID: userId } });
  };

  findByApUserName = (apUserName: string) => {
    return this.manager.findOne(User, { where: { apUserName: apUserName } });
  };

  findApUsers = () => {
    return this.manager.find(User, { where: { apUserName: Not(IsNull()) } });
  };

  async generateKey(manager: EntityManager, objectType: string) {
    const rawData = await manager.query(`EXEC SP_GENERATE_KEY '${objectType}'`);
    return rawData[0].UserId;
  }

  async findRailTelUsers() {
    return this.manager.find(User, { where: { railTelOrgNo: Not(IsNull()) } });
  }
}
