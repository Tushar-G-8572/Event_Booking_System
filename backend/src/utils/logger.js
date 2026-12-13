import { config } from "../config/env.config.js";

const logger = {
  info(message) {
    console.log(message);
  },
  error(error) {
    if (config.NODE_ENV !== "production") {
      console.error(error);
    }
  },
};

export default logger;
