const express = require('express');
var cookieParser = require('cookie-parser')
var cors = require('cors')
const app = express();
app.use(cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true
}))
app.use(express.json({limit: "16kb"})) // for json data
app.use(express.urlencoded({extended: true, limit: "16kb"})) // for url data -> params 
app.use(express.static("public")) // for file like pdf img etc
app.use(cookieParser()) // for server only server can use


//routes import

const userRouter = require('./routes/user.routes.js')

//routes declaration

app.use('/api/v1/users', userRouter)
module.exports = app;