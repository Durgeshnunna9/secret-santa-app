import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

const MotionLink = motion.create(Link)

export default function BackToDashboard({ to = '/dashboard', label = 'Back to Dashboard' }) {
  return (
    <MotionLink
      to={to}
      className="back-home-pill"
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      whileHover={{ y: -1.5, scale: 1.02 }}
      whileTap={{ scale: 0.96, y: 0 }}
      transition={{ type: 'spring', stiffness: 450, damping: 26 }}
    >
      <motion.span
        className="back-home-arrow"
        aria-hidden="true"
        variants={{
          rest: { x: 0 },
          hover: { x: -3 },
        }}
        initial="rest"
        whileHover="hover"
        transition={{ type: 'spring', stiffness: 500, damping: 22 }}
      >
        ←
      </motion.span>
      <span>{label}</span>
    </MotionLink>
  )
}