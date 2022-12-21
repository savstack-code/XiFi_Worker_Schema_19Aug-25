import {
  handleCors,
  handleBodyRequestParsing,
  handleCompression,
} from "./common";

import { handleAPIDocs } from "./apiDocs";
import { handlelogs } from "./logger";

export default [
  handleCors,
  handleBodyRequestParsing,
  handleCompression,
  handleAPIDocs,
  handlelogs,
];
