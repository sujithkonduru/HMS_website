const nodemailer=require("nodemailer")
require("dotenv").config()
const transporter=nodemailer.createTransport({
service:"gmail",
auth:{
user:"hrircsch@gmail.com",
pass:"jnsk ujsd uoow ziqy"
}
})
async function sendEmail(to,subject,body,attachments = []) {
        await transporter.sendMail({
    from: "hrircsch@gmail.com",
    to,
    subject,
    text: body,
    attachments
  });
}
module.exports=sendEmail; 