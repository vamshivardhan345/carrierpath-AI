import React, { useState } from "react";
import { Plus, X } from "lucide-react";

export function TagInput({
  label,
  values = [],
  onChange,
  placeholder = "Type and press Enter...",
  suggestions = [],
  tagTone = "primary",
}) {
  const [inputValue, setInputValue] = useState("");

  const addTag = (raw) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    const exists = values.some((v) => v.toLowerCase() === cleaned.toLowerCase());
    if (!exists) {
      onChange([...values, cleaned]);
    }
    setInputValue("");
  };

  const removeTag = (index) => {
    onChange(values.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(inputValue);
    }
  };

  const toneClass =
    tagTone === "secondary"
      ? "bg-[#36CFC9]/10 border-[#36CFC9]/30 text-[#36CFC9]"
      : "bg-[#4F8CFF]/10 border-[#4F8CFF]/30 text-[#F1F5F9]";

  const unusedSuggestions = suggestions.filter(
    (s) => !values.some((v) => v.toLowerCase() === s.toLowerCase())
  );

  return (
    <div>
      {label && (
        <label className="block text-sm font-medium text-[#F1F5F9] mb-2">
          {label}
        </label>
      )}
      <div className="flex gap-2">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="flex-1 bg-[#0D1117] border border-[#273444] rounded-lg px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#4F8CFF] transition-colors"
        />
        <button
          type="button"
          onClick={() => addTag(inputValue)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0D1117] border border-[#273444] text-sm font-medium text-[#F1F5F9] hover:border-[#4F8CFF] transition-colors"
        >
          <Plus className="w-4 h-4 text-[#4F8CFF]" />
          Add
        </button>
      </div>

      {values.length > 0 ? (
        <div className="flex flex-wrap gap-2 mt-3">
          {values.map((tag, idx) => (
            <span
              key={`${tag}-${idx}`}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium ${toneClass}`}
            >
              {tag}
              <button
                type="button"
                onClick={() => removeTag(idx)}
                aria-label={`Remove ${tag}`}
                className="text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="text-xs text-[#94A3B8] mt-2">No items added yet.</p>
      )}

      {unusedSuggestions.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[#94A3B8] mr-1">Quick add:</span>
          {unusedSuggestions.slice(0, 6).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => addTag(item)}
              className="text-xs px-2 py-0.5 rounded border border-[#273444] bg-[#0D1117] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#4F8CFF] transition-colors"
            >
              + {item}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
