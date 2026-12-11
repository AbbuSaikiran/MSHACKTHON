import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Compass,
  FileText,
  Image as ImageIcon,
  Mic,
  Package,
  Paperclip,
  ShoppingBag,
  Slash,
  Sparkles,
  Sprout,
  Square,
  X,
} from 'lucide-react';

const SLASH_COMMANDS = [
  {
    cmd: '/sell',
    title: 'Sell Crop Listing',
    desc: 'Create a farmer crop post (e.g. /sell tomato 400 kg @ 25)',
    template: 'I want to sell my tomato, 400 kg at 25 rupees per kg',
    icon: Sprout,
  },
  {
    cmd: '/buy',
    title: 'Buy Crops / Match Supply',
    desc: 'Find AI-matched farmers near your location',
    template: 'I need 1000 kg tomatoes near Vijayawada',
    icon: ShoppingBag,
  },
  {
    cmd: '/products',
    title: 'Show Live Products',
    desc: 'Display actual marketplace crops & mandi prices',
    template: 'Show actual products in app',
    icon: Package,
  },
  {
    cmd: '/orders',
    title: 'Track Orders',
    desc: 'Jump directly to live order tracking',
    template: 'Open my orders',
    icon: Compass,
  },
  {
    cmd: '/hub',
    title: 'Collection Hub CC001',
    desc: 'Open receiving & warehouse inventory',
    template: 'Open collection centre inventory',
    icon: Sparkles,
  },
];

export function PromptComposer({
  value,
  onChange,
  onSubmit,
  listening,
  liveVolume = 0,
  onToggleMic,
  attachedFiles = [],
  onAttachFiles,
  onRemoveFile,
  placeholder = 'Type "/" for commands, attach crop photo, or press Mic...',
}) {
  const [slashDismissed, setSlashDismissed] = useState(false);
  const fileInputRef = useRef(null);

  const showSlashMenu = useMemo(() => {
    if (slashDismissed) return false;
    return value.startsWith('/');
  }, [value, slashDismissed]);

  const filteredCommands = useMemo(() => {
    if (!value.startsWith('/')) return SLASH_COMMANDS;
    const q = value.toLowerCase();
    return SLASH_COMMANDS.filter(
      (c) => c.cmd.includes(q) || c.title.toLowerCase().includes(q)
    );
  }, [value]);

  const handleFilePick = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    files.forEach((file) => {
      const isImage = file.type.startsWith('image/');
      const reader = new FileReader();
      reader.onload = () => {
        onAttachFiles?.({
          id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          sizeKb: Math.max(1, Math.round(file.size / 1024)),
          isImage,
          previewUrl: isImage ? String(reader.result || '') : null,
        });
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (value.trim() || attachedFiles.length > 0) {
        onSubmit?.(value, attachedFiles);
      }
    }
    if (e.key === 'Escape') {
      setSlashDismissed(true);
    }
  };

  return (
    <div className="relative bg-white border-t border-[#E2EBE0] p-3">
      {/* Slash Command Floating Palette (Prompt Input 1 pattern) */}
      {showSlashMenu && filteredCommands.length > 0 && (
        <div className="absolute bottom-full left-3 right-3 mb-2 bg-white rounded-2xl border border-[#E2EBE0] shadow-xl p-2 z-30 space-y-1 animate-fade-up">
          <div className="px-2.5 py-1 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[#167A43]">
            <span className="flex items-center gap-1">
              <Slash className="w-3 h-3" /> Slash Commands
            </span>
            <button
              type="button"
              onClick={() => setSlashDismissed(true)}
              className="text-[#5C6B5C] hover:text-[#202820] cursor-pointer"
            >
              Esc
            </button>
          </div>
          {filteredCommands.map((item) => (
            <button
              key={item.cmd}
              type="button"
              onClick={() => {
                setSlashDismissed(false);
                onChange(item.template);
              }}
              className="w-full px-3 py-2 rounded-xl hover:bg-[#EAF6EE] flex items-center gap-3 text-left transition cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-[#EAF6EE] text-[#167A43] flex items-center justify-center shrink-0">
                <item.icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-extrabold text-[#202820]">
                  <span className="text-[#167A43] font-mono mr-1.5">{item.cmd}</span>
                  {item.title}
                </div>
                <div className="text-[11px] text-[#5C6B5C] truncate">{item.desc}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Composer Container */}
      <div className="rounded-2xl border-2 border-[#E2EBE0] focus-within:border-[#167A43] bg-[#F7F9F5] p-2.5 space-y-2 transition">
        {/* Attached Files / Crop Images */}
        {attachedFiles.length > 0 && (
          <div className="flex flex-wrap gap-2 pb-1">
            {attachedFiles.map((f) => (
              <div
                key={f.id}
                className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-xl bg-white border border-[#E2EBE0] text-xs shadow-2xs"
              >
                {f.isImage && f.previewUrl ? (
                  <img
                    src={f.previewUrl}
                    alt={f.name}
                    className="w-6 h-6 rounded-md object-cover"
                  />
                ) : (
                  <FileText className="w-4 h-4 text-[#167A43]" />
                )}
                <div className="leading-tight max-w-[130px] truncate">
                  <div className="text-[11px] font-bold text-[#202820] truncate">{f.name}</div>
                  <div className="text-[9px] text-[#5C6B5C]">{f.sizeKb} KB</div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveFile?.(f.id)}
                  className="text-[#5C6B5C] hover:text-red-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Textarea */}
        <textarea
          rows={1}
          value={value}
          onChange={(e) => {
            setSlashDismissed(false);
            onChange(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full resize-none bg-transparent px-1.5 py-1 text-sm font-medium text-[#202820] placeholder:text-[#7D8C7D] outline-none max-h-28"
        />

        {/* Bottom Toolbar: Attach File + Slash Hint + Mic + Send */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.pdf,.csv,.txt"
              onChange={handleFilePick}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#EAF6EE] border border-[#E2EBE0] text-[11px] font-bold text-[#5C6B5C] hover:text-[#167A43] flex items-center gap-1 cursor-pointer transition"
              title="Attach crop image or receipt file"
            >
              <Paperclip className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Attach</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSlashDismissed(false);
                onChange('/');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#EAF6EE] border border-[#E2EBE0] text-[11px] font-bold text-[#5C6B5C] hover:text-[#167A43] flex items-center gap-1 cursor-pointer transition"
              title="Open slash commands"
            >
              <Slash className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Commands</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMic}
              style={{
                transform: listening ? `scale(${1 + liveVolume * 0.14})` : undefined,
              }}
              className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition ${
                listening
                  ? 'bg-red-500 text-white animate-pulse'
                  : 'bg-[#EAF6EE] hover:bg-[#167A43] text-[#167A43] hover:text-white'
              }`}
              title={listening ? 'Stop & send voice prompt' : 'Tap Mic to speak'}
            >
              {listening ? <Square className="w-4 h-4 fill-white" /> : <Mic className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => onSubmit?.(value, attachedFiles)}
              disabled={!value.trim() && attachedFiles.length === 0}
              className="w-9 h-9 rounded-xl bg-[#167A43] hover:bg-[#0B4D25] disabled:opacity-40 text-white flex items-center justify-center cursor-pointer transition"
              title="Send prompt"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
