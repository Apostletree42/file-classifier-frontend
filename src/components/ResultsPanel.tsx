const getFileIcon = (ext: string): string => {
  const icons: Record<string, string> = {
    pdf: '📕', doc: '📘', docx: '📘', txt: '📝',
    jpg: '🖼️', jpeg: '🖼️', png: '🖼️', gif: '🎞️',
    mp3: '🎵', wav: '🎵', mp4: '🎬', avi: '🎬',
    zip: '📦', rar: '📦', exe: '⚙️', dll: '🔧',
    html: '🌐', json: '📋', xml: '📰', py: '🐍',
    java: '☕', cpp: '⚡', sqlite: '🗄️',
  };
  return icons[ext.toLowerCase()] || '📄';
};

interface Prediction {
  class_name: string;
  category: string;
  confidence: number;
  class_id: number;
}

interface BlockResult {
  index?: number;
  offset?: number;
  top5: Prediction[];
}

export interface PredictResult {
  filename: string;
  file_size: number;
  total_blocks: number;
  analyzed_blocks: number;
  sampling_mode: 'random' | 'sequential';
  signature_detected?: string | null;
  aggregate_top5: Prediction[];
  blocks: BlockResult[];
}

interface Props {
  result: PredictResult;
  onBlockClick: (byteOffset: number) => void;
  selectedOffset: number | null;
}

const CAT_CLASS: Record<string, string> = {
  Raw: 'cat-Raw', Bitmap: 'cat-Bitmap', Vector: 'cat-Vector',
  Video: 'cat-Video', Archive: 'cat-Archive', Executables: 'cat-Executables',
  Office: 'cat-Office', Published: 'cat-Published',
  'Human-readable': 'cat-Human-readable', Audio: 'cat-Audio', Other: 'cat-Other',
};

export default function ResultsPanel({ result, onBlockClick, selectedOffset }: Props) {
  const top = result.aggregate_top5[0];
  const rest = result.aggregate_top5.slice(1);

  const formatSize = (b: number) => {
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="results-component">
      {/* ── Meta bar ── */}
      <div className="result-meta-bar">
        <div className="result-meta-left">
          <div className="results-file-badge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 14, height: 14, flexShrink: 0 }}>
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
              <polyline points="14,2 14,8 20,8" />
            </svg>
            <span>{result.filename}</span>
          </div>
          <span className="result-meta-text">
            {formatSize(result.file_size)} · {result.analyzed_blocks}/{result.total_blocks} blocks sampled
            {result.sampling_mode === 'random' && ' · random'}
          </span>
        </div>
        <div className="result-meta-right">
          {result.signature_detected && (
            <span className="signature-badge">Sig: {result.signature_detected}</span>
          )}
          {result.filename.includes('.') && (
            <span className="result-ext-badge">.{result.filename.split('.').pop()?.toUpperCase()}</span>
          )}
        </div>
      </div>

      {/* ── Aggregate top-5 ── */}
      <div className="results-body results-body--left">
        <div className="top-prediction">
          <span className="top-label">Best Match</span>
          <div className="top-result top-result--left">
            <span className="top-icon">{getFileIcon(top.class_name)}</span>
            <span className="top-ext">.{top.class_name}</span>
            <span className={`cat-badge ${CAT_CLASS[top.category] || 'cat-Other'}`}>{top.category}</span>
            <span className="top-confidence">{(top.confidence * 100).toFixed(1)}%</span>
          </div>
        </div>

        <div className="other-predictions">
          <span className="other-label">Other Possibilities</span>
          <div className="predictions-list">
            {rest.map((pred, idx) => (
              <div key={idx} className="prediction-row">
                <div className="prediction-row-left">
                  <span className="row-rank">#{idx + 2}</span>
                  <span className="row-icon">{getFileIcon(pred.class_name)}</span>
                  <span className="row-ext">.{pred.class_name}</span>
                  <span className={`cat-badge ${CAT_CLASS[pred.category] || 'cat-Other'}`}>{pred.category}</span>
                </div>
                <div className="prediction-row-right">
                  <div className="row-bar">
                    <div className="row-bar-fill" style={{ width: `${pred.confidence * 100}%` }} />
                  </div>
                  <span className="row-confidence">{(pred.confidence * 100).toFixed(1)}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Per-block predictions ── */}
      <div className="blocks-panel">
        <div className="blocks-panel-header">
          <h3>Per-Block Predictions</h3>
          <span className="section-hint">↓ click a block to view hex</span>
        </div>
        <div className="blocks-list">
          {result.blocks.map((block, i) => {
            const byteOffset = block.index !== undefined
              ? block.index * 512
              : (block.offset ?? i * 512);
            const label = block.index !== undefined
              ? `Block ${block.index}`
              : `@${block.offset}`;
            const topBlock = block.top5[0];
            const isSelected = selectedOffset === byteOffset;

            return (
              <div
                key={byteOffset}
                className={`block-item ${isSelected ? 'selected' : ''}`}
                onClick={() => onBlockClick(byteOffset)}
              >
                <div className="block-item-left">
                  <span className="block-addr">{label}</span>
                  <span className="block-top-label">{topBlock.class_name}</span>
                  <span className={`cat-badge ${CAT_CLASS[topBlock.category] || 'cat-Other'}`}>
                    {topBlock.category}
                  </span>
                </div>
                <div className="block-item-right">
                  <span className="block-conf">{(topBlock.confidence * 100).toFixed(1)}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
