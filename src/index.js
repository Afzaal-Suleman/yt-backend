require('dotenv').config({path: './env'});
const app = require('./app');
const connectDB = require('./db/index')


connectDB()
.then(()=>{
    app.listen(process.env.PORT || 8000, ()=>{
        console.log(`SERVER IS RUNNING AT PORT: ${process.env.PORT}`);
    })
})
.catch((err)=>{
    console.log('MongoDB connection ERROR !!!', err);
})


// const app = express();
// ( async () =>{
//     try {
//         await mongoose.connect(`${process.env.MONGODB_URL}/${DB_NAME}`)
//         app.on("error", (error)=>{
//             console.log("ERROR: ", error);
//             throw error
//         });
//         app.listen(process.env.PORT,()=>{
//             console.log(`app is listening on ${process.env.PORT}`);
//         })
//     } catch (error) {
//         console.log("ERROR",error);
//     }
// })()

