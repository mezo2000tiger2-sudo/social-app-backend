import { randomUUID } from "node:crypto";
import {
    GetObjectCommand,
    PutObjectCommand,
    S3Client,
    DeleteObjectCommand,
    DeleteObjectsCommand,
    ListObjectsV2Command,
} from "@aws-sdk/client-s3";
import { StoreEnum } from "../../common/enum/multer.enum.js";
import { createReadStream } from "node:fs";
import { Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2Client } from "../../config/r2.config.js";
import { R2_S3_BUCKET_NAME } from "../../config/config.service.js";

export default class R2Service {
    private readonly client: S3Client;
    constructor() {
        this.client = r2Client;
    }

    async uploadFile({
        path = "General",
        file,
        store_type = StoreEnum.memory,
    }: {
        path?: string;
        file: Express.Multer.File;
        store_type?: StoreEnum;
    }): Promise<string> {
        const Key = `${path}/${randomUUID()}__${file.originalname}`;

        await this.client.send(
            new PutObjectCommand({
                Bucket: R2_S3_BUCKET_NAME,
                Key,
                Body:
                    store_type === StoreEnum.memory
                        ? file.buffer
                        : createReadStream(file.path),
                ContentType: file.mimetype,
            }),
        );

        return Key;
    }

    async uploadFiles({
        path = "General",
        files,
        store_type = StoreEnum.disk,
        isLarge = false,
    }: {
        path?: string;
        files: Express.Multer.File[];
        store_type?: StoreEnum;
        isLarge?: boolean;
    }): Promise<string[]> {
        let keys;
        if (isLarge) {
            keys = await Promise.all(
                files.map((file) => {
                    return this.uploadLargeFile({
                        file,
                        path,
                        store_type,
                    });
                }),
            );
        } else {
            keys = await Promise.all(
                files.map((file) => {
                    return this.uploadFile({ file, path, store_type });
                }),
            );
        }
        return keys;
    }
    async uploadLargeFile({
        path = "General",
        file,
        store_type = StoreEnum.disk,
    }: {
        path?: string;
        file: Express.Multer.File;
        store_type?: StoreEnum;
    }): Promise<string> {
        const Key = `${path}/${randomUUID()}__${file.originalname}`;
        const command = new Upload({
            client: this.client,
            params: {
                Bucket: R2_S3_BUCKET_NAME,
                Key,
                Body:
                    store_type == StoreEnum.memory
                        ? file.buffer
                        : createReadStream(file.path),
                ContentType: file.mimetype,
            },
        });
        await command.done();
        return Key;
        
    }
    async deleteFile(Key: string) {
        const command = new DeleteObjectCommand({
            Key,
            Bucket: R2_S3_BUCKET_NAME,
        });
        return await this.client.send(command);
    }
    async deleteFiles(Keys: string[]) {
        const mappedKeys = Keys.map((key) => {
            return { Key: key };
        });
        const command = new DeleteObjectsCommand({
            Delete: {
                Objects: mappedKeys,
            },
            Bucket: R2_S3_BUCKET_NAME,
        });
        return await this.client.send(command);
    }
    async getFile(Key: string) {
        const command = new GetObjectCommand({
            Key,
            Bucket: R2_S3_BUCKET_NAME,
        });
        return await this.client.send(command);
    }
    async getFiles(FolderName: string) {
        const command = new ListObjectsV2Command({
            Prefix: `${FolderName}`,
            Bucket: R2_S3_BUCKET_NAME,
        });
        return await this.client.send(command);
    }
    async deleteFolder(FolderName: string) {
        const { Contents } = await this.getFiles(FolderName);
        const mappedData = Contents?.map((k) => {
            return k.Key;
        });
        if(!mappedData || mappedData.length === 0){
            throw new Error("No files found in the specified folder.");
        }
        return this.deleteFiles(mappedData as string[]);
    }
    async createPreSignedUrl({
        path = "General",
        ContentType,
        fileName,
        expiresIn,
    }: {
        path?: string;
        ContentType: string;
        fileName: string;
        expiresIn?: number;
    }) {
        const Key = `${path}/${randomUUID()}__${fileName}`;
        const command = new PutObjectCommand({
            Bucket: R2_S3_BUCKET_NAME,
            Key,
            ContentType,
        });
        const url = await getSignedUrl(this.client, command, {
            expiresIn: expiresIn ?? 60,
        });
        return { url, Key };
    }
    async getPreSignedUrl({
        Key,
        expiresIn,
        download = false,
    }: {
        Key: string;
        expiresIn?: number;
        download?: boolean;
    }): Promise<string> {
        const command = new GetObjectCommand({
            Bucket: R2_S3_BUCKET_NAME,
            Key,
            ResponseContentDisposition: download
                ? `attachment; filename="${Key.split("/").pop()}"`
                : undefined,
        });
        const url = await getSignedUrl(this.client, command, {
            expiresIn: expiresIn ?? 60,
        });
        return url;
    }

    async getPreSignedUrls(
        Keys: string[],
        options: {
            expiresIn?: number;
            download?: boolean;
        } = {},
    ): Promise<string[]> {
        const { expiresIn, download = false } = options;

        return Promise.all(
            Keys.map((Key) =>
                this.getPreSignedUrl({
                    Key,
                    download,
                    ...(expiresIn !== undefined ? { expiresIn } : {}),
                }),
            ),
        );
    }
}
