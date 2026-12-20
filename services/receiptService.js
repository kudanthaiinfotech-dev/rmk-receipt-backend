const Counter = require('../models/Counter');
const Receipt = require('../models/Receipt');

const formatReceiptNumber = (seq) => `RMK${String(seq).padStart(4, '0')}`;

const generateNextReceiptNumber = async () => {
  let attempts = 0;
  while (attempts < 20) {
    const counter = await Counter.findOneAndUpdate(
      { _id: 'receiptNumber' },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    const candidate = formatReceiptNumber(counter.seq);
    const exists = await Receipt.exists({ receiptNumber: candidate });
    if (!exists) {
      return candidate;
    }
    attempts += 1;
  }
  throw new Error('Unable to generate a unique receipt number');
};

const computeBalanceAmount = (agreedAmount, amountReceived) => {
  const agreed = Number(agreedAmount);
  const received = Number(amountReceived);
  if (Number.isNaN(agreed) || Number.isNaN(received) || agreed < 0 || received < 0) {
    throw new Error('Amounts must be non-negative numbers');
  }
  if (received > agreed) {
    throw new Error('Amount received cannot exceed agreed amount');
  }
  return Math.round((agreed - received) * 100) / 100;
};

module.exports = {
  generateNextReceiptNumber,
  computeBalanceAmount,
};
