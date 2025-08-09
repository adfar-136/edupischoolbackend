const mongoose = require('mongoose');

const topicSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  content: {
    type: String,
    required: true
  },
  forumId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Forum',
    required: true
  },
  authorId: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'authorModel',
    required: true
  },
  authorModel: {
    type: String,
    required: true,
    enum: ['Admin', 'Student']
  },
  isPinned: {
    type: Boolean,
    default: false
  },
  isLocked: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String,
    trim: true
  }],
  viewsCount: {
    type: Number,
    default: 0
  },
  repliesCount: {
    type: Number,
    default: 0
  },
  lastReplyAt: {
    type: Date,
    default: Date.now
  },
  lastReplyBy: {
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'lastReplyBy.authorModel'
    },
    authorModel: {
      type: String,
      enum: ['Admin', 'Student']
    },
    authorName: String
  }
}, {
  timestamps: true
});

// Index for better performance
topicSchema.index({ forumId: 1, isPinned: -1, lastReplyAt: -1 });
topicSchema.index({ authorId: 1, authorModel: 1 });

module.exports = mongoose.model('Topic', topicSchema);