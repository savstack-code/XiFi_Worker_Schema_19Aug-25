import http from "http";
import fs from "fs";
import https from "https";
import express from "express";
import { applyMiddleware, applyRoutes } from "./utils";
import routes from "./controllers";
import middleware from "./middleware";
import errorHandlers from "./middleware/errorHandlers";
import dotenv from "dotenv";
import { mediatorService } from "./services/mediator.service";
import logger from "./config/winston.logger";
import { sessionNotifyCronjob } from "./utils/cronjob"
import { convertToSwagger } from "./middleware/apiDocs";
import { validateRequest } from "./middleware/schemaValidator";
import { reconnectMongodb } from "./mongo.provider";

dotenv.config();

process.on("uncaughtException", (e) => {
  console.log(e);
  process.exit(1);
});

process.on("unhandledRejection", (err: any) => {
  if (err.message === "Topology was destroyed") {
    logger.warn(`Mongodb Error: Topology was destroyed. Trying to Reconnect`);
    reconnectMongodb();
  }
  if (err.code === 4601) {
    logger.warn(`Mongodb reconnect Error: Trying to Reconnect`);
    reconnectMongodb();
  }
  console.log(err);
  process.exit(1);
});
routes.forEach((r: any) => {
  if (r.validationSchema && Array.isArray(r.handler)) {
    r.handler.unshift(validateRequest(r.validationSchema));
  }
  convertToSwagger(r);
});

const app = express();
applyMiddleware(middleware, app);
applyRoutes(routes, app);
applyMiddleware(errorHandlers, app);

const { PORT = 3000 } = process.env;
const server = http.createServer(app);

//sessionNotifyCronjob() //sessionNotify cronjob  run every 5 minutes
server.listen(PORT, () => {
  console.log(`Server is running http://localhost:${PORT}...`);
  mediatorService.subscibe();
});

if (process.env.SSL_KEY && process.env.SSL_CERT && process.env.SSL_PORT) {
  try {
    const key = fs.readFileSync(process.env.SSL_KEY, "utf8");
    const cert = fs.readFileSync(process.env.SSL_CERT, "utf8");
    var credentials = { key, cert };
    var httpsServer = https.createServer(credentials, app);
    httpsServer.listen(process.env.SSL_PORT, () => {
      console.log(`HTTPS is running on port:${process.env.SSL_PORT}`);
    });
  } catch (err) {
    logger.error("Unable to setup HTTPS:", err);
  }
}
