const v2   = require('cloudinary');
const fs = require('fs')

    // Configuration
    v2.config({ 
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
        api_key: process.env.CLOUDINARY_API_KEY, 
        api_secret: process.env.CLOUDINARY_API_SECRET // Click 'View Credentials' below to copy your API secret
    });
    
    // Upload an image
    const uploadCloudinary = async (localFilePath)=>{
        try {
            if(!localFilePath) return null;
            //upload file on cloudinary
            const response = await v2.uploader.upload(localFilePath, {
                resource_type: "auto"
            });
            //file has been uploaded successfully
            console.log("file is uploaded cloudinary", response.url);
            return response;
        } catch (error) {
            fs.unlinkSync(localFilePath)// remove the locally saved temp
            //file as the upload operation failed
            return null
        }
    }
module.exports = uploadCloudinary
    
    
    