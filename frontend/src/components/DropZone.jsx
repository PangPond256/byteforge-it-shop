// กล่องรับไฟล์: ลากมาวางหรือกดเลือก
import { useState } from 'react';

export default function DropZone({ accept = 'image/jpeg,image/png,image/webp', multiple, onFiles, children }) {
  const [over, setOver] = useState(false);
  const give = (list) => { if (list.length) onFiles(multiple ? [...list] : [list[0]]); };
  return (
    <label className={`dropzone${over ? ' over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); give(e.dataTransfer.files); }}>
      {children}
      <input type="file" accept={accept} multiple={multiple}
        onChange={(e) => { give(e.target.files); e.target.value = ''; }} />
    </label>
  );
}
