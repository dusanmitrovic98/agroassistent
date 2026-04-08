import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Info, CheckCircle, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/utils';
import { Notification } from '../types';

const NotificationItem = ({ notification, onRemove }: { notification: Notification, onRemove: (id: string) => void }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onRemove(notification.id);
    }, notification.duration || 5000);
    return () => clearTimeout(timer);
  }, [notification, onRemove]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 20, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 20, scale: 0.95 }}
      className={cn(
        "pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border min-w-[300px] max-w-md",
        notification.type === 'error' ? "bg-red-50 border-red-200 text-red-800" :
        notification.type === 'success' ? "bg-green-50 border-green-200 text-green-800" :
        "bg-blue-50 border-blue-200 text-blue-800"
      )}
    >
      {notification.type === 'error' && <AlertCircle size={20} className="shrink-0" />}
      {notification.type === 'success' && <CheckCircle size={20} className="shrink-0" />}
      {notification.type === 'info' && <Info size={20} className="shrink-0" />}
      
      <p className="text-sm font-medium flex-1">{notification.message}</p>
      
      <button
        onClick={() => onRemove(notification.id)}
        className="p-1 hover:bg-black/5 rounded-full transition-colors"
      >
        <X size={16} />
      </button>
    </motion.div>
  );
};

export const NotificationContainer = () => {
  const { notifications, removeNotification } = useApp();

  return (
    <div className="fixed top-4 right-4 z-[2000] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence mode="popLayout">
        {notifications.map((notification) => (
          <NotificationItem 
            key={notification.id} 
            notification={notification} 
            onRemove={removeNotification} 
          />
        ))}
      </AnimatePresence>
    </div>
  );
};
