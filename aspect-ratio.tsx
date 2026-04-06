/* Custom styles for Sheep Eating Grass Game */

/* Smooth animations */
@keyframes float {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-10px);
  }
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.05);
  }
}

@keyframes bounce {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-5px);
  }
}

/* Canvas styling */
canvas {
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

/* Button hover effects */
button {
  transition: all 0.2s ease;
}

button:active {
  transform: scale(0.95);
}

/* Responsive canvas container */
@media (max-width: 840px) {
  canvas {
    max-width: 100vw !important;
    max-height: 60vh !important;
  }
}

/* Custom scrollbar */
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: #dcfce7;
}

::-webkit-scrollbar-thumb {
  background: #22c55e;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #16a34a;
}

/* Selection color */
::selection {
  background: #86efac;
  color: #166534;
}
