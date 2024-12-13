const mongoose = require('mongoose');
const  DB_NAME = require('../constant')

const connectDB = async ()=>{
    try {
        const connectionInstance = await mongoose.connect(`${process.env.MONGODB_URL}/${DB_NAME}`);
        console.log(`\n Mongodb connected !! DB host: ${connectionInstance.connection.host}`);
    } catch (error) {
        console.log("MONGODB connection FAILED",error);
        process.exit(1)
    }
}
module.exports = connectDB;