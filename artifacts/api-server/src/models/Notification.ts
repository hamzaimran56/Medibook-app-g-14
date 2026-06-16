import mongoose, { type Document, Schema } from "mongoose";

export interface INotification extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  message: string;
  recipientType: "ALL" | "PATIENT" | "ADMIN";
  recipientId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    recipientType: { type: String, enum: ["ALL", "PATIENT", "ADMIN"], default: "ALL" },
    recipientId: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

export const Notification = mongoose.model<INotification>("Notification", notificationSchema);
