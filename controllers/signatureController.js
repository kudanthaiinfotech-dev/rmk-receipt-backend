
const cloudinary = require('../config/cloudinary');
const Settings = require('../models/Settings');

const PNG_MAGIC_BYTES = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const isValidPngBuffer = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < PNG_MAGIC_BYTES.length) {
    return false;
  }
  return PNG_MAGIC_BYTES.every((byte, idx) => buffer[idx] === byte);
};

const uploadSignature = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Signature image is required',
      });
    }

    if (!isValidPngBuffer(req.file.buffer)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid PNG file. Please upload a genuine PNG signature image.',
      });
    }

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'rmk-receipts/signatures',
          resource_type: 'image',
          format: 'png',
          transformation: [
            { width: 1200, height: 600, crop: 'limit' },
          ],
        },
        (error, uploaded) => {
          if (error) return reject(error);
          resolve(uploaded);
        }
      );

      stream.end(req.file.buffer);
    });

    return res.status(200).json({
      success: true,
      message: 'Signature uploaded successfully',
      signature: {
        imageUrl: result.secure_url,
        publicId: result.public_id,
      },
    });
  } catch (error) {
    next(error);
  }
};


const saveAuthorizedSignature = async (req, res, next) => {
  try {
    const { imageUrl, publicId } = req.body;

    if (!imageUrl || !publicId) {
      return res.status(400).json({
        success: false,
        message: 'Signature image URL and public ID are required',
      });
    }

    if (
      !imageUrl.startsWith('https://res.cloudinary.com/') ||
      !publicId.startsWith('rmk-receipts/signatures/')
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid signature asset',
      });
    }

    // Verify that the image actually exists in Cloudinary.
    let asset;
    try {
      asset = await cloudinary.api.resource(publicId);
    } catch {
      return res.status(400).json({
        success: false,
        message: 'Unable to verify signature image in Cloudinary',
      });
    }

    if (
      asset.public_id !== publicId ||
      asset.resource_type !== 'image' ||
      asset.format !== 'png'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Signature image verification failed',
      });
    }

    const settings = await Settings.findOneAndUpdate(
      { key: 'default' },
      {
        $set: {
          signatureUrl: asset.secure_url,
          signaturePublicId: asset.public_id,
        },
        $setOnInsert: { key: 'default' },
      },
      { new: true, upsert: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Authorized signature saved successfully',
      settings,
    });
  } catch (error) {
    next(error);
  }
};


module.exports = {
  uploadSignature,
  saveAuthorizedSignature,
};
