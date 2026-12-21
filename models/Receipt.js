const mongoose = require('mongoose');

const partySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 120,
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
      maxlength: 300,
    },
    contactNumber: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true,
      maxlength: 25,
    },
    aadharNumber: {
      type: String,
      trim: true,
      default: '',
      maxlength: 20,
    },
  },
  { _id: false }
);

const receiptSchema = new mongoose.Schema(
  {
    receiptNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    receiptDate: {
      type: Date,
      required: [true, 'Receipt date is required'],
      default: Date.now,
      index: true,
    },
    seller: {
      type: partySchema,
      required: true,
    },
    buyer: {
      type: partySchema,
      required: true,
    },
    vehicle: {
      make: {
        type: String,
        required: [true, 'Vehicle make is required'],
        trim: true,
        maxlength: 80,
      },
      model: {
        type: String,
        required: [true, 'Vehicle model is required'],
        trim: true,
        maxlength: 80,
      },
      year: {
        type: Number,
        required: [true, 'Year of manufacture is required'],
        min: 1950,
        max: 2100,
      },
      color: {
        type: String,
        required: [true, 'Vehicle color is required'],
        trim: true,
        maxlength: 50,
      },
      fuelType: {
        type: String,
        required: [true, 'Fuel type is required'],
        trim: true,
        maxlength: 40,
      },
      registrationNumber: {
        type: String,
        required: [true, 'Registration number is required'],
        uppercase: true,
        trim: true,
        maxlength: 30,
        index: true,
      },
      engineNumber: {
        type: String,
        required: [true, 'Engine number is required'],
        uppercase: true,
        trim: true,
        maxlength: 50,
      },
      chassisNumber: {
        type: String,
        required: [true, 'Chassis number is required'],
        uppercase: true,
        trim: true,
        maxlength: 50,
      },
      odometerReading: {
        type: Number,
        required: [true, 'Odometer reading is required'],
        min: 0,
      },
    },
    transaction: {
      type: {
        type: String,
        enum: ['Sale', 'Purchase', 'Exchange'],
        required: [true, 'Transaction type is required'],
        index: true,
      },
      estimateAmount: {
        type: Number,
        min: 0,
        default: null,
      },
      agreedAmount: {
        type: Number,
        required: [true, 'Agreed amount is required'],
        min: 0,
      },
      amountReceived: {
        type: Number,
        required: [true, 'Amount received is required'],
        min: 0,
      },
      balanceAmount: {
        type: Number,
        required: true,
        min: 0,
      },
      paymentMode: {
        type: String,
        enum: ['Cash', 'UPI', 'Bank Transfer', 'Cheque/DD'],
        required: [true, 'Payment mode is required'],
      },
      referenceNumber: {
        type: String,
        trim: true,
        default: '',
        maxlength: 100,
      },
    },
    signatures: {
  sellerSignature: {
    type: mongoose.Schema.Types.Mixed,
    default: '',
  },

  buyerSignature: {
    type: mongoose.Schema.Types.Mixed,
    default: '',
  },

  authorizedSignature: {
    type: mongoose.Schema.Types.Mixed,
    default: '',
  },
},
  },
  {
    timestamps: true,
  }
);

receiptSchema.index({ 'seller.name': 'text', 'buyer.name': 'text', 'vehicle.registrationNumber': 'text', receiptNumber: 'text' });

module.exports = mongoose.model('Receipt', receiptSchema);
