export default interface DataUserTokenBalanceModel {
  userId: string;
  tokens: number;
  status: string;
  previousSessionTime?: number;
  previousUses?: number;
}
