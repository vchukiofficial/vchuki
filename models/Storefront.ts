import mongoose, { Schema } from "mongoose"

/**
 * One document (key "home") holding everything an admin can change about how the storefront is presented:
 * hero banners, which home sections show and in what order, category tiles, the editorial banner and the ticker.
 * Shape and defaults live in lib/storefront.ts; this schema just stores it.
 */
const StorefrontSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "home" },
    data: { type: Schema.Types.Mixed, default: {} },
    updatedBy: { type: String },
  },
  { timestamps: true, minimize: false },
)

export default mongoose.models.Storefront || mongoose.model("Storefront", StorefrontSchema)
