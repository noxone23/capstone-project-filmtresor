import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app.js";

const port = Number(process.env.PORT) || 3001;

// connect first: without a database the movie routes would wait forever
await mongoose.connect(process.env.MONGODB_URI ?? "");

createApp().listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`);
});
