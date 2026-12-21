const Settings = require('../models/Settings');

const getSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne({ key: 'default' }).lean();
    if (!settings) {
      settings = await Settings.create({ key: 'default' });
    }
    return res.status(200).json({
      success: true,
      settings,
    });
  } catch (error) {
    next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const allowedFields = [
      'businessName',
      'ownerName',
      'tagline',
      'address',
      'phone',
      'email',
      'website',
      'instagram',
      'youtube',
      'receiptTitle',
      'declarationText',
      'footerText',
      'logoUrl',
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    // Allow clearing the authorized signature back to default,
    // while preventing arbitrary external/base64 signature URLs from bypassing Cloudinary verification.
    if (req.body.signatureUrl === '' && req.body.signaturePublicId === '') {
      updates.signatureUrl = '';
      updates.signaturePublicId = '';
    }

    const settings = await Settings.findOneAndUpdate(
      { key: 'default' },
      { $set: updates, $setOnInsert: { key: 'default' } },
      { new: true, upsert: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Settings saved successfully',
      settings,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSettings, updateSettings };
