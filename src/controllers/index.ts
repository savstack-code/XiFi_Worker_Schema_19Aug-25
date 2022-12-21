import { IRouteInfo } from "../middleware/schemaValidator";
import dataAccountingRoutes from "./dataAccounting/routes";

const routes: IRouteInfo[] = [...dataAccountingRoutes];

export default routes;
