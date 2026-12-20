const express = require('express');
const {
  createReceipt,
  getReceipts,
  getReceiptById,
  updateReceipt,
  deleteReceipt,
} = require('../controllers/receiptController');
const { protect } = require('../middleware/authMiddleware');
const { receiptValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').get(getReceipts).post(receiptValidation, createReceipt);
router.route('/:id').get(getReceiptById).put(receiptValidation, updateReceipt).delete(deleteReceipt);

module.exports = router;
