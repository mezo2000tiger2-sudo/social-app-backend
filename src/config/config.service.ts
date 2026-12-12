import {config} from 'dotenv'
import {resolve} from 'node:path'

type Env = 'development' | 'production'
const NODE_ENV = (process.env.NODE_ENV ?? 'development') as Env
const envPath ={
    development :'.env.development',
    production :'.env.production',
}

config({path:resolve(`${envPath[NODE_ENV]}`)})
export const PORT=+process.env.PORT!
export const DB_URI=process.env.DB_URI!
export const REDIS_URI=process.env.REDIS_URI!
export const ENCRYPT_KEY=process.env.ENCRYPT_KEY!
export const IV_LENGTH = +process.env.IV_LENGTH!
export const EMAIL=process.env.EMAIL!
export const PASSWORD=process.env.PASSWORD!
export const CLIENT_SECRET=process.env.CLIENT_SECRET!
export const CLIENT_ID=process.env.CLIENT_ID!
export const AWS_REIGION=process.env.AWS_REIGION!
export const AWS_S3_BUCKET_NAME=process.env.AWS_S3_BUCKET_NAME!
export const AWS_S3_ACCESS_KEY=process.env.AWS_S3_ACCESS_KEY!
export const AWS_S3_Secret_ACCESS_KEY=process.env.AWS_S3_Secret_ACCESS_KEY!
export const AWS_S3_ENDPOINT = process.env.AWS_S3_ENDPOINT!
export const CLOUDINRAY_API_KEY = +process.env.CLOUDINRAY_API_KEY!
export const CLOUDINRAY_API_SECRET= process.env.CLOUDINRAY_API_SECRET!
export const R2_S3_API=process.env.R2_S3_API!
export const R2_S3_ACCESS_KEY=process.env.R2_S3_ACCESS_KEY!
export const R2_S3_Secret_ACCESS_KEY=process.env.R2_S3_Secret_ACCESS_KEY!
export const R2_S3_PUPLIC_DEVELOPMENT_URL=process.env.R2_S3_PUPLIC_DEVELOPMENT_URL!
export const R2_S3_BUCKET_NAME=process.env.R2_S3_BUCKET_NAME!