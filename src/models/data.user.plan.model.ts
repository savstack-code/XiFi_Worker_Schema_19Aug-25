export default interface DataUserPlanModel {
  id: number;
  userId: string;
  planId: string;
  status: string;
  planExpiryDate: Date;
  remainingData: string;
  bandwidthLimit: string;
}