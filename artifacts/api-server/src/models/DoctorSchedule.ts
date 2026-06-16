import mongoose, { type Document, Schema } from "mongoose";

export type WeekDay =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

export interface IDoctorSchedule extends Document {
  _id: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  day: WeekDay;
  startTime: string;
  endTime: string;
  slotDuration: number;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const scheduleSchema = new Schema<IDoctorSchedule>(
  {
    doctorId: { type: Schema.Types.ObjectId, ref: "Doctor", required: true },
    day: {
      type: String,
      enum: ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"],
      required: true,
    },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    slotDuration: { type: Number, default: 30 },
    deletedAt: Date,
  },
  { timestamps: true },
);

export const DoctorSchedule = mongoose.model<IDoctorSchedule>("DoctorSchedule", scheduleSchema);
