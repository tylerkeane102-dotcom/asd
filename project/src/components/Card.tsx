import React, { HTMLAttributes } from 'react';
import { motion } from 'framer-motion';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  hover?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  hover = false,
  className = '',
  ...props
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-secondary rounded-lg p-6 shadow-md border border-[#3730A3]/10 ${
        hover ? 'hover:border-accent-purple/30 transition-all duration-200' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
};
