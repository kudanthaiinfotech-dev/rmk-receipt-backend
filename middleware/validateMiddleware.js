
const { body, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array().map((e) => ({
        field: e.path,
        message: e.msg,
      })),
    });
  }

  next();
};

// Validate old string signatures and new Cloudinary signature objects.
const validateSignature = (field) =>
  body(field)
    .optional({ values: 'undefined' })
    .custom((value) => {
      if (value === '') return true;

      // Backward compatibility for old receipts.
      if (typeof value === 'string') return true;

      if (
        typeof value !== 'object' ||
        value === null ||
        Array.isArray(value)
      ) {
        throw new Error('Invalid signature format');
      }

      if (
        typeof value.imageUrl !== 'string' ||
        !value.imageUrl.startsWith('https://res.cloudinary.com/') ||
        typeof value.publicId !== 'string' ||
        !value.publicId.startsWith('rmk-receipts/signatures/')
      ) {
        throw new Error('Invalid Cloudinary signature details');
      }

      return true;
    });

const loginValidation = [
  body('email')
    .isEmail()
    .withMessage('Please enter a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required'),

  handleValidationErrors,
];

const receiptValidation = [
  body('receiptNumber')
    .trim()
    .notEmpty()
    .withMessage('Receipt number is required')
    .isLength({ max: 40 })
    .withMessage('Receipt number must be 40 characters or fewer'),

  body('receiptDate')
    .optional()
    .isISO8601()
    .withMessage('Valid receipt date is required'),

  body('seller.name')
    .trim()
    .notEmpty()
    .withMessage("Seller's name is required")
    .isLength({ max: 120 }),

  body('seller.address')
    .trim()
    .notEmpty()
    .withMessage("Seller's address is required")
    .isLength({ max: 300 }),

  body('seller.contactNumber')
    .trim()
    .matches(/^(\+91\s?)?\d{10}$/)
    .withMessage("Seller's contact number must be a valid 10-digit Indian number"),

  body('seller.aadharNumber')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^\d{12}$/)
    .withMessage("Seller's Aadhar number must be exactly 12 digits"),

  body('buyer.name')
    .trim()
    .notEmpty()
    .withMessage("Buyer's name is required")
    .isLength({ max: 120 }),

  body('buyer.address')
    .trim()
    .notEmpty()
    .withMessage("Buyer's address is required")
    .isLength({ max: 300 }),

  body('buyer.contactNumber')
    .trim()
    .matches(/^(\+91\s?)?\d{10}$/)
    .withMessage("Buyer's contact number must be a valid 10-digit Indian number"),

  body('buyer.aadharNumber')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^\d{12}$/)
    .withMessage("Buyer's Aadhar number must be exactly 12 digits"),

  body('vehicle.make')
    .trim()
    .notEmpty()
    .withMessage('Vehicle make is required'),

  body('vehicle.model')
    .trim()
    .notEmpty()
    .withMessage('Vehicle model is required'),

  body('vehicle.year')
    .isInt({ min: 1950, max: 2100 })
    .withMessage('Year of manufacture must be between 1950 and 2100'),

  body('vehicle.color')
    .trim()
    .notEmpty()
    .withMessage('Vehicle color is required'),

  body('vehicle.fuelType')
    .trim()
    .notEmpty()
    .withMessage('Fuel type is required'),

  body('vehicle.registrationNumber')
    .trim()
    .notEmpty()
    .withMessage('Registration number is required'),

  body('vehicle.engineNumber')
    .trim()
    .notEmpty()
    .withMessage('Engine number is required'),

  body('vehicle.chassisNumber')
    .trim()
    .notEmpty()
    .withMessage('Chassis number is required'),

  body('vehicle.odometerReading')
    .isFloat({ min: 0 })
    .withMessage('Odometer reading must be 0 or greater'),

  body('transaction.type')
    .isIn(['Sale', 'Purchase', 'Exchange'])
    .withMessage('Transaction type must be Sale, Purchase, or Exchange'),

  body('transaction.estimateAmount')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0 })
    .withMessage('Estimate amount must be 0 or greater'),

  body('transaction.agreedAmount')
    .isFloat({ min: 0 })
    .withMessage('Agreed amount must be 0 or greater'),

  body('transaction.amountReceived')
    .isFloat({ min: 0 })
    .withMessage('Amount received must be 0 or greater')
    .custom((value, { req }) => {
      const agreed = Number(req.body?.transaction?.agreedAmount);

      if (!Number.isNaN(agreed) && Number(value) > agreed) {
        throw new Error(
          'Amount received cannot exceed agreed amount'
        );
      }

      return true;
    }),

  body('transaction.paymentMode')
    .isIn(['Cash', 'UPI', 'Bank Transfer', 'Cheque/DD'])
    .withMessage('Invalid payment mode'),

  body('transaction.referenceNumber')
    .optional()
    .trim()
    .isLength({ max: 100 }),

  validateSignature('signatures.sellerSignature'),
  validateSignature('signatures.buyerSignature'),

  handleValidationErrors,
];

module.exports = {
  loginValidation,
  receiptValidation,
};
