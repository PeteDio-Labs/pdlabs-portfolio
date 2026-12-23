// Words for the brain tour on /adventure. Roles only: no real host, address or port.

export interface Part {
  id: string;
  /** The brain region. */
  name: string;
  /** What that region does here, in plain words. */
  role: string;
  body: string;
  /** The part of the server it runs on. */
  runs: string;
  /** Two short lines for the label on the model. */
  tag: [string, string?];
  skill: string;
  colour: string;
  /** Slug of the case study that shows it, when one exists. */
  study?: string;
}

/** The tour in order. Each region of the brain runs one part of the server. */
export const PARTS: Part[] = [
  { id: 'prefrontal', name: 'Prefrontal', role: 'The planner', body: 'Decides what work happens next and hands it out.', runs: 'Cloud planner', tag: ['Cloud', 'planner'], skill: 'AI agent orchestration', colour: '#e0834a', study: 'role-based-threads' },
  { id: 'cortex', name: 'Cortex', role: 'The thinking power', body: 'Graphics cards that run the AI models.', runs: 'GPU node, RTX 3060 Ti and GTX 1660 Super', tag: ['GPU node', 'RTX 3060 Ti\nGTX 1660 Super'], skill: 'GPU infrastructure', colour: '#6fa6dc', study: 'local-llm' },
  { id: 'thalamus', name: 'Thalamus', role: 'The AI front desk', body: 'Takes requests to AI models, then routes, prices and records them.', runs: 'AI front desk', tag: ['AI front desk'], skill: 'AI gateway and usage tracking', colour: '#e9eeee', study: 'thalamus-model-gateway' },
  { id: 'hippocampus', name: 'Hippocampus', role: 'The memory', body: 'Keeps a journal of what the lab did and learned.', runs: 'Memory and journal', tag: ['Memory and journal'], skill: 'Knowledge and memory systems', colour: '#dca994' },
  { id: 'callosum', name: 'Callosum', role: 'The project desk', body: 'Joins the planner to the workers and tracks every job.', runs: 'Work queue', tag: ['Work queue'], skill: 'Project tracking automation', colour: '#e8c468', study: 'plane-desk-outbox' },
  { id: 'cerebellum', name: 'Cerebellum', role: 'The steady hands', body: 'Careful hands-on work on the machines themselves.', runs: 'Operator node', tag: ['Operator node'], skill: 'Hands-on host operations', colour: '#86c49b' },
  { id: 'occipital', name: 'Occipital', role: 'The eyes', body: 'The part that sees. It takes the 3D drawing work.', runs: '3D node, RTX 5070 Ti', tag: ['3D node', 'RTX 5070 Ti'], skill: '3D modelling pipeline', colour: '#a99ad0' },
];
