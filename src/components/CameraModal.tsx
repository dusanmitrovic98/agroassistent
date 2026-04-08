import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Camera } from 'lucide-react';

interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: () => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export const CameraModal = ({
  isOpen,
  onClose,
  onCapture,
  videoRef,
  canvasRef
}: CameraModalProps) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center p-4"
        >
          <div className="relative w-full max-w-2xl aspect-video bg-gray-900 rounded-2xl overflow-hidden shadow-2xl">
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className="w-full h-full object-cover"
            />
            <canvas ref={canvasRef} className="hidden" />
            
            <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-6">
              <button 
                onClick={onClose}
                className="p-4 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-red-500 transition-colors"
              >
                <X size={24} />
              </button>
              <button 
                onClick={onCapture}
                className="p-4 bg-white rounded-full text-[#2d3a1d] hover:scale-110 transition-transform shadow-xl"
              >
                <Camera size={32} />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
