"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StationSchema = exports.Station = exports.Socket = exports.SocketStatus = exports.StationStatus = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const user_schema_1 = require("../../users/schemas/user.schema");
var StationStatus;
(function (StationStatus) {
    StationStatus["AVAILABLE"] = "available";
    StationStatus["MAINTENANCE"] = "maintenance";
    StationStatus["OFFLINE"] = "offline";
})(StationStatus || (exports.StationStatus = StationStatus = {}));
var SocketStatus;
(function (SocketStatus) {
    SocketStatus["AVAILABLE"] = "available";
    SocketStatus["BUSY"] = "busy";
    SocketStatus["MAINTENANCE"] = "maintenance";
})(SocketStatus || (exports.SocketStatus = SocketStatus = {}));
let Socket = class Socket {
    _id;
    label;
    type;
    maxPowerKw;
    status;
};
exports.Socket = Socket;
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true }),
    __metadata("design:type", String)
], Socket.prototype, "label", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: String, enum: user_schema_1.ConnectorType }),
    __metadata("design:type", String)
], Socket.prototype, "type", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, min: 0 }),
    __metadata("design:type", Number)
], Socket.prototype, "maxPowerKw", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: String, enum: SocketStatus, default: SocketStatus.AVAILABLE }),
    __metadata("design:type", String)
], Socket.prototype, "status", void 0);
exports.Socket = Socket = __decorate([
    (0, mongoose_1.Schema)({ _id: true })
], Socket);
const SocketSchema = mongoose_1.SchemaFactory.createForClass(Socket);
let Station = class Station {
    code;
    name;
    address;
    managerId;
    status;
    pricePerKwh;
    location;
    sockets;
    deletedAt;
};
exports.Station = Station;
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true, uppercase: true }),
    __metadata("design:type", String)
], Station.prototype, "code", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true }),
    __metadata("design:type", String)
], Station.prototype, "name", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true }),
    __metadata("design:type", String)
], Station.prototype, "address", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: mongoose_2.Types.ObjectId, ref: 'User', required: true }),
    __metadata("design:type", mongoose_2.Types.ObjectId)
], Station.prototype, "managerId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: String, enum: StationStatus, default: StationStatus.AVAILABLE }),
    __metadata("design:type", String)
], Station.prototype, "status", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, min: 0.01 }),
    __metadata("design:type", Number)
], Station.prototype, "pricePerKwh", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        type: {
            type: String,
            enum: ['Point'],
        },
        coordinates: {
            type: [Number],
        },
    }),
    __metadata("design:type", Object)
], Station.prototype, "location", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [SocketSchema], default: [] }),
    __metadata("design:type", Array)
], Station.prototype, "sockets", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Date, default: null }),
    __metadata("design:type", Object)
], Station.prototype, "deletedAt", void 0);
exports.Station = Station = __decorate([
    (0, mongoose_1.Schema)({ timestamps: true })
], Station);
exports.StationSchema = mongoose_1.SchemaFactory.createForClass(Station);
exports.StationSchema.index({ code: 1 }, { unique: true });
exports.StationSchema.index({ managerId: 1 });
exports.StationSchema.index({ location: '2dsphere' });
exports.StationSchema.index({ deletedAt: 1 });
//# sourceMappingURL=station.schema.js.map