import React, { useState } from 'react';
import { History, Search, Star, Trash2 } from 'lucide-react';
import { getLangMeta } from '../../services/translateAPI';

export function TranslationHistory({
  history,
  onSelect,
  onToggleStar,
  onDelete,
  onClearAll,
}) {
  const [query, setQuery] = useState('');
  const [onlyStarred, setOnlyStarred] = useState(false);

  const filtered = history.filter((item) => {
    if (onlyStarred && !item.starred) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.sourceText.toLowerCase().includes(q) ||
      item.translatedText.toLowerCase().includes(q)
    );
  });

  return (
    <div className="bg-white rounded-3xl border border-[#DADCE0] p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-[#4285F4]" />
          <h3 className="font-bold text-base text-[#202124]">Translation History</h3>
          <span className="px-2 py-0.5 rounded-full bg-[#E8F0FE] text-[#1A73E8] text-xs font-bold">
            {history.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setOnlyStarred((v) => !v)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1 cursor-pointer transition ${
              onlyStarred
                ? 'bg-[#FEF7E0] border-[#F4B942] text-amber-900'
                : 'bg-[#F8F9FA] border-[#DADCE0] text-[#5F6368]'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${onlyStarred ? 'fill-[#F4B942] text-[#F4B942]' : ''}`} />
            Saved
          </button>

          {history.length > 0 && (
            <button
              onClick={onClearAll}
              className="px-3 py-1.5 rounded-full text-xs font-bold text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 cursor-pointer"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F8F9FA] border border-[#DADCE0]">
        <Search className="w-4 h-4 text-[#5F6368]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search past translations..."
          className="w-full bg-transparent text-xs outline-none text-[#202124]"
        />
      </div>

      <div className="space-y-2.5 max-h-80 overflow-y-auto no-scrollbar">
        {filtered.map((item) => {
          const srcName = getLangMeta(item.sourceLang).name;
          const tgtName = getLangMeta(item.targetLang).name;
          return (
            <div
              key={item.id}
              className="p-3.5 rounded-2xl bg-[#F8F9FA] hover:bg-[#E8F0FE]/40 border border-[#E8EAED] flex items-start justify-between gap-3 transition"
            >
              <button
                onClick={() => onSelect(item)}
                className="flex-1 text-left min-w-0 cursor-pointer"
              >
                <div className="text-[11px] font-bold text-[#1A73E8] mb-1">
                  {srcName} → {tgtName} • {item.createdAt}
                </div>
                <div className="text-xs font-medium text-[#5F6368] truncate">{item.sourceText}</div>
                <div className="text-sm font-bold text-[#202124] mt-0.5 break-words">
                  {item.translatedText}
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => onToggleStar(item.id)}
                  className="p-1.5 rounded-lg hover:bg-white cursor-pointer"
                  title="Save translation"
                >
                  <Star
                    className={`w-4 h-4 ${
                      item.starred ? 'fill-[#F4B942] text-[#F4B942]' : 'text-[#80868B]'
                    }`}
                  />
                </button>
                <button
                  onClick={() => onDelete(item.id)}
                  className="p-1.5 rounded-lg hover:bg-white text-[#80868B] hover:text-red-600 cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="py-8 text-center text-xs text-[#5F6368]">
            No translations found in history yet.
          </div>
        )}
      </div>
    </div>
  );
}
