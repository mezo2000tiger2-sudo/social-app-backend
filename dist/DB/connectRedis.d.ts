import { Types } from "mongoose";
export declare class RedisService {
    private redis_client;
    private encode;
    private decode;
    constructor();
    handleEvents: () => void;
    Connect_Redis: () => Promise<void>;
    setValue: ({ key, value, ttl, }: {
        key: string;
        value: unknown;
        ttl?: number;
    }) => Promise<string | null>;
    updateValue: ({ key, value, ttl, }: {
        key: string;
        value: unknown;
        ttl?: number;
    }) => Promise<boolean>;
    getValue: ({ key }: {
        key: string;
    }) => Promise<any>;
    getTTL: ({ key }: {
        key: string;
    }) => Promise<number>;
    expire: ({ key, ttl }: {
        key: string;
        ttl: number;
    }) => Promise<number>;
    deleteKey: (key: string) => Promise<number>;
    keys: (key: string) => Promise<string[]>;
    incr: (key: string) => Promise<number>;
    exists: (key: string) => Promise<number>;
    key(userId: Types.ObjectId): string;
    addFCM({ userId, FCMToken, }: {
        userId: Types.ObjectId;
        FCMToken: string;
    }): Promise<number>;
    removeFCM({ userId, FCMToken, }: {
        userId: Types.ObjectId;
        FCMToken: string;
    }): Promise<number>;
    getFCMs(userId: Types.ObjectId): Promise<string[]>;
    hasFCMs(userId: Types.ObjectId): Promise<number>;
    removeFCMUser(userId: Types.ObjectId): Promise<number>;
    SocketKey(userId: Types.ObjectId): string;
    addSocket({ userId, SocketToken, }: {
        userId: Types.ObjectId;
        SocketToken: string;
    }): Promise<number>;
    removeSocket({ userId, SocketToken, }: {
        userId: Types.ObjectId;
        SocketToken: string;
    }): Promise<number>;
    getSockets(userId: Types.ObjectId): Promise<string[]>;
    hasSockets(userId: Types.ObjectId): Promise<number>;
    removeSocketUser(userId: Types.ObjectId): Promise<number>;
}
declare const _default: RedisService;
export default _default;
//# sourceMappingURL=connectRedis.d.ts.map