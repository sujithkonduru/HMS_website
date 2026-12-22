const express= require("express")
const cors = require("cors");
const {pool,connectDB} = require("./DB/psql")
const user=require("./routes/user")
const {redis,connectRedis}=require("./DB/redis")
const reception=require("./routes/reception/reception")
const doctor=require("./routes/doctor/doctor")
const inventory=require("./routes/inventory/inventory")
const aiAssistant=require("./routes/aiAssistant")
// const {minioClient,connectMinio} = require("./minio")

try{
    const env=require("dotenv").config()
    console.log("env files loaded")
}catch(e){
    console.log("error at loding env file",e)
}

const port=3004
const app= express()
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
connectDB()
connectRedis()
// connectMinio()
app.use(cors({
    origin:"*"
}));

app.get("/",(req,res)=>{
    res.send("<h1>hello from emp server</h1>")
})
app.use("/api/users",user)
app.use("/api/reception",reception)
app.use("/api/doctor",doctor)
app.use("/api/inventory",inventory)
app.use("/api/ai",aiAssistant)
app.listen(port,"0.0.0.0",()=>{
    console.log("server is running on ",port)
})