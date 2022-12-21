export default interface DataSessionModel {
  userName: string;
  startTime: any;
  sessionTime?: number;
  sessionTotalData: any;
  calledStation?: any;
  callingStation?: any;
  locationId?: any;
  stopTime?: any;
  terminateCause?: any;
  planId: any;
  status: any;
  userPlanId?: any;
  category?: any;
  xiKasuTokens?: any;
  xiKasuTokenBalance?: any;
}
