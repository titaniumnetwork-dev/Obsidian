import mmap, struct, sys, os
from pathlib import Path
from Crypto.Cipher import AES
import zstandard as zstd

KEYS = {
    "steam": "f8370f24ca4e844c6eebf8b860195b6d7226b07d201f40319cbc111d96e1c131",
    "jast": "e7e8a5f99baf7c73ae6bdf3d8c90262ff25025a12db539f9cfd6e8e57975b798",
}

class Npk:
    def __init__(self, path, key_hex):
        self.path = path
        self.f = open(path, 'rb')
        self.mm = mmap.mmap(self.f.fileno(), 0, access=mmap.ACCESS_READ)
        h = self.mm[:0x20]
        assert h[:4] == b'NPK3', h[:4]
        self.iv = h[8:24]
        self.count = struct.unpack_from('<i', h, 0x18)[0]
        self.index_size = struct.unpack_from('<I', h, 0x1C)[0]
        self.key = bytes.fromhex(key_hex)
        dec = AES.new(self.key, AES.MODE_CBC, self.iv).decrypt(self.mm[0x20:0x20+self.index_size])
        self.entries = self._parse(dec)
        self.dctx = zstd.ZstdDecompressor()

    def _parse(self, buf):
        out = []
        p = 0
        for _ in range(self.count):
            solid = buf[p]; p += 1
            nl = struct.unpack_from('<H', buf, p)[0]; p += 2
            name = buf[p:p+nl].decode('utf-8', 'replace'); p += nl
            unpacked = struct.unpack_from('<I', buf, p)[0]; p += 4
            p += 0x20
            nseg = struct.unpack_from('<i', buf, p)[0]; p += 4
            segs = []
            for _ in range(nseg):
                off, aligned, size, useg = struct.unpack_from('<qIII', buf, p); p += 20
                segs.append((off, aligned, size, useg))
            out.append(dict(name=name, unpacked=unpacked, segs=segs))
        assert p <= len(buf), (p, len(buf))
        return out

    def read_entry(self, e):
        parts = []
        for (off, aligned, size, useg) in e['segs']:
            blob = self.mm[off:off+aligned]
            dec = AES.new(self.key, AES.MODE_CBC, self.iv).decrypt(blob)
            if size < useg:
                parts.append(self.dctx.decompress(dec[:size], max_output_size=useg)[:useg])
            else:
                parts.append(dec[:useg])
        return b''.join(parts)

    def extract(self, dest):
        dest = Path(dest)
        for e in self.entries:
            name = e['name'].replace('\\', '/').lstrip('/')
            p = dest / name
            p.parent.mkdir(parents=True, exist_ok=True)
            data = self.read_entry(e)
            p.write_bytes(data)
        return len(self.entries)

if __name__ == '__main__':
    src = sys.argv[1]; out = sys.argv[2]
    n = Npk(src, KEYS['steam'])
    print(src, 'entries', len(n.entries), 'index', n.index_size)
    for e in n.entries[:8]:
        print(' ', e['name'], e['unpacked'], 'segs', [(s[1], s[2], s[3]) for s in e['segs']][:2])
    cnt = n.extract(out)
    print('extracted', cnt, '->', out)
