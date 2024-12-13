const asyncHandler = (requestHandler)=>{
       return (req, res, next)=>{
            Promise.resolve(requestHandler(req, res, next))
            .catch((err)=>next(err))
        }
}
module.exports = asyncHandler;

//The function is wrapped in asycHandler, which is likely a custom function designed to catch and handle any errors that occur during asynchronous operations. This prevents the application from crashing and allows for proper error handling.

// const asyncHandler = ()=>{}
// const asycHandler = (fn)=>{()=>{}}
// const asycHandler = (fn)=> async()=>{}

// const asyncHandler = (fn)=> async()=>{
//     try {
//         await fn(req, res, next)
//     } catch (error) {
//         resizeBy.status(err.code || 500).json({
//             success: false,
//             message: err.message
//         })
//     }
// }