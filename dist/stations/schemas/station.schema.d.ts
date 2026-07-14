import { Document, Types } from 'mongoose';
import { ConnectorType } from '../../users/schemas/user.schema';
export type StationDocument = Station & Document;
export declare enum StationStatus {
    AVAILABLE = "available",
    MAINTENANCE = "maintenance",
    OFFLINE = "offline"
}
export declare enum SocketStatus {
    AVAILABLE = "available",
    BUSY = "busy",
    MAINTENANCE = "maintenance"
}
export declare class Socket {
    _id?: Types.ObjectId;
    label: string;
    type: ConnectorType;
    maxPowerKw: number;
    status: SocketStatus;
}
export declare class Station {
    code: string;
    name: string;
    address: string;
    managerId: Types.ObjectId;
    status: StationStatus;
    pricePerKwh: number;
    location?: {
        type: 'Point';
        coordinates: [number, number];
    };
    sockets: Socket[];
    deletedAt?: Date | null;
}
export declare const StationSchema: import("mongoose").Schema<Station, import("mongoose").Model<Station, any, any, any, any, any, Station>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Station, Document<unknown, {}, Station, {
    id: string;
}, import("mongoose").DefaultSchemaOptions> & Omit<Station & {
    _id: Types.ObjectId;
} & {
    __v: number;
}, "id"> & {
    id: string;
}, {
    code?: import("mongoose").SchemaDefinitionProperty<string, Station, Document<unknown, {}, Station, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Station & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    name?: import("mongoose").SchemaDefinitionProperty<string, Station, Document<unknown, {}, Station, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Station & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    address?: import("mongoose").SchemaDefinitionProperty<string, Station, Document<unknown, {}, Station, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Station & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    managerId?: import("mongoose").SchemaDefinitionProperty<Types.ObjectId, Station, Document<unknown, {}, Station, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Station & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    status?: import("mongoose").SchemaDefinitionProperty<StationStatus, Station, Document<unknown, {}, Station, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Station & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    pricePerKwh?: import("mongoose").SchemaDefinitionProperty<number, Station, Document<unknown, {}, Station, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Station & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    location?: import("mongoose").SchemaDefinitionProperty<{
        type: "Point";
        coordinates: [number, number];
    } | undefined, Station, Document<unknown, {}, Station, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Station & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    sockets?: import("mongoose").SchemaDefinitionProperty<Socket[], Station, Document<unknown, {}, Station, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Station & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    deletedAt?: import("mongoose").SchemaDefinitionProperty<Date | null | undefined, Station, Document<unknown, {}, Station, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Station & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
}, Station>;
