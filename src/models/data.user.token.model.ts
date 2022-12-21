export default interface DataUserTokenModel {
  userId: string;
  tokens: number;
  balance?: any;
  transactionType: "Dr" | "Cr";
  referenceNo: string;
  status: string;
  source: string;
  /** Unique time for each session */
  session_time?: number;
}
