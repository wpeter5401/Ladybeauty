@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --background: #fff7fa;
  --foreground: #2b0e1f;
  --muted: #f3e4eb;
  --muted-foreground: #7a4a64;
  --popover: #fff7fa;
  --popover-foreground: #2b0e1f;
  --card: #ffffff;
  --card-foreground: #2b0e1f;
  --border: #e7c9d8;
  --input: #e7c9d8;
  --primary: #d85c8a;
  --primary-foreground: #ffffff;
  --secondary: #7e2e84;
  --secondary-foreground: #ffffff;
  --accent: #f7b0c6;
  --accent-foreground: #2b0e1f;
  --destructive: #e5484d;
  --destructive-foreground: #fff5f7;
  --ring: #d85c8a;
  --success: #2f8f6b;
  --radius: 12px;
  --luxury-spacing: 24px;
}

.dark {
  --background: #1a0a13;
  --foreground: #fcecf3;
  --muted: #2a1422;
  --muted-foreground: #c38aa5;
  --popover: #1a0a13;
  --popover-foreground: #fcecf3;
  --card: #1f0c18;
  --card-foreground: #fcecf3;
  --border: #3a1a2e;
  --input: #3a1a2e;
  --primary: #d85c8a;
  --primary-foreground: #ffffff;
  --secondary: #7e2e84;
  --secondary-foreground: #ffffff;
  --accent: #f7b0c6;
  --accent-foreground: #2b0e1f;
  --destructive: #b3263c;
  --destructive-foreground: #fff5f7;
  --ring: #d85c8a;
}

@layer base {
  * {
    @apply border-border;
  }

  body {
    @apply font-sans antialiased bg-background text-foreground;
    font-family: 'Inter', sans-serif;
  }

  h1, h2, h3, h4, h5, h6 {
    font-family: 'Playfair Display', serif;
  }
}

@layer components {
  .masonry-grid {
    column-count: 1;
    column-gap: 1.5rem;
    break-inside: avoid;
  }

  @media (min-width: 640px) {
    .masonry-grid {
      column-count: 2;
    }
  }

  @media (min-width: 1024px) {
    .masonry-grid {
      column-count: 3;
    }
  }

  .masonry-item {
    break-inside: avoid;
    margin-bottom: 1.5rem;
  }

  .luxury-shadow {
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  }

  .luxury-shadow-lg {
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.12);
  }

  .gradient-primary {
    background: linear-gradient(135deg, var(--primary), var(--accent));
  }

  .gradient-secondary {
    background: linear-gradient(135deg, var(--secondary), var(--primary));
  }

  .btn-luxury {
    @apply px-6 py-3 rounded-xl font-medium transition-all duration-300 transform hover:scale-105;
    border-radius: var(--radius);
  }

  .btn-primary {
    @apply btn-luxury bg-primary text-primary-foreground hover:opacity-90;
  }

  .btn-secondary {
    @apply btn-luxury bg-secondary text-secondary-foreground hover:opacity-90;
  }

  .btn-outline {
    @apply btn-luxury border-2 border-secondary text-secondary hover:bg-secondary hover:text-secondary-foreground;
  }

  .card-luxury {
    @apply bg-card rounded-xl overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-1;
    border-radius: var(--radius);
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  }

  .input-luxury {
    @apply px-4 py-3 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-colors;
    border-radius: var(--radius);
  }

  .mood-tag {
    @apply px-3 py-1 bg-accent bg-opacity-30 text-accent-foreground text-xs rounded-full font-medium;
  }

  .size-selector {
    @apply py-2 px-3 border border-border rounded-lg text-sm hover:border-secondary hover:text-secondary transition-all cursor-pointer;
  }

  .size-selector.active {
    @apply bg-secondary text-secondary-foreground border-secondary;
  }

  .color-swatch {
    @apply w-10 h-10 rounded-full border-2 border-gray-300 hover:border-gray-500 hover:scale-105 transition-transform cursor-pointer;
  }

  .color-swatch.active {
    @apply border-secondary scale-105 shadow-sm;
  }
}

@layer utilities {
  .text-display {
    font-family: 'Playfair Display', serif;
  }

  .text-body {
    font-family: 'Inter', sans-serif;
  }

  .spacing-luxury {
    padding: var(--luxury-spacing);
  }

  .gap-luxury {
    gap: var(--luxury-spacing);
  }

  .animate-fade-in {
    animation: fadeIn 0.5s ease-in-out;
  }

  .animate-slide-up {
    animation: slideUp 0.3s ease-out;
  }

  .animate-pulse-slow {
    animation: pulse 2s infinite;
  }

  .animate-hero-slide {
    animation: heroSlide 800ms cubic-bezier(0.16, 1, 0.3, 1);
  }
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes slideUp {
  from {
    transform: translateY(20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

@keyframes heroSlide {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Custom scrollbar */
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: var(--muted);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb {
  background: var(--primary);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: var(--secondary);
}

/* Masonry grid with CSS Grid for better control */
.masonry-css-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  grid-gap: 1.5rem;
  grid-auto-rows: masonry;
}

@supports not (grid-auto-rows: masonry) {
  .masonry-css-grid {
    display: block;
    columns: 3;
    column-gap: 1.5rem;
  }

  .masonry-css-grid > * {
    break-inside: avoid;
    margin-bottom: 1.5rem;
  }
}

@media (max-width: 1024px) {
  .masonry-css-grid {
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    columns: 2;
  }
}

@media (max-width: 640px) {
  .masonry-css-grid {
    grid-template-columns: repeat(2, 1fr) !important;
    columns: 2 !important;
    width: 100% !important;
  }
  @media (max-width: 400px) {
    .masonry-css-grid {
      grid-template-columns: 1fr !important;
      columns: 1 !important;
    }
  }
  .masonry-item {
    width: 100% !important;
    margin-bottom: 1.5rem;
  }
  .masonry-css-grid img {
    width: 100% !important;
    height: auto !important;
    object-fit: cover;
    border-radius: 1rem;
  }
}
