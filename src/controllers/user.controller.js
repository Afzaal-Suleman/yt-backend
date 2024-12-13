const asycHandler = require('../utils/asyncHandler.js')
const ApiError = require('../utils/ApiErrors.js')
const User = require('../models/user.model.js')
const uploadCloudinary = require('../utils/cloudianry.js')
const ApiResponse = require('../utils/Apiresponse.js')
const asyncHandler = require('../utils/asyncHandler.js')
var jwt = require('jsonwebtoken');
const { default: mongoose } = require('mongoose')


const generateAccessAndRefreshToken =async(userId) =>{
    try {
        const user = await User.findById(userId)
        const accessToken = user.generateAccessToken()

        const refreshToken = user.generateRefreshToken()
        user.refreshToken = refreshToken
        await user.save({validateBeforeSave: false})

        return {accessToken, refreshToken}
    } catch (error) {
        throw new ApiError(500, "Something went wrong while generating refresh and access token")
    }
}

const registerUser = asycHandler( async (req, res)=>{
 
    const {username, fullname, email, password} = req.body

    if ([username, fullname, email, password].some((field)=>(field?? "").trim() === "")) {
        throw new ApiError(400, "All fields are required")
    }

    const existedUser = await User.findOne({
        $or: [{ username },{ email }] // $or to check user exist or name already
    })

    if(existedUser){
        throw new ApiError(409, "User with email or username already exist")
    }
const avatarLocalPath = req.files?.avatar?.[0]?.path;
const coverImageLocalPath = req.files && req.files.coverImage && Array.isArray(req.files.coverImage) && req.files.coverImage.length > 0 ? req.files.coverImage[0].path : null;

if (!avatarLocalPath) {
    throw new ApiError(400, "Avatar file is required");
}

const avatar = await uploadCloudinary(avatarLocalPath);
if (!avatar) {
    throw new ApiError(400, "Failed to upload avatar file");
}

let coverImage = "";
if (coverImageLocalPath) {
    coverImage = await uploadCloudinary(coverImageLocalPath);
    if (!coverImage) {
        throw new ApiError(400, "Failed to upload cover image file");
    }
}

const user = await User.create({
    fullname,
    avatar: avatar.url,
    coverImage: coverImage ? coverImage.url : "",
    email,
    password,
    username: username.toLowerCase()
});

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken"
    )
    if(!createdUser){
        throw new ApiError(500, "Some thing went wrong while registering the user")
    }
    return res.status(200).json( new ApiResponse(200, createdUser, "User registered Successfully"))
})

//login
const loginUser = asycHandler( async (req, res)=>{
    const {email, username, password} = req.body;

    if(!username || !email){
        if(!username && !email){
        throw new ApiError(400, "username or Password is required")
        }
    }

    const user = await User.findOne({  //first document return
        $or: [{username}, {email}]
    })  

    if(!user){
        throw new ApiError(404, "User does not exist")
    }

    const isPasswordValid = await user.isPasswordCorrect(password)
    if(!isPasswordValid){
        throw new ApiError(401, "Invalid user credentials")
    }
    const {accessToken, refreshToken} = await generateAccessAndRefreshToken(user._id)
    const logedinUser = await User.findById(user._id).select("-password -refreshToken")

    const options ={
        httpOnly: true,
        secure: true
    }
    return res.status(200).cookie("accessToken", accessToken, options).cookie("refreshToken", refreshToken,options)
    .json(new ApiResponse(200, {user: logedinUser, accessToken, refreshToken}, "User loged In Successfully"))
})

const logoutUser = asycHandler(async (req, res)=>{
    const user = await User.findByIdAndUpdate(
    req.user._id,
    {
        $unset: {
            refreshToken: "" //this removes the field from document
          }
        },
        { new: true }
    )
    if (!user) {
        return res.status(404).json(new ApiResponse(404, {}, "User not found"));
      }
    const options ={
        httpOnly: true,
        secure: true
    }
    return res.status(200).clearCookie("accessToken", options).clearCookie("refreshToken", options)
    .json(new ApiResponse(200, {}, "User Logged Out"))
})

const refreshAccessTokken = asyncHandler(async (req, res)=>{
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken
    if(!incomingRefreshToken){
        throw new ApiError(401, "unauthorized request")
    }

    try {
        const decodedToken = jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        )
        const user = User.findById(decodedToken?._id)
        if(!user){
            throw new ApiError(401, "Invaliid refresh token")
        }
        if(incomingRefreshToken !== user?.refreshToken){
            throw new ApiError(401, "Refresh token is expired or used")
        }
    
        const options ={
            httpOnly: true,
            secure: true
        }
        const {accessToken, refreshToken } = await generateAccessAndRefreshToken(user._id)
        return res.status(200).cookies("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(new ApiResponse(200, {accessToken, refreshToken: refreshToken}, "Access token refreshed"))
    } catch (error) {
        throw new ApiError(401, error?.message || "Invalid refresh token")
    }
})


const changeCurrentPassword = asycHandler(async (req, res)=>{
    const {oldPassword, newPassword} = req.body;

    const user = await User.findById(req.user?._id)
    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword)

    if(!isPasswordCorrect){
        throw new ApiError(400, "Invalid old Password")
    }

    user.password = newPassword;
    await user.save({validateBeforeSave: false}) // validateBeforeSave => kyun k baqi ky validation me nhi krna chahta to ye likh dya
    return res.status(200).json(new ApiResponse(200, {}, "Password changed successfully"))
})

const getCurrentUser = asycHandler(async (req, res)=>{

    return res.status(200).json( new ApiResponse(200, req.user, "current user fetched successfully"))
})


const updateAccountDetails = asyncHandler(async(req, res)=>{
    const {fullname, email} = req.body

    if (!fullname || !email) {
        throw new ApiError(400, "All fields are required")
    }

    const user = await User.findByIdAndUpdate( req.user?._id, { $set:{fullname: fullname, email: email} }, { new: true } )
    .select("-password")
    return res.status(200).json(new ApiResponse(200, user, "Account details updated successfully"))
})

const updateUserAvatar = asycHandler(async(req, res)=>{
    const avatarLocalPath = req.file?.path

    if(!avatarLocalPath){
        throw new ApiError(400, "Avatar file is missing")
    }
   const avatar = await uploadCloudinary(avatarLocalPath)

   if(!avatar.url){
        throw new ApiError(400, "Error while uploading on Avatar")
   }

    const user = await User.findByIdAndUpdate(req.user?._id, { $set:{ avatar: avatar.url} }, {new: true})   
    return res.status(200).json( new ApiResponse(200, user, "Avatar image updated Successfully"))

})

const updateUserCoverImage = asycHandler(async(req, res)=>{
    const coverImageLocalPath = req.file?.path

    if(!coverImageLocalPath){
        throw new ApiError(400, "Cover Image file is missing")
    }
   const coverImage = await uploadCloudinary(coverImageLocalPath)

   if(!coverImage.url){
        throw new ApiError(400, "Error while uploading on Cover Image")
   }

    const user = await User.findByIdAndUpdate(req.user?._id, { $set:{ coverImage: coverImage.url} }, {new: true}).select("-password")   
    return res.status(200).json( new ApiResponse(200, user, "Cover image updated Successfully"))
})

const getUserChannelProfile = asycHandler(async (req, res)=>{
    const {username} = req.params
    if (!username) {
        throw new ApiError(400, "username is missing")
    }
    const channel = await User.aggregate([
        {
            $match: {
                username: username?.toLowerCase()
            }
        },
        {
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "channel",
                as: "subscribers"
            }
        },
        {
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "subscriber",
                as: "subscribTo"
            }
        },
        {
            $addFields:{
                subscriberCount: {
                    $size: "$subscribers"
                },
                channelsSubscribedToCount:{
                    $size: "$subscribTo"
                },
                isSubsribed: {
                    $cond: {
                        if:{$in: [req.user?._id, "$subscribers.subscriber"]},
                        then: true,
                        else: false
                    }
                }
            }
        },
        {
            $project: {
                fullname: 1,
                username: 1,
                subscriberCount: 1,
                channelsSubscribedToCount: 1,
                isSubsribed: 1,
                avatar: 1,
                coverImage: 1,
                email: 1,
            }
        }
    ])
    if (!channel?.length) {
        throw new ApiError(400, "channel does not exist")
    }
    return res.status(200).json(
        new ApiResponse(200, channel[0],"User channel fetched successfully")
    )
})

const getWatchHistory = asycHandler(async(req,res)=>{
    const user = await User.aggregate([
        {
            $match:{
                _id: new mongoose.Types.ObjectId(req.user._id)
            }
        },
        {
            $lookup:{
                from: "videos",
                localField:"watchHistory",
                foreignField: "_id",
                as: "watchHistory",
                pipeline:[
                    {
                        $lookup:{
                            from: "users",
                            localField: "_id",
                            foreignField: "_id",
                            as: "owner",
                            pipeline: [
                                {
                                    $project: {
                                        fullname: 1,
                                        username: 1,
                                        avatar: 1
                                    }
                                }
                            ]
                        }
                    },
                    {
                        $addFields:{
                            owner:{
                                $first: "$owner"
                            }
                        }
                    }
                ]
            }
        }
    ])
    return res.status(200).json(new ApiResponse(200, user[0].watchHistory, "Watch history fetched successfully"))
})
module.exports = {
    registerUser,
    loginUser,
    logoutUser, 
    refreshAccessTokken, 
    changeCurrentPassword, 
    getCurrentUser, 
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage,
    getUserChannelProfile,
    getWatchHistory
}
    //for register
    // get user details from frontend
    //validation - not empty
    //check if user already exist: username & email
    //check for images, check for avtar
    //upload them to cloudinary, avtar 
    //create user object - create entry in db
    // remove password and refresh token field from res
    // check for user creation
    //return res
    //.some() => condition lga k check kr skty ho or ye true or false return kr deta ha
    // multer gives req.files when we use similarly express give req.body

    //--------------------------------------------------------------------
    //Login
    // req body -> data
    //username or email
    //find the user
    // password check
    //access and refresh token
    //send cookies