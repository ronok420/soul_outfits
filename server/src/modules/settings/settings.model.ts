import { Schema, model } from 'mongoose';

const settingsSchema = new Schema(
  {
    key: { type: String, default: 'main', unique: true },
    deliveryCharges: { insideDhaka: { type: Number, default: 70 }, outsideDhaka: { type: Number, default: 130 } },
    freeDeliveryThreshold: { type: Number, default: null },
    sizes: { type: [String], default: ['M', 'L', 'XL'] }, // sizes offered storewide (XXL not available)
    heroSlides: [{ _id: false, image: String, headline: String, subline: String, link: String }],
    announcementBar: { type: String, default: 'Cash on Delivery all over Bangladesh' },
    storePhone: { type: String, default: '' },
    whatsappNumber: { type: String, default: '' },
    facebookUrl: { type: String, default: '' },
    messengerUrl: { type: String, default: '' },
    address: { type: String, default: '' },
    sizeChart: {
      type: [{ _id: false, size: String, chest: String, length: String, shoulder: String, sleeve: String }],
      default: [
        { size: 'M', chest: '40', length: '27', shoulder: '17.5', sleeve: '24' },
        { size: 'L', chest: '42', length: '28', shoulder: '18.5', sleeve: '25' },
        { size: 'XL', chest: '44', length: '29', shoulder: '19.5', sleeve: '25.5' },
      ],
    },
    // Fit Finder: first rule where height <= maxHeightCm AND weight <= maxWeightKg wins
    fitFinderRules: {
      type: [{ _id: false, maxHeightCm: Number, maxWeightKg: Number, size: String }],
      default: [
        { maxHeightCm: 168, maxWeightKg: 65, size: 'M' },
        { maxHeightCm: 175, maxWeightKg: 78, size: 'L' },
        { maxHeightCm: 300, maxWeightKg: 400, size: 'XL' },
      ],
    },
  },
  { timestamps: true },
);
export const Settings = model('Settings', settingsSchema);
