const { Pool } = require("pg");
require("dotenv").config()
const pool = new Pool({
    host: "100.117.158.50",
    port: 5432,
    user: "admin",
    password: "admin",
    database: "stackenzo_hms",
});
const Ipool = new Pool({
    host: "100.117.158.50",
    port: 5432,
    user: "admin",
    password: "admin",
    database: "inventory_management",
});

async function connectDB() {
    try {
        const client = await pool.connect();
        console.log("✅ PostgreSQL Connected");

        client.release(); 
const Iclient=await Ipool.connect()
 console.log("✅ inventory PostgreSQL Connected");
 Iclient.release();
        return {pool,Ipool};
    } catch (err) {
        console.error("❌ Database connection failed:", err.message);

        console.log("Retrying in 10 seconds...");
        setTimeout(connectDB, 10000);
    }
}

module.exports = {connectDB,pool,Ipool};