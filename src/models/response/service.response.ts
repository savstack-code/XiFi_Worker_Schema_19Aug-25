export class ServiceResponse {
  public success: boolean = false;
  public result: any = {};
  public statusCode: string = "400";
  public errors: Array<string> = [];
  public setError(error: string, statusCode: string = "400") {
    this.errors.push(error);
    this.statusCode = statusCode;
    this.success = false;
    return this;
  }
  public setSuccess(result?: any) {
    if (result) {
      this.result = result;
    }
    this.success = true;
    this.statusCode = "200";
    return this;
  }
}
