import mongoose from 'mongoose';

const historySchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    articleId: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    content: {
      type: String,
      default: '',
    },
    imageUrl: {
      type: String,
      default: '',
    },
    source: {
      type: String,
      default: 'Unknown Source',
    },
    author: {
      type: String,
      default: 'Staff Reporter',
    },
    category: {
      type: String,
      default: 'global',
    },
    publishedAt: {
      type: String,
      default: '',
    },
    url: {
      type: String,
      default: '',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

historySchema.index({ userId: 1, articleId: 1 }, { unique: true });

export const History = mongoose.model('History', historySchema);
