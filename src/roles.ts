import type { Accent } from './content-core.ts';

/** One job role Pedro applies for. The role page lists these studies, in this order. The case study thread owns the study lists; the theme owns the rest. */
export interface Role {
  slug: string;
  letter: 'A' | 'B' | 'C';
  name: string;
  short: string;
  line: string;
  accent: Accent;
  studies: string[];
}

export const ROLES: Role[] = [
  {
    slug: 'data-platform',
    letter: 'A',
    name: 'Data platform and AI engineering',
    short: 'Data platform',
    line: 'A lab that rebuilds from code, with logs, metrics and a change feed I can query, and every number read and dated.',
    accent: 'blue',
    studies: ['rack-loss-recovery', 'local-llm-tool-routing', 'lab-mcp', 'agent-merge-gate'],
  },
  {
    slug: 'ai-automation',
    letter: 'B',
    name: 'AI automation and full stack',
    short: 'AI automation',
    line: 'AI agents that work through gated tools, and the gateway, alerts and site built around them.',
    accent: 'red',
    studies: ['finance-agent', 'media-assistant', 'how-this-site-is-built', 'toonish-ui-design-system'],
  },
  {
    slug: 'business-operations',
    letter: 'C',
    name: 'AI business operations',
    short: 'Business operations',
    line: 'Change IDs, approval gates and a work queue for a team of AI agents, with the gaps counted.',
    accent: 'violet',
    studies: ['ai-adoption-playbook', 'media-assistant-discovery-to-demo', 'fleet-patching', 'sql-reporting-sample'],
  },
];
