import logger from "../config/winston.logger";

/** convert "01:06:02:29.00" to second
 *            H:M:S
 */
export function getMiliSecond(dateStr: string) {
  try {
    const dtArr = dateStr.split(":");
    return (
      parseInt(dtArr[0], 10) * 60 * 60 * 1000 +
      parseInt(dtArr[1], 10) * 60 * 1000 +
      parseInt(dtArr[2], 10) * 1000
    );
  } catch (err: any) {
    logger.error(`Unable to parse time: ${err.message}`);
    return 0;
  }
}
