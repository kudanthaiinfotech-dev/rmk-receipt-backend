const Receipt = require('../models/Receipt');
const { generateNextReceiptNumber, computeBalanceAmount } = require('../services/receiptService');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createReceipt = async (req, res, next) => {
  try {
    const { receiptDate, seller, buyer, vehicle, transaction } = req.body;

    const receiptNumber = await generateNextReceiptNumber();
    const balanceAmount = computeBalanceAmount(transaction.agreedAmount, transaction.amountReceived);

    const receipt = await Receipt.create({
      receiptNumber,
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
        agreedAmount: Number(transaction.agreedAmount),
        amountReceived: Number(transaction.amountReceived),
        balanceAmount,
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
        query.receiptDate.$gte = new Date(`${startDate}T00:00:00.000Z`);
      }
      if (endDate) {
        query.receiptDate.$lte = new Date(`${endDate}T23:59:59.999Z`);
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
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

    const { receiptDate, seller, buyer, vehicle, transaction } = req.body;
    const balanceAmount = computeBalanceAmount(transaction.agreedAmount, transaction.amountReceived);

    existing.receiptDate = receiptDate ? new Date(receiptDate) : existing.receiptDate;
    existing.seller = seller;
    existing.buyer = buyer;
    existing.vehicle = {
      ...vehicle,
      year: Number(vehicle.year),
      odometerReading: Number(vehicle.odometerReading),
    };
    existing.transaction = {
      ...transaction,
      agreedAmount: Number(transaction.agreedAmount),
      amountReceived: Number(transaction.amountReceived),
      balanceAmount,
    };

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
