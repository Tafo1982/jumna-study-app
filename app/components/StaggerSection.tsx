"use client";

import { motion } from "framer-motion";

const staggerItem = {
  hidden: { opacity: 0, y: 6 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.06,
      duration: 0.3,
      ease: [0.25, 0.46, 0.45, 0.94] as [number, number, number, number],
    },
  }),
};

type Props = {
  index: number;
  children: React.ReactNode;
  className?: string;
};

/**
 * Wraps content in a motion.div that fades in and slides up with a small delay.
 * Use different index values for sibling sections to get a stagger effect on page load.
 */
export function StaggerSection({ index, children, className }: Props) {
  return (
    <motion.div
      custom={index}
      initial="hidden"
      animate="visible"
      variants={staggerItem}
      className={className}
    >
      {children}
    </motion.div>
  );
}
