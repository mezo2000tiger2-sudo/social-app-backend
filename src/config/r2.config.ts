import {S3Client} from "@aws-sdk/client-s3";
import { R2_S3_ACCESS_KEY, R2_S3_API, R2_S3_Secret_ACCESS_KEY } from "./config.service.js";

export const r2Client = new S3Client({
    region: "auto",
    endpoint: R2_S3_API,
    credentials: {
        accessKeyId:R2_S3_ACCESS_KEY,
        secretAccessKey: R2_S3_Secret_ACCESS_KEY,
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
})