const User = require('../models/user.model')
const ApiError = require('../utils/ApiErrors')
const asycHandler = require('../utils/asyncHandler.js')
const JWT = require('jsonwebtoken')
const verifyJWT = asycHandler(async (req, res, next) =>{
  try {
     const token = req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer", "").trim();
     if(!token){
      throw new ApiError(401, "Unauthrized request")
     }
     const decodedToken = JWT.verify(token, process.env.ACCESS_TOKEN_SECRET);
     const user = await User.findById(decodedToken?._id).select("-password -refreshToken")
     if(!user){
      throw new ApiError(401, "Invalid Access Token")
     }
     req.user = user;

     next()
  } catch (error) {
    throw new ApiError(401, error?.message || "invalid access token")
  }
})

module.exports = verifyJWT;