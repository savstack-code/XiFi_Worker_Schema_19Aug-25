import Joi from "joi";
import { JoiErrors } from "../../utils/joiErrors";

export const LogFilterSchema = Joi.object().keys({
    days: Joi.number().required().label("Days").error(errors => JoiErrors(errors)),
    currentPage: Joi.number().required().label("Current Page").error(errors => JoiErrors(errors)),
    pageSize: Joi.number().required().label("Page Size").error(errors => JoiErrors(errors)),
}).unknown(false)
.error(errors => JoiErrors(errors));;