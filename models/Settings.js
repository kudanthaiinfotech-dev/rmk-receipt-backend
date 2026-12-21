const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    businessName: {
      type: String,
      trim: true,
      default: 'RMK Cars and Bikes',
      maxlength: 120,
    },
    ownerName: {
      type: String,
      trim: true,
      default: 'Prop R Krishnaprabhu MBA',
      maxlength: 120,
    },
    tagline: {
      type: String,
      trim: true,
      default: 'Pre-Owned Cars & Two-Wheelers | Buy • Sell • Exchange',
      maxlength: 200,
    },
    address: {
      type: String,
      trim: true,
      default: 'Kumbakonam, Tamil Nadu',
      maxlength: 250,
    },
    phone: {
      type: String,
      trim: true,
      default: '+91 88076 71489',
      maxlength: 40,
    },
    email: {
      type: String,
      trim: true,
      default: 'rmkcarsandbikes@gmail.com',
      maxlength: 120,
    },
    website: {
      type: String,
      trim: true,
      default: 'rmkcarsandbikes.in',
      maxlength: 120,
    },
    instagram: {
      type: String,
      trim: true,
      default: '@rmkcarsandbikes',
      maxlength: 80,
    },
    youtube: {
      type: String,
      trim: true,
      default: 'RMK Cars and Bikes',
      maxlength: 120,
    },
    receiptTitle: {
      type: String,
      trim: true,
      default: 'VEHICLE BUYING & SELLING RECEIPT',
      maxlength: 120,
    },
    declarationText: {
      type: String,
      trim: true,
      default:
        'I/We hereby declare that the above vehicle is free from all encumbrances, legal dues, finance, and theft. All the details provided above are true to the best of my/our knowledge. This receipt is issued as a proof of transaction between the buyer and seller.',
      maxlength: 1000,
    },
    footerText: {
      type: String,
      trim: true,
      default: 'Thank you for choosing RMK Cars and Bikes',
      maxlength: 200,
    },
    logoUrl: {
      type: String,
      default: '',
    },
    signatureUrl: {
      type: String,
      default: '',
    },
    signaturePublicId: {
  type: String,
  default: '',
},
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
