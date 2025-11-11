"use client";

import React from "react";
import { motion } from "framer-motion";

type Props = {
  title: string;
  value: string;
  icon?: React.ReactNode;
  color?: string;
};

export default function StatCard({ title, value, icon }: Props) {
  return (
    <motion.div
      whileHover={{ scale: 1.03 }}
      className="bg-white p-5 flex items-center justify-between border border-gray-900"
    >
      <div>
        <h3 className="text-xs uppercase tracking-wider text-gray-600">
          {title}
        </h3>
        <p className="text-2xl font-bold mt-1 text-gray-900">{value}</p>
      </div>
      <div className="p-3 border border-gray-900 text-gray-900 bg-gray-50">
        {icon}
      </div>
    </motion.div>
  );
}
