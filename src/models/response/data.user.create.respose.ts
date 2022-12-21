export default interface DataUserCreateResponse{
    userName: string;
    password: string;
    success: boolean;
    errors: Array<string>
  }