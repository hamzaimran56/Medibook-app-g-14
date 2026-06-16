import mongoose, { type Document, Schema } from "mongoose";

export interface IDoctor extends Document {
  _id: mongoose.Types.ObjectId;
  departmentId: mongoose.Types.ObjectId;
  name: string;
  qualification: string;
  experience: number;
  fee: number;
  bio: string;
  image?: string;
  rating: number;
  status: "ACTIVE" | "INACTIVE";
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const doctorSchema = new Schema<IDoctor>(
  {
    departmentId: { type: Schema.Types.ObjectId, ref: "Department", required: true },
    name: { type: String, required: true, trim: true },
    qualification: { type: String, required: true },
    experience: { type: Number, required: true, min: 0 },
    fee: { type: Number, required: true, min: 0 },
    bio: { type: String, required: true },
    image: String,
    rating: { type: Number, default: 4.5, min: 0, max: 5 },
    status: { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE" },
    deletedAt: Date,
  },
  { timestamps: true },
);

export const Doctor = mongoose.model<IDoctor>("Doctor", doctorSchema);
