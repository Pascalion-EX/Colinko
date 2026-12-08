import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
    name: {type:String, required: true},
    email: {type:String, required: true, unique: true},
    password: {type: String, required: true, select: false},
    VerifyOtp: {type: String, default: '', select: false},
    VerifyOtpExpireAt: {type: Number, default: 0},
    VerifyOtpSentAt: {type: Number, default: 0},
    VerifyOtpAttempts: {type: Number, default: 0, select: false},
    isAccountVerified: {type: Boolean, default: false},
    resetOtp: {type: String, default: ''},
    resetOtpExpiresAt: {type: Number, default: 0},
    resetOtpSentAt: {type: Number, default: 0},
    role: {type: [String], enum: ['admin','freeUser','paidUser'], default: ['freeUser']},
    isMember: {type: Boolean, default: false},

});
const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export default UserModel;
