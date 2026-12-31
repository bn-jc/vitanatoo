"use client";
import React from "react";
import { motion } from "framer-motion";
import { Disc } from "./Disc";

/** A record that plays once as the guest gets to it, and slows to a stop: nothing here loops. */
export function SpinningDisc({ style, ...disc }: React.ComponentProps<typeof Disc>) {
  return (
    <motion.div data-testid="spinning" style={style} initial={{ rotate: 0 }} whileInView={{ rotate: 1080 }} viewport={{ once: true }} transition={{ duration: 9, ease: [0.15, 0.55, 0.3, 1] }}>
      <Disc {...disc} style={{ width: "100%" }} />
    </motion.div>
  );
}
