// Words and flows for the 3D server on /adventure. Roles only: no real host, address or port.
/** What a visitor reads: what each part is, and why it matters. Roles only, never a real host, address or port. */
export const PARTS: Record<string, [what: string, why: string]> = {
  'Server racks': ['Physical machines mounted in a rack.', 'Everything in the lab ultimately runs on machines like these, so losing them is the biggest test of the layers above.'],
  'GPU machine': ['A workstation with a graphics card.', 'It runs the model jobs that would be too slow on ordinary servers.'],
  'Network gear': ['The switch and router that tie the machines together.', 'If the network is down, healthy machines still cannot reach each other.'],
  'Cluster nodes': ['The machines of the cluster, each able to run guests.', 'Spreading guests across nodes means one machine failing does not stop the lab.'],
  'Guest machines': ['Small virtual machines, each running one service.', 'Each is declared in code, so it can be patched or rebuilt the same way every time.'],
  'Databases': ['Where the lab keeps its records.', 'This is state that code cannot recreate, so it is backed up every night.'],
  'Object storage': ['Files and archives, kept as objects.', 'Backups and large files live here instead of on the machines that make them.'],
  'GPU worker': ['A machine that runs model jobs.', 'Heavy jobs run here at night, so daytime work stays fast.'],
  'Backups': ['Copies kept away from the main machines.', 'A copy on the same machine is not a backup. These survive the loss of one.'],
  'Server rack': ['A machine that runs lab services.', 'Services run on shared machines so one fix reaches all of them.'],
  'Edge': ['Where traffic enters the lab.', 'One controlled entrance is easier to protect than many.'],
  'Edge gateways': ['The front door: every visit to the lab enters here.', 'Nothing reaches an internal service without passing through.'],
  'Login service': ['Checks who you are before it lets you in.', 'One login in front of the web tools means one place to secure and to switch off.'],
  'Build runner': ['Builds and tests each change before it ships.', 'A change is proven on a machine that is not the one it will run on.'],
  'Build artifacts': ['Finished packages ready to release.', 'The same package that passed the tests is the one that ships.'],
  'Release gate': ['Only reviewed changes pass through.', 'A write to the lab waits for a person, so a mistake cannot ship on its own.'],
  'Monitoring': ['Watches every service and checks it is up.', 'The lab says when something breaks, before a person has to notice.'],
  'Metrics': ['The numbers that show how the lab is doing.', 'Trends such as a slow disk show up here before they become an outage.'],
  'Log archive': ['Every log line, kept for searching later.', 'When something fails, the logs say what happened and when.'],
  'Alert relay': ['Sends an alert when something needs a person.', 'Only real problems reach a phone, so an alert still means something.'],
  'Change log': ['A record of every change, with who asked and why.', 'You can always answer what changed and when something went wrong.'],
  'Change requests': ['One planned change, with its scope, risk and rollback.', 'Writing the risk and the way back down before the work starts makes big changes safer.'],
  'Review desk': ['Where a change is checked before it merges.', 'A second look catches mistakes the author cannot see.'],
};
const ALIAS: Record<string, string> = { 'Metrics store': 'Metrics', 'Build artifact': 'Build artifacts', 'Guest machine': 'Guest machines', 'Cluster node': 'Cluster nodes', 'Change request': 'Change requests', 'Edge gateway': 'Edge gateways', 'GPU machine': 'GPU machine', 'Server rack': 'Server rack' };
export const describe = (name: string) => PARTS[name] ?? PARTS[ALIAS[name] ?? ''] ?? PARTS[`${name}s`];

/** One flow through the server: a chapter. Stops name a layer id (hardware, platform, data, identity, delivery, observability, change). Roles only. */
export interface FlowStop { layer: string; says: string; why: string }
export interface Flow { id: string; title: string; blurb: string; study?: string; stops: FlowStop[] }
export const FLOWS: Flow[] = [
  { id: 'change', title: 'Change management', blurb: 'How one change travels from a request to running in the lab.', study: 'agent-merge-gate', stops: [
    { layer: 'change', says: 'A change is born with an ID, a scope, a risk and a way back.', why: 'Writing the way back down before the work starts makes big changes safer.' },
    { layer: 'delivery', says: 'It is built and tested on a runner, away from the machines it will run on.', why: 'A change is proven somewhere it cannot hurt anything.' },
    { layer: 'delivery', says: 'At the release gate, only a reviewed change passes. A write waits for a tap.', why: 'A mistake cannot ship on its own.' },
    { layer: 'platform', says: 'The new version rolls onto the guests, which are declared in code.', why: 'Every guest is rebuilt the same way, so nothing is hand-made.' },
    { layer: 'observability', says: 'Monitoring watches the change land.', why: 'If it goes wrong, the lab says so before a person has to notice.' },
    { layer: 'change', says: 'The change is closed with a record of what actually happened.', why: 'You can always answer what changed and when something went wrong.' },
  ] },
  { id: 'observability', title: 'Observability', blurb: 'How the lab notices a problem and tells a person. A disk slowing down is the example.', stops: [
    { layer: 'hardware', says: 'A machine starts to struggle, for example a slow disk.', why: 'Most outages start small, long before anything stops.' },
    { layer: 'platform', says: 'The guests on it slow down too.', why: 'Trouble in a lower layer shows up in every layer above it.' },
    { layer: 'observability', says: 'Metrics show the trend, and monitoring checks the service.', why: 'A trend is visible hours before a failure.' },
    { layer: 'observability', says: 'The alert relay sends one alert to a phone.', why: 'Only real problems reach a person, so an alert still means something.' },
    { layer: 'change', says: 'The fix is filed as a change request, with a risk and a way back.', why: 'The repair follows the same safe path as any other change.' },
  ] },
  { id: 'visit', title: 'A visit', blurb: 'What happens when a request from the internet reaches the lab.', study: 'authentik-on-aws-with-a-way-back', stops: [
    { layer: 'identity', says: 'A request arrives at the edge gateway, the one front door.', why: 'One controlled entrance is easier to protect than many.' },
    { layer: 'identity', says: 'The login service checks who you are before it lets you in.', why: 'One login in front of the web tools means one place to secure or switch off.' },
    { layer: 'platform', says: 'The service on a guest machine answers.', why: 'Services run on shared machines, so one fix reaches all of them.' },
    { layer: 'data', says: 'It reads its records from the database.', why: 'The records are the one layer that code cannot recreate.' },
  ] },
  { id: 'recovery', title: 'Backup and recovery', blurb: 'What keeps the lab alive when a rack is lost.', study: 'rack-loss-recovery', stops: [
    { layer: 'data', says: 'Records change all day.', why: 'This is the state that matters most.' },
    { layer: 'data', says: 'Copies go to the backup shelf, away from the main machines.', why: 'A copy on the same machine is not a backup.' },
    { layer: 'hardware', says: 'A rack is lost.', why: 'The biggest test of every layer above.' },
    { layer: 'platform', says: 'Guests are rebuilt from code on the machines that remain.', why: 'Because everything is declared, rebuilding is repeatable.' },
    { layer: 'data', says: 'The records are restored from the backups.', why: 'The lab comes back with its data, not just its machines.' },
  ] },
  { id: 'deploy', title: 'Deploy with a tap', blurb: 'Reads run free; writes wait for a person.', study: 'lab-runner-keyless-and-short-lived', stops: [
    { layer: 'delivery', says: 'A pipeline starts on a runner. A read runs free.', why: 'Checking things is safe, so it needs no approval.' },
    { layer: 'delivery', says: 'A write stops at the gate and waits for a tap.', why: 'A person decides every change to the lab.' },
    { layer: 'change', says: 'The tap is recorded against the change.', why: 'You can see who approved what.' },
    { layer: 'platform', says: 'The write is applied, with short-lived access that expires.', why: 'No standing key sits waiting to be stolen.' },
  ] },
];
export const LAYER_NAMES: Record<string, string> = { hardware: 'Hardware', platform: 'Platform', data: 'Data', identity: 'Identity and edge', delivery: 'Delivery', observability: 'Observability', change: 'Change' };
