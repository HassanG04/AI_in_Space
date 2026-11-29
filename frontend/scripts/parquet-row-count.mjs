import { open } from 'node:fs/promises';

// Parquet stores FileMetaData as compact Thrift. Only skip the footer schema
// and decode num_rows. Column pages and row groups are never read.
export async function parquetRowCount(path) {
  const file = await open(path);
  try {
    const { size } = await file.stat();
    if (size < 12) throw new Error('Missing Parquet footer');
    const tail = Buffer.alloc(8);
    await file.read(tail, 0, 8, size - 8);
    const length = tail.readUInt32LE();
    if (tail.toString('ascii', 4) !== 'PAR1' || !length || length > Math.min(size - 12, 8 * 1024 * 1024)) {
      throw new Error('Invalid or oversized Parquet footer');
    }
    const footer = Buffer.alloc(length);
    const { bytesRead } = await file.read(footer, 0, length, size - 8 - length);
    if (bytesRead !== length) throw new Error('Incomplete Parquet footer');
    let offset = 0;

    function byte() { return footer.readUInt8(offset++); }
    function integer() {
      let result = 0n;
      for (let shift = 0n; shift < 70n; shift += 7n) {
        const next = byte();
        result |= BigInt(next & 127) << shift;
        if (next < 128) return result;
      }
      throw new Error('Invalid compact integer');
    }
    function signed() {
      const value = integer();
      return Number((value >> 1n) ^ -(value & 1n));
    }
    function skip(type) {
      if (type === 1 || type === 2) return; // Boolean encoded in field header.
      if (type === 3) offset++;
      else if (type >= 4 && type <= 6) integer();
      else if (type === 8) { const length = Number(integer()); offset += length; }
      else if (type === 9) {
        const header = byte();
        const count = header >> 4 === 15 ? Number(integer()) : header >> 4;
        if (count > footer.length) throw new Error('Invalid compact list');
        for (let index = 0; index < count; index++) skip(header & 15);
      } else if (type === 12) fields();
      else throw new Error('Unexpected Parquet schema field type ' + type);
    }
    function fields(root = false) {
      let id = 0;
      for (let header = byte(); header; header = byte()) {
        id = (header >> 4) ? id + (header >> 4) : signed();
        const type = header & 15;
        if (root && id === 3 && type === 6) return signed();
        skip(type);
      }
      return null;
    }

    const count = fields(true);
    if (!Number.isSafeInteger(count) || count < 0) throw new Error('Invalid Parquet row count');
    return count;
  } finally {
    await file.close();
  }
}
