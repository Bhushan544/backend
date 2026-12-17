import dns from "node:dns";
import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

const connectDB = async () => {
  try {
    // Node's c-ares resolver falls back to 127.0.0.1 with local DNS proxies (e.g. Cloudflare WARP), causing querySrv ECONNREFUSED
    const dnsServers = dns.getServers();
    if (
      dnsServers.length === 0 ||
      dnsServers.every((s) => s === "127.0.0.1" || s === "::1")
    ) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
    }

    const connectionInstance = await mongoose.connect(process.env.MONGODB_URI, {
      dbName: DB_NAME,
    });
    console.log(
      `\n MongoDB connected !! DB HOST: ${connectionInstance.connection.host}`
    );
  } catch (error) {
    console.log("MONGODB connection FAILED ", error);
    process.exit(1);
  }
};

export default connectDB;
