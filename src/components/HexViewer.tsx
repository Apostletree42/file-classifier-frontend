import { useState, useEffect } from 'react';

interface Props {
  file: File;
  byteOffset: number;
}

export default function HexViewer({ file, byteOffset }: Props) {
  const [bytes, setBytes] = useState<Uint8Array | null>(null);

  useEffect(() => {
    const slice = file.slice(byteOffset, byteOffset + 512);
    slice.arrayBuffer().then((buf) => setBytes(new Uint8Array(buf)));
  }, [file, byteOffset]);

  if (!bytes) return null;

  const rows: { offset: number; hex: string[]; ascii: string }[] = [];
  for (let i = 0; i < bytes.length; i += 16) {
    const chunk = bytes.slice(i, i + 16);
    const hex = Array.from(chunk).map((b) => b.toString(16).padStart(2, '0'));
    const ascii = Array.from(chunk)
      .map((b) => (b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : '.'))
      .join('');
    rows.push({ offset: i, hex, ascii });
  }

  const blockNum = Math.floor(byteOffset / 512);

  return (
    <div className="hex-panel">
      <div className="hex-panel-header">
        <h3>Hex View</h3>
        <span className="hex-panel-meta">
          Block {blockNum} · 0x{byteOffset.toString(16).toUpperCase().padStart(6, '0')}
        </span>
      </div>
      <div className="hex-content">
        <pre className="hex-pre">
          <span className="hex-header-row">{'Offset    00 01 02 03 04 05 06 07  08 09 0A 0B 0C 0D 0E 0F  ASCII\n'}</span>
          {rows.map((row) => (
            <div key={row.offset} className="hex-row">
              <span className="hex-offset">{row.offset.toString(16).padStart(8, '0')}</span>
              {'  '}
              {row.hex.slice(0, 8).join(' ')}
              {'  '}
              {row.hex.slice(8).join(' ')}
              {row.hex.length < 16 ? ' '.repeat((16 - row.hex.length) * 3) : ''}
              {'  '}
              <span className="hex-ascii">{row.ascii}</span>
              {'\n'}
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}
