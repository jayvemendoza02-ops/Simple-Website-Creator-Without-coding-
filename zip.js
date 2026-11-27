/* Openframe — minimal ZIP writer (STORE, UTF-8) so exports need no libraries. */
(function (WB) {
  'use strict';

  let TABLE = null;
  function crcTable() {
    if (TABLE) return TABLE;
    TABLE = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      TABLE[n] = c >>> 0;
    }
    return TABLE;
  }

  function crc32(bytes) {
    const t = crcTable();
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = t[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function u16(v) { return [v & 0xFF, (v >>> 8) & 0xFF]; }
  function u32(v) { return [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF]; }

  function zipBlob(files) {
    const enc = new TextEncoder();
    const now = new Date();
    const time = ((now.getHours() << 11) | (now.getMinutes() << 5) | (Math.floor(now.getSeconds() / 2))) & 0xFFFF;
    const date = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;

    const chunks = [];
    const central = [];
    let offset = 0;

    files.forEach(function (file) {
      const name = enc.encode(file.name);
      const data = typeof file.text === 'string' ? enc.encode(file.text) : file.text;
      const crc = crc32(data);

      const local = new Uint8Array([].concat(
        u32(0x04034B50), u16(20), u16(0x0800), u16(0), u16(time), u16(date),
        u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0)
      ));
      chunks.push(local, name, data);

      central.push(new Uint8Array([].concat(
        u32(0x02014B50), u16(20), u16(20), u16(0x0800), u16(0), u16(time), u16(date),
        u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0),
        u16(0), u16(0), u32(0), u32(offset)
      )), name);

      offset += local.length + name.length + data.length;
    });

    const centralSize = central.reduce(function (n, c) { return n + c.length; }, 0);
    const end = new Uint8Array([].concat(
      u32(0x06054B50), u16(0), u16(0), u16(files.length), u16(files.length),
      u32(centralSize), u32(offset), u16(0)
    ));

    return new Blob(chunks.concat(central, [end]), { type: 'application/zip' });
  }

  WB.zip = { blob: zipBlob };
})(window.WB = window.WB || {});
