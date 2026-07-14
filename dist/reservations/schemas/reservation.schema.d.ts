import { Document, Types } from 'mongoose';
export type ReservationDocument = Reservation & Document;
export declare enum ReservationStatus {
    PENDING = "pending",
    CONFIRMED = "confirmed",
    CANCELLED = "cancelled",
    COMPLETED = "completed"
}
export declare class Reservation {
    userId: Types.ObjectId;
    stationId: Types.ObjectId;
    socketId: Types.ObjectId;
    startTime: Date;
    endTime: Date;
    status: ReservationStatus;
    estimatedKwh?: number;
    actualKwh?: number;
    totalCost?: number;
    reminderSent?: boolean;
}
export declare const ReservationSchema: import("mongoose").Schema<Reservation, import("mongoose").Model<Reservation, any, any, any, any, any, Reservation>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Reservation, Document<unknown, {}, Reservation, {
    id: string;
}, import("mongoose").DefaultSchemaOptions> & Omit<Reservation & {
    _id: Types.ObjectId;
} & {
    __v: number;
}, "id"> & {
    id: string;
}, {
    userId?: import("mongoose").SchemaDefinitionProperty<Types.ObjectId, Reservation, Document<unknown, {}, Reservation, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Reservation & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    stationId?: import("mongoose").SchemaDefinitionProperty<Types.ObjectId, Reservation, Document<unknown, {}, Reservation, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Reservation & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    socketId?: import("mongoose").SchemaDefinitionProperty<Types.ObjectId, Reservation, Document<unknown, {}, Reservation, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Reservation & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    startTime?: import("mongoose").SchemaDefinitionProperty<Date, Reservation, Document<unknown, {}, Reservation, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Reservation & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    endTime?: import("mongoose").SchemaDefinitionProperty<Date, Reservation, Document<unknown, {}, Reservation, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Reservation & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    status?: import("mongoose").SchemaDefinitionProperty<ReservationStatus, Reservation, Document<unknown, {}, Reservation, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Reservation & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    estimatedKwh?: import("mongoose").SchemaDefinitionProperty<number | undefined, Reservation, Document<unknown, {}, Reservation, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Reservation & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    actualKwh?: import("mongoose").SchemaDefinitionProperty<number | undefined, Reservation, Document<unknown, {}, Reservation, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Reservation & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    totalCost?: import("mongoose").SchemaDefinitionProperty<number | undefined, Reservation, Document<unknown, {}, Reservation, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Reservation & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    reminderSent?: import("mongoose").SchemaDefinitionProperty<boolean | undefined, Reservation, Document<unknown, {}, Reservation, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<Reservation & {
        _id: Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
}, Reservation>;
