import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';
import React, { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  noPadding?: boolean;
  key?: any;
}

export function Card({ children, className, onClick, noPadding, ...props }: CardProps) {
  return (
    <motion.div
      whileTap={onClick ? { scale: 0.98 } : undefined}
      onClick={onClick}
      className={cn(
        "ai-surface rounded-[24px] overflow-hidden transition-all duration-300",
        !noPadding && "p-6",
        onClick && "cursor-pointer active:bg-[#444746]/30",
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  className?: string;
  disabled?: boolean;
  fullWidth?: boolean;
}

export function Button({ 
  children, 
  onClick, 
  variant = 'primary', 
  className, 
  disabled,
  fullWidth 
}: ButtonProps) {
  const variants = {
    primary: "bg-[#A8C7FA] text-[#000000] hover:bg-[#96b8f3]",
    secondary: "bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 dark:bg-[#282A2C] dark:hover:bg-[#383A3C] dark:text-[#E3E3E3] dark:border-[#444746]",
    outline: "border-2 border-[#A8C7FA] text-[#A8C7FA] hover:bg-[#A8C7FA]/10",
    danger: "bg-[#FF3B30] text-white hover:bg-[#e0352a]"
  };

  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "h-[50px] px-6 rounded-[16px] font-semibold text-[17px] transition-all flex items-center justify-center gap-2",
        variants[variant],
        fullWidth && "w-full",
        disabled && "opacity-50 grayscale cursor-not-allowed",
        className
      )}
    >
      {children}
    </motion.button>
  );
}

export function Section({ title, children, className, action }: { title?: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between px-1">
        {title && (
          <h2 className="text-[20px] font-bold tracking-tight">{title}</h2>
        )}
        {action && action}
      </div>
      <div className="space-y-4">
        {children}
      </div>
    </div>
  );
}

interface EmptyStateProps {
  icon: React.ElementType;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="py-16 px-6 text-center flex flex-col items-center justify-center"
    >
      <div className="w-24 h-24 bg-slate-100 dark:bg-[#282A2C] rounded-full flex items-center justify-center mb-6 relative border border-slate-200 dark:border-[#444746]">
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 bg-[#A8C7FA]/5 rounded-full"
        />
        <Icon size={40} className="text-slate-500 dark:text-[#C4C7C5] relative z-10" />
      </div>
      <h3 className="text-[20px] font-bold text-slate-800 dark:text-[#E3E3E3] mb-2">{title}</h3>
      <p className="text-slate-500 dark:text-[#C4C7C5] text-[15px] leading-relaxed max-w-[260px] mx-auto mb-8">
        {description}
      </p>
      {action && action}
    </motion.div>
  );
}
