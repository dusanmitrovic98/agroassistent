import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ToolIndicator = () => {
  const { executingTool, t } = useApp();

  return (
    <AnimatePresence>
      {executingTool && (
        <motion.div 
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 50, opacity: 0 }}
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-[#2d3a1d] text-white px-4 py-2 rounded-full shadow-2xl border border-green-500/30 flex items-center gap-3 text-sm font-medium"
        >
          <Loader2 size={16} className="animate-spin text-green-400" />
          <span>{t('executingTool')}: <span className="text-green-400 font-bold">{t(`tool_${executingTool}`)}</span>...</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
