"use client"

import { X, Ruler, Info } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { sizeChartFor } from "@/lib/categories"

interface SizeGuideProps {
  isOpen: boolean
  onClose: () => void
  /** Product category slug — picks the shirt / hoodie / jogger chart */
  category?: string
}

export function SizeGuide({ isOpen, onClose, category }: SizeGuideProps) {
  const chart = sizeChartFor(category)
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
          />
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-4 top-[10%] md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-[540px] max-h-[80vh] overflow-y-auto bg-background border border-border z-50"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Ruler className="h-4 w-4 text-[#262C66]" />
                <h2 className="text-sm font-medium text-foreground">{chart.title} Size Guide</h2>
              </div>
              <button onClick={onClose} className="h-7 w-7 border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Size Chart */}
            <div className="p-4 space-y-4">
              <p className="text-[10px] uppercase tracking-wider text-[#262C66] font-medium">Finished Garment Measurements (Inches)</p>
              <div className="border border-border overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[#262C66] dark:bg-[#E2BC4F]/20">
                      <th className="p-2.5 text-left text-[10px] uppercase tracking-wider text-[#FFFFFF] dark:text-[#E2BC4F] font-medium">Size</th>
                      {chart.columns.map((col) => (
                        <th key={col.key} className="p-2.5 text-center text-[10px] uppercase tracking-wider text-[#FFFFFF] dark:text-[#E2BC4F] font-medium">{col.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {chart.rows.map((row, i) => (
                      <tr key={row.size} className={i % 2 === 0 ? "bg-card/50" : ""}>
                        <td className="p-2.5 font-medium text-foreground">{row.size}</td>
                        {chart.columns.map((col) => (
                          <td key={col.key} className="p-2.5 text-center text-muted-foreground">{row[col.key]}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-3 bg-[#262C66]/5 border border-[#262C66]/20 space-y-1">
                <p className="text-[10px] font-medium text-foreground flex items-center gap-1.5"><Info className="h-3 w-3 text-[#262C66]" /> Note</p>
                <p className="text-[10px] text-muted-foreground">{chart.note}</p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
