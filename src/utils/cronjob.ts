import { dataAccountingService } from "../services/data.accounting.service1";

const cron = require('node-cron');



export const sessionNotifyCronjob = async () => {
    cron.schedule('* * * * *', async () => {
        console.log("--------------cronjob started--------------")
        console.log("in service")
        let pageFlag = true
        let page = 1
        // for active session
        console.log("Opened Session")
        while (pageFlag) {
            pageFlag = await dataAccountingService.dataAccountOpenSession(page, pageFlag)
            page++
        }
        // for closed sessions
        console.log("Closed Session")
        page = 1
        pageFlag = true
        while (pageFlag) {
            pageFlag = await dataAccountingService.dataAccountClosedSession(page, pageFlag)
            page++
        }

    })
}