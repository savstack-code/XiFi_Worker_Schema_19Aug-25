import { dataAccountingService } from '../../services/data.accounting.service1';
import DataAccountingSaveRequest from "../../models/request/data.accounting.save.request";
import logger from '../../config/winston.logger';

export const saveDataAccounting = async (request: DataAccountingSaveRequest) => {
    //logger.info(JSON.stringify(request));
    console.log("in controller")
    const result = await dataAccountingService.saveDataAccounting(request);
    return result;
}

export const getLogHistory = async (query: any) => {
    const result = await dataAccountingService.getLogHistory(query);
    return result;
}