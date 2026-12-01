import mongoose, { Schema, type Document } from "mongoose";

export interface ISystemMetrics extends Document<mongoose.Types.ObjectId> {
  timestamp: Date;
  cpuUsage: number;
  memoryUsage: number;
  diskUsage: number;
  databaseResponseTime: number;
  apiResponseTime: number;
  errorRate: number;
  activeConnections: number;
  requestsPerSecond: number;
  uptime: number;
  backupStatus: "success" | "pending" | "failed";
  lastBackupTime?: Date;
  healthScore: number;
}

const systemMetricsSchema = new Schema<ISystemMetrics>(
  {
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    cpuUsage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    memoryUsage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    diskUsage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    databaseResponseTime: {
      type: Number,
      default: 0,
    },
    apiResponseTime: {
      type: Number,
      default: 0,
    },
    errorRate: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    activeConnections: {
      type: Number,
      default: 0,
    },
    requestsPerSecond: {
      type: Number,
      default: 0,
    },
    uptime: {
      type: Number,
      default: 0,
    },
    backupStatus: {
      type: String,
      enum: ["success", "pending", "failed"],
      default: "pending",
    },
    lastBackupTime: {
      type: Date,
    },
    healthScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 100,
    },
  },
  { timestamps: true }
);

const SystemMetrics =
  (mongoose.models
    .SystemMetrics as mongoose.Model<ISystemMetrics> | undefined) ||
  mongoose.model<ISystemMetrics>("SystemMetrics", systemMetricsSchema);

export default SystemMetrics;
