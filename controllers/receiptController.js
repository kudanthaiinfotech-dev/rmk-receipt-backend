
const Receipt = require('../models/Receipt');
const Settings = require('../models/Settings');
const cloudinary = require('../config/cloudinary');
const { computeBalanceAmount } = require('../services/receiptService');

const escapeRegex = (str) =>
  str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Verify that a signature belongs to our Cloudinary signature folder.
const verifyCloudinarySignature = async (signature) => {
  if (!signature) return '';

  // Support old receipts that stored signatures as strings.
  if (typeof signature === 'string') {
    return signature;
  }

  if (
    typeof signature !== 'object' ||
    !signature.publicId ||
    !signature.publicId.startsWith('rmk-receipts/signatures/')
  ) {
    const error = new Error('Invalid signature reference');
    error.statusCode = 400;
    throw error;
  }

  try {
    const asset = await cloudinary.api.resource(signature.publicId);

    if (
      asset.public_id !== signature.publicId ||
      asset.resource_type !== 'image' ||
      asset.format !== 'png'
    ) {
      const error = new Error('Signature image verification failed');
      error.statusCode = 400;
      throw error;
    }

    return {
      imageUrl: asset.secure_url,
      publicId: asset.public_id,
    };
  } catch (error) {
    if (error.statusCode) throw error;

    const verificationError = new Error(
      'Unable to verify signature image in Cloudinary'
    );
    verificationError.statusCode = 400;
    throw verificationError;
  }
};

// Create a snapshot of the admin authorized signature.
// This is saved with the receipt and will not change later.
const getAuthorizedSignatureSnapshot = async () => {
  const settings = await Settings.findOne({ key: 'default' }).lean();

  if (!settings?.signatureUrl || !settings?.signaturePublicId) {
    return '';
  }

  return {
    imageUrl: settings.signatureUrl,
    publicId: settings.signaturePublicId,
  };
};

const createReceipt = async (req, res, next) => {
  try {
    const {
      receiptNumber,
      receiptDate,
      seller,
      buyer,
      vehicle,
      transaction,
      signatures,
    } = req.body;

    const normalizedNumber = receiptNumber.trim().toUpperCase();

    const duplicate = await Receipt.exists({
      receiptNumber: normalizedNumber,
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: `Receipt number "${normalizedNumber}" already exists`,
      });
    }

    // Verify uploaded seller and buyer signatures.
    const [sellerSignature, buyerSignature, authorizedSignature] =
      await Promise.all([
        verifyCloudinarySignature(signatures?.sellerSignature),
        verifyCloudinarySignature(signatures?.buyerSignature),
        getAuthorizedSignatureSnapshot(),
      ]);

    const balanceAmount = computeBalanceAmount(
      transaction.agreedAmount,
      transaction.amountReceived
    );

    const receipt = await Receipt.create({
      receiptNumber: normalizedNumber,
      receiptDate: receiptDate ? new Date(receiptDate) : new Date(),

      seller,
      buyer,

      vehicle: {
        ...vehicle,
        year: Number(vehicle.year),
        odometerReading: Number(vehicle.odometerReading),
      },

      transaction: {
        ...transaction,
        estimateAmount:
          transaction.estimateAmount !== undefined &&
          transaction.estimateAmount !== '' &&
          transaction.estimateAmount !== null
            ? Number(transaction.estimateAmount)
            : null,
        agreedAmount: Number(transaction.agreedAmount),
        amountReceived: Number(transaction.amountReceived),
        balanceAmount,
      },

      signatures: {
        sellerSignature,
        buyerSignature,
        authorizedSignature,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Receipt created successfully',
      receipt,
    });
  } catch (error) {
    next(error);
  }
};

const getReceipts = async (req, res, next) => {
  try {
    const {
      search = '',
      type = '',
      startDate = '',
      endDate = '',
      page = 1,
      limit = 10,
    } = req.query;

    const query = {};

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');

      query.$or = [
        { receiptNumber: regex },
        { 'seller.name': regex },
        { 'buyer.name': regex },
        { 'vehicle.registrationNumber': regex },
      ];
    }

    if (type && ['Sale', 'Purchase', 'Exchange'].includes(type)) {
      query['transaction.type'] = type;
    }

    if (startDate || endDate) {
      query.receiptDate = {};

      if (startDate) {
        query.receiptDate.$gte = new Date(
          `${startDate}T00:00:00.000Z`
        );
      }

      if (endDate) {
        query.receiptDate.$lte = new Date(
          `${endDate}T23:59:59.999Z`
        );
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(
      100,
      Math.max(1, parseInt(limit, 10) || 10)
    );
    const skip = (pageNum - 1) * limitNum;

    const [receipts, total] = await Promise.all([
      Receipt.find(query)
        .sort({ receiptDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),

      Receipt.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      receipts,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getReceiptById = async (req, res, next) => {
  try {
    const receipt = await Receipt.findById(req.params.id).lean();

    if (!receipt) {
      return res.status(404).json({
        success: false,
        message: 'Receipt not found',
      });
    }

    return res.status(200).json({
      success: true,
      receipt,
    });
  } catch (error) {
    next(error);
  }
};

const updateReceipt = async (req, res, next) => {
  try {
    const existing = await Receipt.findById(req.params.id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Receipt not found',
      });
    }

    const {
      receiptNumber,
      receiptDate,
      seller,
      buyer,
      vehicle,
      transaction,
      signatures,
    } = req.body;

    const normalizedNumber = receiptNumber.trim().toUpperCase();

    if (normalizedNumber !== existing.receiptNumber) {
      const duplicate = await Receipt.exists({
        receiptNumber: normalizedNumber,
        _id: { $ne: existing._id },
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: `Receipt number "${normalizedNumber}" already exists`,
        });
      }

      existing.receiptNumber = normalizedNumber;
    }

    const balanceAmount = computeBalanceAmount(
      transaction.agreedAmount,
      transaction.amountReceived
    );

    existing.receiptDate = receiptDate
      ? new Date(receiptDate)
      : existing.receiptDate;

    existing.seller = seller;
    existing.buyer = buyer;

    existing.vehicle = {
      ...vehicle,
      year: Number(vehicle.year),
      odometerReading: Number(vehicle.odometerReading),
    };

    existing.transaction = {
      ...transaction,
      estimateAmount:
        transaction.estimateAmount !== undefined &&
        transaction.estimateAmount !== '' &&
        transaction.estimateAmount !== null
          ? Number(transaction.estimateAmount)
          : null,
      agreedAmount: Number(transaction.agreedAmount),
      amountReceived: Number(transaction.amountReceived),
      balanceAmount,
    };

    // Preserve all existing signatures, including the admin snapshot.
    const currentSignatures = existing.signatures?.toObject
      ? existing.signatures.toObject()
      : { ...(existing.signatures || {}) };

    const updatedSignatures = {
      ...currentSignatures,
    };

    // Only update a signature when the request explicitly includes it.
    if (
      signatures &&
      Object.prototype.hasOwnProperty.call(
        signatures,
        'sellerSignature'
      )
    ) {
      updatedSignatures.sellerSignature =
        await verifyCloudinarySignature(signatures.sellerSignature);
    }

    if (
      signatures &&
      Object.prototype.hasOwnProperty.call(
        signatures,
        'buyerSignature'
      )
    ) {
      updatedSignatures.buyerSignature =
        await verifyCloudinarySignature(signatures.buyerSignature);
    }

    // Do not replace authorizedSignature when editing an old receipt.
    existing.signatures = updatedSignatures;

    const updated = await existing.save();

    return res.status(200).json({
      success: true,
      message: 'Receipt updated successfully',
      receipt: updated,
    });
  } catch (error) {
    next(error);
  }
};

const deleteReceipt = async (req, res, next) => {
  try {
    const deleted = await Receipt.findByIdAndDelete(req.params.id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Receipt not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Receipt deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createReceipt,
  getReceipts,
  getReceiptById,
  updateReceipt,
  deleteReceipt,
};
