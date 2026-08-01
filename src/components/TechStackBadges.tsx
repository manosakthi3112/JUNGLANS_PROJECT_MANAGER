import React from 'react';

interface TechStackBadgesProps {
  techStack: string[];
}

const techColors: Record<string, string> = {
  'React': 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  'Vue.js': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  'Angular': 'bg-red-500/10 text-red-400 border-red-500/20',
  'Svelte': 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  'Next.js': 'bg-zinc-500/10 text-zinc-300 border-zinc-500/20',
  'Nuxt.js': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  'TypeScript': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  'JavaScript': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  'Python': 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  'Java': 'bg-red-500/10 text-red-400 border-red-500/20',
  'Tailwind CSS': 'bg-teal-500/10 text-teal-400 border-teal-500/20',
  'Bootstrap': 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  'Node.js': 'bg-green-500/10 text-green-400 border-green-500/20',
  'WordPress': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  'Vercel': 'bg-zinc-500/10 text-zinc-300 border-zinc-500/20',
  'Netlify': 'bg-teal-500/10 text-teal-400 border-teal-500/20',
  'Cloudflare': 'bg-orange-500/10 text-orange-400 border-orange-500/20',
};

const defaultColor = 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';

export default function TechStackBadges({ techStack }: TechStackBadgesProps) {
  if (techStack.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {techStack.map((tech) => (
        <span
          key={tech}
          className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium border transition-all duration-200 hover:scale-105 ${
            techColors[tech] || defaultColor
          }`}
        >
          {tech}
        </span>
      ))}
    </div>
  );
}
