import React, { useEffect, useState } from 'react';
import { animate, useMotionValue, useTransform, motion } from 'framer-motion';

interface AnimatedNumberProps {
  value: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
}

export function AnimatedNumber({ value, suffix = '', prefix = '', duration = 1 }: AnimatedNumberProps) {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => Math.round(latest));
  const [displayValue, setDisplayValue] = useState('0');

  useEffect(() => {
    const controls = animate(count, value, { duration, ease: "easeOut" });
    return controls.stop;
  }, [value, duration, count]);

  useEffect(() => {
    return rounded.on("change", (latest) => {
      setDisplayValue(latest.toString());
    });
  }, [rounded]);

  return (
    <motion.span>
      {prefix}{displayValue}{suffix}
    </motion.span>
  );
}
