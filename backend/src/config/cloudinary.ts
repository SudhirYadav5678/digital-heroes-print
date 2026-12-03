import { v2 as cloudinary } from "cloudinary";
import { env } from "./env.js";

// This module is server-only. Credentials are never returned by the public configuration API.
cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});
export { cloudinary };
