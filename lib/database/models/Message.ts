import mongoose, { Schema, type Document } from "mongoose";

export interface IMessage extends Document<mongoose.Types.ObjectId> {
  conversation: mongoose.Types.ObjectId;
  sender: mongoose.Types.ObjectId;
  text: string;
  attachments?: Array<{
    url: string;
    type: "image" | "file" | "video";
    name: string;
  }>;
  reactions?: Array<{
    emoji: string;
    users: mongoose.Types.ObjectId[];
  }>;
  editedAt?: Date;
  deletedAt?: Date;
  createdAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    conversation: { type: Schema.Types.ObjectId, ref: "Conversation", required: true, index: true },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    attachments: [
      {
        url: { type: String, required: true },
        type: { type: String, enum: ["image", "file", "video"], required: true },
        name: { type: String, required: true },
        _id: false,
      },
    ],
    reactions: [
      {
        emoji: { type: String, required: true },
        users: [{ type: Schema.Types.ObjectId, ref: "User" }],
        _id: false,
      },
    ],
    editedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

messageSchema.index({ conversation: 1, createdAt: -1 });
messageSchema.index({ sender: 1, createdAt: -1 });
messageSchema.index({ conversation: 1, deletedAt: 1 });

const Message = (mongoose.models.Message as mongoose.Model<IMessage> | undefined) || mongoose.model<IMessage>("Message", messageSchema);
export default Message;
