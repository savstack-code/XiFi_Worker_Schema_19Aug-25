import { DataAccountingModel } from "../models/dataAccounting.model";

export class DataAccountingRepository {

  createAndSave = (model: any) => {
    const dataAccounting = new DataAccountingModel();
    if (model.hasOwnProperty("username"))
      dataAccounting.userName = model.username;
    if (model.hasOwnProperty("session_id"))
      dataAccounting.sessionId = model.session_id;
    if (model.hasOwnProperty("unique_id"))
      dataAccounting.uniqueId = model.unique_id;
    if (model.hasOwnProperty("start_time"))
      dataAccounting.startTime = model.start_time;
    if (model.hasOwnProperty("session_time"))
      dataAccounting.sessionTime = model.session_time;
    if (model.hasOwnProperty("input_octets"))
      dataAccounting.dataUsed = { download: model.input_octets, upload: model.output_octets };
    if (model.hasOwnProperty("called_station_id"))
      dataAccounting.calledStation = model.called_station_id;
    if (model.hasOwnProperty("calling_station_id"))
      dataAccounting.callingStation = model.calling_station_id;
    if (model.hasOwnProperty("locationId"))
      dataAccounting.locationId = model.locationId;
    if (model.hasOwnProperty("update_time"))
      dataAccounting.updateTime = model.update_time;
    if (model.hasOwnProperty("stop_time"))
      dataAccounting.stopTime = model.stop_time;
    if (model.hasOwnProperty("terminate_cause"))
      dataAccounting.terminateCause = model.terminate_cause;
    // if (model.hasOwnProperty("planId"))
    //   dataAccounting.planId = model.planId;
    // if (model.hasOwnProperty("userPlanId"))
    //   dataAccounting.userPlanId = model.userPlanId;
    if (model.hasOwnProperty("status"))
      dataAccounting.status = model.status;
    if (model.stop_time)
      dataAccounting.sessionStatus = "Expire";
    else
      dataAccounting.sessionStatus = "Active";
    if (model.hasOwnProperty("category"))
      dataAccounting.category = model.category || "XiFiConnect";
    if (model.hasOwnProperty("referenceId"))
      dataAccounting.referenceId = model.referenceId;
    dataAccounting.modifiedOn = new Date();
    // return this.manager.save(dataAccounting);
    return dataAccounting.save();
  };

  update = (model: any) => {
    try {
      let dataAccounting: any = {}
      if (model.hasOwnProperty("username"))
        dataAccounting.userName = model.username;
      if (model.hasOwnProperty("session_id"))
        dataAccounting.sessionId = model.session_id;
      if (model.hasOwnProperty("unique_id"))
        dataAccounting.uniqueId = model.unique_id;
      if (model.hasOwnProperty("start_time"))
        dataAccounting.startTime = model.start_time;
      if (model.hasOwnProperty("session_time"))
        dataAccounting.sessionTime = model.session_time;
      if (model.hasOwnProperty("input_octets"))
        dataAccounting.dataUsed = { download: model.input_octets, upload: model.output_octets };
      if (model.hasOwnProperty("called_station_id"))
        dataAccounting.calledStation = model.called_station_id;
      if (model.hasOwnProperty("calling_station_id"))
        dataAccounting.callingStation = model.calling_station_id;
      if (model.hasOwnProperty("locationId"))
        dataAccounting.locationId = model.locationId;
      if (model.hasOwnProperty("update_time"))
        dataAccounting.updateTime = model.update_time;
      if (model.hasOwnProperty("stop_time"))
        dataAccounting.stopTime = model.stop_time;
      if (model.hasOwnProperty("terminate_cause"))
        dataAccounting.terminateCause = model.terminate_cause;
      // if (model.hasOwnProperty("status"))
      //   dataAccounting.status = model.status;
      if (model.hasOwnProperty("stop_time"))
        dataAccounting.sessionStatus = "Expire";
      else
        dataAccounting.sessionStatus = "Active";

      if (model.hasOwnProperty("sessionStatus"))
        dataAccounting.sessionStatus = model.sessionStatus;
      if (model.hasOwnProperty("category"))
        dataAccounting.category = model.category || "XiFiConnect";
      if (model.hasOwnProperty("referenceId"))
        dataAccounting.referenceId = model.referenceId;
      dataAccounting.modifiedOn = new Date();
      console.log(dataAccounting, "DATA")
      return DataAccountingModel.findOneAndUpdate({ sessionId: dataAccounting.sessionId }, { $set: dataAccounting });
    } catch (e) {
      console.log("52", e)
    }
  };

  updateMany = (dataAccountings: any) => {
    return DataAccountingModel.updateMany({ userName: dataAccountings.userName }, { $set: { dataAccountings } });
  };

  findOne = async (condition: any) => {
    try {
      const usersession = await DataAccountingModel.findOne(condition)
      // console.log(usersession, "59")
      return usersession
    } catch (e) {
      console.log("62", e)
    }
  };

  findByUserNameStatus = (userName: string, status: string) => {
    return DataAccountingModel.find({ userName: userName }, { status: { $eq: status } });
  };

  findUsersActiveSessions = (userName: any) => {

    return DataAccountingModel.find({
      userName: userName,
      status: {
        $nin: ["Used", "SessionStop", "SessionComplete"]
      },
    });
  }

  findAllActiveSessions = () => {
    return DataAccountingModel.find({
      status: {
        $nin: ["Used", "SessionStop", "SessionComplete"]
      },
    });
  };

  findByUserNamePlanId = (userName: string, planId: String) => {
    return DataAccountingModel.find({
      $and: [{
        userName: userName,
      }, { planId: planId }],
    });
  };
}
