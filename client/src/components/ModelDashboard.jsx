import React from 'react'

const ARCHITECTURE_INFO = {
  mobilenetv2: {
    name: 'MobileNetV2',
    desc: 'Lightweight convolutional network optimized for fast on-device inference without sacrificing accuracy.',
    params: '2.4M trainable',
    role: 'Active model',
    active: true,
  },
  densenet121: {
    name: 'DenseNet121',
    desc: 'Dense skip connections — each layer receives features from all previous layers.',
    params: '8M parameters',
    role: 'Experimented',
  },
  efficientnetb0: {
    name: 'EfficientNetB0',
    desc: 'Compound scaling balances network depth, width, and resolution.',
    params: '5.3M parameters',
    role: 'Experimented',
  },
}

export default function ModelDashboard({ modelInfo }) {
  const arch = modelInfo?.model_architecture
  const active = ARCHITECTURE_INFO[arch]?.name ?? 'MobileNetV2'

  return (
    <section id="model" className="py-16 px-4 bg-slate-900/50 border-y border-slate-800">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-3xl font-bold text-white mb-2">The Model</h2>
        <p className="text-slate-400 mb-10 max-w-2xl">
          MedInsight uses transfer learning on ImageNet-pretrained convolutional networks,
          fine-tuned for chest X-ray classification.
        </p>

        {/* Active model card */}
        <div className="card mb-10">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="text-slate-500 text-sm">Active model</span>
              <h3 className="text-xl font-bold text-white mt-1">{active}</h3>
              <p className="text-slate-400 text-sm mt-1 max-w-md">
                {ARCHITECTURE_INFO[arch]?.desc ??
                  'Lightweight convolutional network optimized for fast inference.'}
              </p>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500">Classes</div>
              <div className="flex flex-wrap gap-1 mt-1 justify-end">
                {(modelInfo?.classes ?? ['COVID', 'Normal', 'Viral_Pneumonia']).map(cls => (
                  <span key={cls} className="text-xs bg-slate-800 text-slate-300 rounded px-2 py-0.5">
                    {cls.replace('_', ' ')}
                  </span>
                ))}
              </div>
              <div className="text-xs text-slate-500 mt-2">
                Input: {modelInfo?.input_size?.join('×') ?? '224×224'} px
              </div>
            </div>
          </div>
        </div>

        {/* Architecture table */}
        <h3 className="text-xl font-semibold text-white mb-4">Architectures Explored</h3>
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-800/60 text-left">
                <th className="px-4 py-3 text-slate-300">Architecture</th>
                <th className="px-4 py-3 text-slate-300">Description</th>
                <th className="px-4 py-3 text-slate-300">Parameters</th>
                <th className="px-4 py-3 text-slate-300">Role</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(ARCHITECTURE_INFO).map(([key, info]) => (
                <tr key={key}
                    className={`border-t border-slate-800 ${info.active ? 'bg-blue-900/20' : ''}`}>
                  <td className="px-4 py-3 font-mono text-blue-300">
                    {info.name}
                    {info.active && (
                      <span className="ml-2 text-xs bg-blue-800 text-blue-200 rounded px-1">active</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-400 max-w-xs">{info.desc}</td>
                  <td className="px-4 py-3 text-slate-400 font-mono text-xs">{info.params}</td>
                  <td className="px-4 py-3 text-slate-400">{info.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
