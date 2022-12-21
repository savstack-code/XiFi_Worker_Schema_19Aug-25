import { parseStringPromise } from "xml2js";
import axios from "axios";
import { get } from "underscore";
import logger from "../../config/winston.logger";
const soapUrl = process.env.RAILTEL_SOAP_URL;
const soapUser = process.env.RAILTEL_SOAP_USERNAME;
const soapPass = process.env.RAILTEL_SOAP_PASSWORD;

export interface IDataUses {
  actName?: any;
  actNo?: any;
  actid?: any;
  bytesin: number;
  bytesout: number;
  closeReason?: any;
  duration?: any;
  ipaddr?: any;
  macaddr?: any;
  nasNo?: any;
  sesNo: number;
  startDt?: any;
  state: "C" | "";
  total: number;
}

/** Get Session History Payload */
export function getSessHisPld(orgNo: number) {
  const startDate = new Date(),
    endDate = new Date();
  startDate.setHours(0, 0, 0, 0);
  return `<Envelope xmlns="http://schemas.xmlsoap.org/soap/envelope/">
    <Body>
        <getSessionHistoryByOrgNo xmlns="http://ws.unifyv4.com/">
            <organisationNo xmlns="">${orgNo}</organisationNo>
            <fromDate xmlns="">${
              startDate.toISOString().split("T")[0]
            }</fromDate>
            <toDate xmlns="">${endDate.toISOString().split("T")[0]}</toDate>
        </getSessionHistoryByOrgNo>
    </Body>
</Envelope>`;
}
export async function getSessionHistory(
  orgNo: number
): Promise<IDataUses[] | null> {
  if (!soapUrl || !soapUser || !soapPass) {
    throw new Error("No RailTel SOAP config found on env!");
  }
  logger.info(`Making post request to ${soapUrl}`);
  const resp = await axios({
    method: "POST",
    url: soapUrl,
    data: getSessHisPld(orgNo),
    headers: {
      username: soapUser,
      password: soapPass,
      "Content-Type": "text/plain",
    },
  });
  const parsedResult = await parseStringPromise(resp.data, {
    mergeAttrs: true,
  });
  const historyList: (any | string)[] = get(parsedResult, [
    "soap:Envelope",
    "soap:Body",
    "0",
    "ns2:getSessionHistoryByOrgNoResponse",
    "0",
    "SessionHistoryList",
    "0",
    "return",
  ]);
  if (
    !historyList ||
    historyList.length === 0 ||
    typeof historyList[0] !== "object"
  ) {
    return null;
  }
  return historyList.map((hl) => {
    return {
      actName: get(hl, ["actName", "0"]),
      actNo: get(hl, ["actNo", "0"]),
      actid: get(hl, ["actid", "0"]),
      bytesin: parseInt(get(hl, ["bytesin", "0"]), 10),
      bytesout: parseInt(get(hl, ["bytesout", "0"]), 10),
      closeReason: get(hl, ["closeReason", "0"]),
      duration: get(hl, ["duration", "0"]),
      ipaddr: get(hl, ["ipaddr", "0"]),
      macaddr: get(hl, ["macaddr", "0"]),
      nasNo: get(hl, ["nasNo", "0"]),
      sesNo: parseInt(get(hl, ["sesNo", "0"]), 10),
      startDt: get(hl, ["startDt", "0"]),
      state: get(hl, ["state", "0"]),
      total: parseInt(get(hl, ["total", "0"]), 10),
    };
  });
}

// Example response
// <soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
//     <soap:Body>
//         <ns2:getSessionHistoryByOrgNoResponse xmlns:ns2="http://ws.unifyv4.com/">
//             <SessionHistoryList>
//                 <return>
//                     <actName>9808266076</actName>
//                     <actNo>204084</actNo>
//                     <actid>9808266076</actid>
//                     <bytesin>4456178</bytesin>
//                     <bytesout>3693405</bytesout>
//                     <closeReason>Idle-Timeout</closeReason>
//                     <duration>01:06:02:29.00</duration>
//                     <ipaddr>100.77.238.161</ipaddr>
//                     <macaddr>f6:c4:61:b2:79:73</macaddr>
//                     <nasNo>4</nasNo>
//                     <sesNo>1255077</sesNo>
//                     <startDt>2021-04-06 13:48:17.00</startDt>
//                     <state>C</state>
//                     <total>8149583</total>
//                 </return>
//                 <return>
//                     <actName>9808266076</actName>
//                     <actNo>204084</actNo>
//                     <actid>9808266076</actid>
//                     <bytesin>682754</bytesin>
//                     <bytesout>3513860</bytesout>
//                     <closeReason>NAS-Request</closeReason>
//                     <duration>01:05:35:33.00</duration>
//                     <ipaddr>100.77.238.152</ipaddr>
//                     <macaddr>f6:c4:61:b2:79:73</macaddr>
//                     <nasNo>10</nasNo>
//                     <sesNo>1255068</sesNo>
//                     <startDt>2021-04-06 13:40:46.00</startDt>
//                     <state>C</state>
//                     <total>4196614</total>
//                 </return>
//                 <return>
//                     <actName>9808266076</actName>
//                     <actNo>204084</actNo>
//                     <actid>9808266076</actid>
//                     <bytesin>2360820</bytesin>
//                     <bytesout>12000832</bytesout>
//                     <closeReason>NAS-Request</closeReason>
//                     <duration>01:07:21:55.00</duration>
//                     <ipaddr>100.77.237.235</ipaddr>
//                     <macaddr>f6:c4:61:b2:79:73</macaddr>
//                     <nasNo>10</nasNo>
//                     <sesNo>1254893</sesNo>
//                     <startDt>2021-04-06 11:30:35.00</startDt>
//                     <state>C</state>
//                     <total>14361652</total>
//                 </return>
//             </SessionHistoryList>
//         </ns2:getSessionHistoryByOrgNoResponse>
//     </soap:Body>
// </soap:Envelope>
