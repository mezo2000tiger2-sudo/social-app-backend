import R2Service from "../../DB/services/r2.service.js";

const r2Service = new R2Service();

export type GetPreSignedUrlOptions = {
    expiresIn?: number;
    download?: boolean;
};

export function getPreSignedUrl(
    Key: string,
    options: GetPreSignedUrlOptions = {},
): Promise<string> {
    const { expiresIn, download = false } = options;

    return r2Service.getPreSignedUrl({
        Key,
        download,
        ...(expiresIn !== undefined ? { expiresIn } : {}),
    });
}

export function getPreSignedUrls(
    Keys: string[],
    options: GetPreSignedUrlOptions = {},
): Promise<string[]> {
    return r2Service.getPreSignedUrls(Keys, options);
}
