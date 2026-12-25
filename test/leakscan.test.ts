import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { main, PNG_SIG, scan } from './leakscan.ts';

let dir: string;
beforeAll(() => { dir = mkdtempSync(join(tmpdir(), 'scan-')); });
afterAll(() => rmSync(dir, { recursive: true, force: true }));

// The scanner reads no CRC, so the fixtures leave it zero.
function chunk(kind: string, body: Buffer): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length);
  head.write(kind, 4, 'latin1');
  return Buffer.concat([head, body, Buffer.alloc(4)]);
}
const png = (...extra: Buffer[]) => Buffer.concat([PNG_SIG, chunk('IHDR', Buffer.alloc(13)), ...extra, chunk('IEND', Buffer.alloc(0))]);
const text = (s: string) => chunk('tEXt', Buffer.from(`Comment\0${s}`, 'latin1'));
const zipped = (s: string) => chunk('zTXt', Buffer.concat([Buffer.from('Comment\0\0', 'latin1'), deflateSync(s)]));
const international = (s: string) => chunk('iTXt', Buffer.concat([Buffer.from('Comment\0\x01\0en\0\0', 'latin1'), deflateSync(s)]));

function glb(json: unknown, bin = Buffer.alloc(0)): Buffer {
  const part = (kind: string, body: Buffer) => {
    const head = Buffer.alloc(8);
    head.writeUInt32LE(body.length);
    head.write(kind, 4, 'latin1');
    return Buffer.concat([head, body]);
  };
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 'latin1');
  header.writeUInt32LE(2, 4);
  return Buffer.concat([header, part('JSON', Buffer.from(JSON.stringify(json))), part('BIN\0', bin)]);
}

let n = 0;
function hitsIn(name: string, data: Buffer | string): string[] {
  const at = join(dir, String(n++));
  mkdirSync(at);
  writeFileSync(join(at, name), data);
  return scan([at]).hits.map((h) => h.slice(0, h.indexOf(' in ')));
}

describe('leakscan', () => {
  // Documentation-range and invented values: none names a real lab host.
  test.each([
    ['192.0.2.7', 'an IP address'],
    ['fd00:1234::1', 'an IP address'],
    ['pve-9', 'a Proxmox node name'],
    ['box.example.ts.net', 'a tailnet name'],
    ['CT 999', 'a VMID'],
    ['vmid_999', 'a VMID'],
    ['host:8443', 'a port'],
    ['ssh_port', 'a port'],
    ['sshPort', 'a port'],
    ['vmids', 'a VMID'],
    ['hostVmid', 'a VMID'],
    ['VMs 999', 'a VMID'],
    ['ctid=999', 'a VMID'],
    ['VM ID 999', 'a VMID'],
    ['pct 999', 'a VMID'],
    ['port9999', 'a port'],
    ['2001:db8::1', 'an IP address'],
    ['fc00:1::2', 'an IP address'],
    ['secret.pdlab.dev', 'an unpublished hostname'],
    ['box.internal', 'an unpublished hostname'],
  ])('finds %s', (value, kind) => {
    expect(hitsIn('a.png', png(text(value)))).toContain(kind);
  });

  test('passes published hosts and plain labels', () => {
    expect(hitsIn('a.json', JSON.stringify({ label: 'Identity and edge support export', url: 'https://www.pdlab.dev/', count: 2 }))).toEqual([]);
  });

  test('reads compressed PNG text', () => {
    expect(hitsIn('a.png', png(zipped('192.0.2.7')))).toEqual(['an IP address']);
    expect(hitsIn('b.png', png(international('192.0.2.7')))).toEqual(['an IP address']);
  });

  test('reads glTF JSON, binary runs and embedded textures', () => {
    expect(hitsIn('a.glb', glb({ nodes: [{ extras: { vmid: 1 } }] }))).toEqual(['a VMID']);
    expect(hitsIn('b.glb', glb({}, Buffer.from('\0\0pve9\0\0')))).toEqual(['a Proxmox node name']);
    expect(hitsIn('c.glb', glb({}, png(zipped('192.0.2.7'))))).toEqual(['an IP address']);
  });

  test('reads a colour profile and an inline data URI', () => {
    const profile = chunk('iCCP', Buffer.concat([Buffer.from('icc\0\0', 'latin1'), deflateSync('192.0.2.7')]));
    expect(hitsIn('a.png', png(profile))).toEqual(['an IP address']);
    const uri = `data:image/png;base64,${png(zipped('192.0.2.7')).toString('base64')}`;
    expect(hitsIn('a.glb', glb({ images: [{ uri }] }))).toEqual(['an IP address']);
  });

  test('reads file names', () => {
    expect(hitsIn('pve9.png', png())).toEqual(['a Proxmox node name']);
  });

  test('fails on zero files, an unknown type, a cut file and a missing path', () => {
    const empty = join(dir, 'empty');
    mkdirSync(empty);
    expect(main([empty])).toBe(1);
    expect(main([join(dir, 'missing')])).toBe(1);
    for (const [name, data] of [['a.webp', Buffer.from('RIFF')], ['b.png', png().subarray(0, 20)]] as const) {
      writeFileSync(join(dir, name), data);
      expect(main([join(dir, name)])).toBe(1);
    }
  });
});
