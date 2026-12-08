import React, { useRef, useState } from 'react';
import { ImagePlus, RotateCcw, Trash2 } from 'lucide-react';
import { DEFAULT_FRAMING, type ImageFraming } from '../types';

interface ImageUploaderProps {
  label: string;
  imageUrl: string | null;
  fileName: string;
  onUpload: (file: File) => void;
  onClear: () => void;
  framing?: ImageFraming;
  onFramingChange?: (framing: ImageFraming) => void;
  compact?: boolean;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  label,
  imageUrl,
  fileName,
  onUpload,
  onClear,
  framing,
  onFramingChange,
  compact = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) return;
    onUpload(file);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[#3c4043]">{label}</span>
        {imageUrl && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#d93025] hover:text-[#b31412] transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove
          </button>
        )}
      </div>

      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`relative flex items-center gap-3 rounded-xl border border-dashed transition-all cursor-pointer ${
          compact ? 'p-2.5' : 'p-3'
        } ${
          isDragging
            ? 'border-[#1a73e8] bg-[#e8f0fe]'
            : 'border-[#dadce0] bg-[#f8f9fa] hover:border-[#1a73e8]/60 hover:bg-[#f1f3f4]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />

        {imageUrl ? (
          <img
            src={imageUrl}
            alt={label}
            className={`${
              compact ? 'w-11 h-11' : 'w-14 h-14'
            } rounded-lg object-cover border border-[#dadce0] shrink-0 bg-white`}
          />
        ) : (
          <div
            className={`${
              compact ? 'w-11 h-11' : 'w-14 h-14'
            } rounded-lg bg-white border border-[#dadce0] flex items-center justify-center shrink-0 text-[#5f6368]`}
          >
            <ImagePlus className="w-5 h-5 text-[#1a73e8]" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-[#202124] truncate">
            {imageUrl ? fileName || 'Image loaded' : 'Click or drag & drop image'}
          </p>
          <p className="text-xs text-[#5f6368]">
            {imageUrl ? 'Click or drop a new image to replace' : 'PNG, JPG, WebP supported'}
          </p>
        </div>
      </div>

      {imageUrl && framing && onFramingChange && (
        <div className="rounded-xl bg-[#f8f9fa] border border-[#e0e3e7] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#5f6368]">
              Photo Framing
            </span>
            <button
              type="button"
              onClick={() => onFramingChange({ ...DEFAULT_FRAMING })}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1a73e8] hover:text-[#174ea6] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset crop
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#5f6368]">
                <span>Zoom</span>
                <span className="font-mono text-[#202124]">{framing.zoom.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={1}
                max={2.4}
                step={0.02}
                value={framing.zoom}
                onChange={(e) =>
                  onFramingChange({ ...framing, zoom: parseFloat(e.target.value) })
                }
                className="w-full accent-[#1a73e8] cursor-pointer"
              />
            </label>

            <label className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#5f6368]">
                <span>Move X</span>
                <span className="font-mono text-[#202124]">{framing.offsetX}</span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                step={1}
                value={framing.offsetX}
                onChange={(e) =>
                  onFramingChange({ ...framing, offsetX: parseInt(e.target.value, 10) })
                }
                className="w-full accent-[#1a73e8] cursor-pointer"
              />
            </label>

            <label className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#5f6368]">
                <span>Move Y</span>
                <span className="font-mono text-[#202124]">{framing.offsetY}</span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                step={1}
                value={framing.offsetY}
                onChange={(e) =>
                  onFramingChange({ ...framing, offsetY: parseInt(e.target.value, 10) })
                }
                className="w-full accent-[#1a73e8] cursor-pointer"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
