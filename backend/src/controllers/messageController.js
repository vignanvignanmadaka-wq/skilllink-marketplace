const mongoose = require('mongoose');
const Message = require('../models/Message');
const ServiceRequest = require('../models/ServiceRequest');
const { asyncHandler } = require('../middleware/error');
const { notifyUser } = require('../utils/notify');

exports.getThreads = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const threads = await Message.aggregate([
    {
      $match: {
        $or: [{ sender: userId }, { recipient: userId }],
      },
    },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: '$serviceRequest',
        lastMessage: { $first: '$content' },
        lastMessageAt: { $first: '$createdAt' },
        lastSender: { $first: '$sender' },
        lastRecipient: { $first: '$recipient' },
        unreadCount: {
          $sum: {
            $cond: [
              { $and: [{ $eq: ['$recipient', userId] }, { $eq: ['$isRead', false] }] },
              1,
              0,
            ],
          },
        },
      },
    },
    {
      $lookup: {
        from: 'servicerequests',
        localField: '_id',
        foreignField: '_id',
        as: 'requestDoc',
      },
    },
    { $unwind: '$requestDoc' },
    {
      $addFields: {
        otherUserId: {
          $cond: [{ $eq: ['$lastSender', userId] }, '$lastRecipient', '$lastSender'],
        },
      },
    },
    {
      $lookup: {
        from: 'users',
        localField: 'otherUserId',
        foreignField: '_id',
        as: 'otherUserDoc',
      },
    },
    { $unwind: { path: '$otherUserDoc', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        serviceRequestId: '$_id',
        requestTitle: '$requestDoc.title',
        requestCode: '$requestDoc.requestCode',
        requestStatus: '$requestDoc.status',
        lastMessage: 1,
        lastMessageAt: 1,
        unreadCount: 1,
        otherUser: {
          _id: '$otherUserDoc._id',
          name: '$otherUserDoc.name',
          role: '$otherUserDoc.role',
        },
      },
    },
    { $sort: { lastMessageAt: -1 } },
  ]);

  res.json({ threads });
});

exports.getMessagesForRequest = asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(requestId)) {
    return res.status(400).json({ message: 'Invalid service request ID.' });
  }

  const request = await ServiceRequest.findById(requestId);
  if (!request) {
    return res.status(404).json({ message: 'Service request not found.' });
  }

  const filter = { serviceRequest: request._id };
  if (req.user.role !== 'admin') {
    filter.$or = [{ sender: req.user._id }, { recipient: req.user._id }];
  }

  const messages = await Message.find(filter)
    .populate('sender', 'name role')
    .populate('recipient', 'name role')
    .sort({ createdAt: 1 });

  await Message.updateMany(
    { serviceRequest: request._id, recipient: req.user._id, isRead: false },
    { isRead: true }
  );

  return res.json({ messages });
});

exports.sendMessage = asyncHandler(async (req, res) => {
  const { serviceRequestId, recipientId, content } = req.body;
  if (!serviceRequestId || !recipientId || !content || !content.trim()) {
    return res.status(400).json({ message: 'Request ID, recipient, and message content are required.' });
  }

  const request = await ServiceRequest.findById(serviceRequestId);
  if (!request) {
    return res.status(404).json({ message: 'Service request not found.' });
  }

  const message = await Message.create({
    serviceRequest: request._id,
    sender: req.user._id,
    recipient: recipientId,
    content: content.trim(),
  });

  await notifyUser({
    userId: recipientId,
    type: 'message',
    title: `New Message from ${req.user.name}`,
    message: content.trim().slice(0, 120),
    link: `/requests/${request._id}`,
  });

  const populated = await Message.findById(message._id)
    .populate('sender', 'name role')
    .populate('recipient', 'name role');

  return res.status(201).json({ message: populated });
});
