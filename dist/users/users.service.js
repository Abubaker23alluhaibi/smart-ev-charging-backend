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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const user_schema_1 = require("./schemas/user.schema");
let UsersService = class UsersService {
    userModel;
    constructor(userModel) {
        this.userModel = userModel;
    }
    async create(userData) {
        if (!userData.email) {
            throw new common_1.BadRequestException('Email is required.');
        }
        const existing = await this.findByEmail(userData.email);
        if (existing) {
            throw new common_1.ConflictException('Email already in use.');
        }
        const createdUser = new this.userModel(userData);
        return createdUser.save();
    }
    async findByEmail(email) {
        if (!email)
            return null;
        return this.userModel.findOne({ email: email.toLowerCase() }).exec();
    }
    async findById(id) {
        return this.userModel.findById(id).exec();
    }
    async findByIdWithResetFields(id) {
        return this.userModel.findById(id).select('+passwordResetOtp +passwordResetExpires').exec();
    }
    async findByEmailWithResetFields(email) {
        if (!email)
            return null;
        return this.userModel
            .findOne({ email: email.toLowerCase() })
            .select('+passwordResetOtp +passwordResetExpires')
            .exec();
    }
    async setPasswordResetOtp(userId, otp, expiresAt) {
        await this.userModel.findByIdAndUpdate(userId, {
            passwordResetOtp: otp,
            passwordResetExpires: expiresAt,
        });
    }
    async clearPasswordResetOtp(userId) {
        await this.userModel.findByIdAndUpdate(userId, {
            $unset: { passwordResetOtp: 1, passwordResetExpires: 1 },
        });
    }
    async updatePassword(userId, passwordHash) {
        await this.userModel.findByIdAndUpdate(userId, {
            passwordHash,
            $unset: { passwordResetOtp: 1, passwordResetExpires: 1 },
        });
    }
    async update(id, updateData) {
        return this.userModel
            .findByIdAndUpdate(id, { $set: updateData }, { new: true })
            .exec();
    }
    async updatePushToken(userId, token, type) {
        const update = type === 'fcm' ? { fcmToken: token } : { expoPushToken: token };
        return this.userModel.findByIdAndUpdate(userId, { $set: update }, { new: true }).exec();
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __metadata("design:paramtypes", [mongoose_2.Model])
], UsersService);
//# sourceMappingURL=users.service.js.map