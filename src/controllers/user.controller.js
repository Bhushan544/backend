import fs from "fs";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/user.model.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";

/** Removes any temporary files saved by Multer during a failed request. */
const cleanupUploadedTempFiles = (files) => {
  if (!files) return;

  for (const fieldFiles of Object.values(files)) {
    if (!Array.isArray(fieldFiles)) continue;
    for (const file of fieldFiles) {
      if (file?.path && fs.existsSync(file.path)) {
        try {
          fs.unlinkSync(file.path);
        } catch {
          // Ignore cleanup errors for transient upload files
        }
      }
    }
  }
};

const registerUser = asyncHandler(async (req, res) => {
  // 1. Extract and validate user input from request body
  const { fullName, email, username, password } = req.body || {};

  if (
    [fullName, email, username, password].some(
      (field) => typeof field !== "string" || field.trim() === ""
    )
  ) {
    cleanupUploadedTempFiles(req.files);
    throw new ApiError(400, "All fields are required");
  }

  const normalizedUsername = username.trim().toLowerCase();
  const normalizedEmail = email.trim().toLowerCase();

  // 2. Check if user already exists by username or email
  const existedUser = await User.findOne({
    $or: [{ username: normalizedUsername }, { email: normalizedEmail }],
  });

  if (existedUser) {
    cleanupUploadedTempFiles(req.files);
    throw new ApiError(409, "User with email or username already exists");
  }

  // 3. Validate uploaded files (avatar is required; coverImage is optional)
  const avatarLocalPath = req.files?.avatar?.[0]?.path;
  const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

  if (!avatarLocalPath) {
    cleanupUploadedTempFiles(req.files);
    throw new ApiError(400, "Avatar file is required");
  }

  // 4. Upload images to Cloudinary (uploadOnCloudinary handles local temp cleanup)
  const avatar = await uploadOnCloudinary(avatarLocalPath);

  if (!avatar?.url) {
    cleanupUploadedTempFiles({ coverImage: req.files?.coverImage });
    throw new ApiError(400, "Avatar file is required");
  }

  const coverImage = coverImageLocalPath
    ? await uploadOnCloudinary(coverImageLocalPath)
    : null;

  // 5. Create user record in MongoDB and fetch without sensitive fields
  const user = await User.create({
    fullName: fullName.trim(),
    avatar: avatar.url,
    coverImage: coverImage?.url || "",
    email: normalizedEmail,
    password,
    username: normalizedUsername,
  });

  const createdUser = await User.findById(user._id).select(
    "-password -refreshToken"
  );

  if (!createdUser) {
    throw new ApiError(500, "Something went wrong while registering the user");
  }

  return res
    .status(201)
    .json(new ApiResponse(200, createdUser, "User registered Successfully"));
});

export { registerUser };
