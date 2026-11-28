import mongoose from "mongoose";
import { hashPassword, isPasswordHash, verifyPassword } from "../utils/password.js";

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,
    },
    age : {
        type: Number,
        required: true,
        min: 1,
        max: 120,
    },
    location : {
        type: String,
        required: true,
        trim: true,
        maxlength: 120,
    },
    gender : {
        type: String,
        required: true,
        trim: true,
    },
  },
  {
    timestamps: true,
  }
);

UserSchema.pre("save", async function () {
  if (this.isModified("password") && !isPasswordHash(this.password)) {
    this.password = await hashPassword(this.password);
  }
});

UserSchema.methods.comparePassword = async function (candidatePassword) {
  const isMatch = await verifyPassword(candidatePassword, this.password);
  if (isMatch && !isPasswordHash(this.password)) {
    this.password = await hashPassword(candidatePassword);
    await this.save();
  }
  return isMatch;
};

const User = mongoose.model("User", UserSchema);

export default User;