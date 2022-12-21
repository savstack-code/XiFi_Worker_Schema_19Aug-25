import { parseStringPromise } from "xml2js";
import axios from "axios";
import { get } from "underscore";
const soapUrl = process.env.RAILTEL_SOAP_URL;
const soapUser = process.env.RAILTEL_SOAP_USERNAME;
const soapPass = process.env.RAILTEL_SOAP_PASSWORD;

export function getOrgPayload(actId: string) {
  return `<Envelope xmlns="http://schemas.xmlsoap.org/soap/envelope/">
        <Body>
            <getOrgByActID xmlns="http://ws.unifyv4.com/">
                <actID xmlns="">${actId}</actID>
            </getOrgByActID>
        </Body>
    </Envelope>`;
}

export async function getOrgNumber(actId: string): Promise<number> {
  if (!soapUrl || !soapUser || !soapPass) {
    throw new Error("No RailTel SOAP config found on env!");
  }
  const resp = await axios.post(soapUrl, {
    data: getOrgPayload(actId),
    headers: {
      username: soapUser,
      password: soapPass,
    },
  });

  const parsedResult = await parseStringPromise(resp.data, {
    mergeAttrs: true,
  });

  return parseInt(
    get(parsedResult, [
      "soap:Envelope",
      "soap:Body",
      "0",
      "ns2:getOrgByActIDResponse",
      "0",
      "return",
      "0",
      "orgNo",
      "0",
    ])
  );
}
