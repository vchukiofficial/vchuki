import mongoose, { Schema, Document } from 'mongoose'

export interface IComboOffer extends Document {
  title: string
  description: string
  discount: number
  originalPrice: number
  sellingPrice: number
  categories: string[]
  sizeGroup: 'S/M/L' | 'XL/XXL' | 'all'
  minQty: number
  isActive: boolean
  validFrom: Date
  validTo: Date
  /** How the offer looks on the app's Deals screen (all optional — sensible fallbacks apply). */
  dealHeadline?: string
  dealSubtitle?: string
  dealImage?: string
  dealProductSlugs?: string[]
}

const ComboOfferSchema: Schema = new Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  discount: { type: Number, required: true },
  originalPrice: { type: Number, default: 0 },
  sellingPrice: { type: Number, default: 0 },
  categories: [{ type: String, required: true }],
  sizeGroup: { type: String, enum: ['S/M/L', 'XL/XXL', 'all'], default: 'all' },
  minQty: { type: Number, default: 2 },
  isActive: { type: Boolean, default: true },
  validFrom: { type: Date, default: Date.now },
  validTo: { type: Date, required: true },
  dealHeadline: { type: String, default: '' },
  dealSubtitle: { type: String, default: '' },
  dealImage: { type: String, default: '' },
  dealProductSlugs: { type: [String], default: [] },
}, { timestamps: true })

export default mongoose.models.ComboOffer || mongoose.model<IComboOffer>('ComboOffer', ComboOfferSchema)
