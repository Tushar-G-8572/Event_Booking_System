import app from "./src/app.js";
import { config } from "./src/config/env.config.js";
import connectDB from "./src/config/db.js";

connectDB().then(()=>{
app.listen(config.PORT,()=>{
console.log(`Server is running on port:${config.PORT}`)
})
})


