import React from 'react'

export default function Hero() {
  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center
                        px-4 pt-24 pb-16 overflow-hidden">
      {/* Subtle background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-800/10 rounded-full blur-3xl" />
        <div className="absolute top-1/3 -right-20 w-80 h-80 bg-teal-800/10 rounded-full blur-3xl" />
        <div className="absolute bottom-10 left-1/4 w-72 h-72 bg-indigo-800/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 text-center max-w-3xl mx-auto">
        {/* Headline */}
        <h1 className="text-5xl md:text-6xl font-extrabold text-white leading-tight tracking-tight mb-4">
          Med<span className="gradient-text">Insight</span>
        </h1>

        <p className="text-lg md:text-xl text-blue-100/90 font-light tracking-wide mb-8">
          Intelligent Chest X-Ray Analysis
        </p>

        {/* Summary */}
        <p className="text-slate-400 text-base md:text-lg leading-relaxed mb-10 max-w-2xl mx-auto">
          MedInsight is a deep learning web application that analyzes chest X-ray images
          and classifies them as COVID-19, Normal, or Viral Pneumonia. Upload an image
          and the AI model returns a prediction with class-wise probabilities in seconds.
        </p>

        {/* Stats */}
        <div className="flex flex-wrap justify-center gap-6 mb-12">
          {[
            { label: 'Dataset images', value: '15,153' },
            { label: 'Classes', value: '3' },
            { label: 'Input resolution', value: '224px' },
            { label: 'Response time', value: '~5s' },
          ].map(({ label, value }) => (
            <div key={label} className="card text-center min-w-[120px] py-4">
              <div className="text-2xl font-bold gradient-text">{value}</div>
              <div className="text-slate-500 text-xs mt-1">{label}</div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <a href="#analyze" className="btn-primary text-lg inline-block">
          Analyze an X-Ray
          <span className="ml-1">→</span>
        </a>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
        <svg className="w-6 h-6 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </section>
  )
}
