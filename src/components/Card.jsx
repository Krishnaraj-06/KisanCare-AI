import React from 'react'
import './Card.css'

const Card = ({ 
  children, 
  className = '', 
  hover = false,
  gradient = false,
  ...props 
}) => {
  return (
    <div
      className={`card ${hover ? 'card-hover' : ''} ${gradient ? 'card-gradient' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}

export default Card
