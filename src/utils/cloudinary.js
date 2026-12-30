import { v2 as cloudinary } from "cloudinary";
import fs from "node:fs";

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

configureCloudinary();

function removeLocalFile(localFilePath) {
  if (!localFilePath) return;
  try {
    if (fs.existsSync(localFilePath)) {
      fs.unlinkSync(localFilePath);
    }
  } catch {
    // Ignore cleanup errors for already-removed temp files
  }
}

const uploadOnCloudinary = async (localFilePath) => {
  try {
    if (!localFilePath) return null;
    if (!cloudinary.config().cloud_name) {
      configureCloudinary();
    }
    const response = await cloudinary.uploader.upload(localFilePath, {
      resource_type: "auto",
    });
    removeLocalFile(localFilePath);
    return response;
  } catch {
    removeLocalFile(localFilePath);
    return null;
  }
};

export { uploadOnCloudinary };
