"use client";

import { useState, useRef, useEffect, useId } from "react";
import { ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslations } from "next-intl";
import styles from "./CustomSelect.module.css";

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: string[] | { label: string; value: string }[];
  placeholder?: string;
  allowCustom?: boolean; // If true, acts as input + dropdown
  className?: string;
  required?: boolean;
  disabled?: boolean;
  size?: "small" | "medium";
  /** Forwarded to the internal input/button so an external `<label htmlFor>` can target it. */
  id?: string;
}

export default function CustomSelect({
  value,
  onChange,
  options,
  placeholder,
  allowCustom = false,
  className = "",
  required = false,
  disabled = false,
  size = "medium",
  id,
}: CustomSelectProps) {
  const t = useTranslations("components.customSelect");
  // Fall back to a localized default instead of a hardcoded string, so
  // callers that don't pass `placeholder` still respect the active locale.
  const effectivePlaceholder = placeholder ?? t("placeholder");
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState(value);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  // Normalize options
  const normalizedOptions = options.map(opt =>
    typeof opt === 'string' ? { label: opt, value: opt } : opt
  );

  // Sync input value when value prop changes externally (e.g. form reset)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInputValue(value);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        if (allowCustom && inputValue !== value) {
          onChange(inputValue); // commit typed value if clicked outside
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [allowCustom, inputValue, value, onChange]);

  const filteredOptions = allowCustom
    ? normalizedOptions.filter(o => o.label.toLowerCase().includes(inputValue.toLowerCase()))
    : normalizedOptions;

  // Keep the highlighted option in range whenever the visible list changes
  // (filtering, opening/closing) so arrow-key navigation never points at a
  // stale/out-of-bounds index.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHighlightedIndex((prev) => {
      if (!isOpen || filteredOptions.length === 0) return -1;
      if (prev >= filteredOptions.length) return filteredOptions.length - 1;
      return prev;
    });
  }, [isOpen, filteredOptions.length]);

  const handleOptionClick = (val: string) => {
    setInputValue(val);
    onChange(val);
    setIsOpen(false);
  };

  const selectedLabel = normalizedOptions.find(o => o.value === value)?.label || value;

  // Shared keyboard handling for navigating the listbox with arrow keys,
  // selecting with Enter, and dismissing with Escape — usable both from the
  // trigger button and (for allowCustom) the text input.
  const handleListKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0 ? -1 : (prev + 1) % filteredOptions.length
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0 ? -1 : (prev - 1 + filteredOptions.length) % filteredOptions.length
      );
    } else if (e.key === "Enter") {
      if (isOpen && highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
        e.preventDefault();
        handleOptionClick(filteredOptions[highlightedIndex].value);
      }
    } else if (e.key === "Escape") {
      if (isOpen) {
        e.preventDefault();
        setIsOpen(false);
      }
    }
  };

  const activeOptionId =
    isOpen && highlightedIndex >= 0 && highlightedIndex < filteredOptions.length
      ? `${listboxId}-option-${highlightedIndex}`
      : undefined;

  return (
    <div className={`${styles.container} ${className}`} ref={containerRef}>
      {allowCustom ? (
        <div className={styles.inputWrapper}>
          <input
            id={id}
            type="text"
            className={`${styles.input} ${size === "small" ? styles.inputSmall : ""}`}
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              onChange(e.target.value); // emit immediately for custom
              setIsOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !(isOpen && highlightedIndex >= 0)) {
                e.preventDefault();
                onChange(inputValue);
                setIsOpen(false);
                return;
              }
              handleListKeyDown(e);
            }}
            onFocus={() => !disabled && setIsOpen(true)}
            placeholder={effectivePlaceholder}
            required={required}
            disabled={disabled}
            role="combobox"
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            aria-autocomplete="list"
          />
          <ChevronDown
            className={`${styles.icon} ${isOpen ? styles.iconOpen : ""}`}
            size={size === "small" ? 16 : 20}
            onClick={() => !disabled && setIsOpen(!isOpen)}
          />
        </div>
      ) : (
        <button
          id={id}
          type="button"
          className={`${styles.button} ${size === "small" ? styles.buttonSmall : ""}`}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          onKeyDown={handleListKeyDown}
          disabled={disabled}
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
        >
          <span className={styles.label}>{value ? selectedLabel : effectivePlaceholder}</span>
          <ChevronDown
            className={`${styles.icon} ${isOpen ? styles.iconOpen : ""}`}
            size={size === "small" ? 16 : 20}
          />
        </button>
      )}

      {/* Hidden input for form submission if not allowCustom */}
      {!allowCustom && required && (
        <input
          type="text"
          value={value}
          onChange={() => {}}
          required
          style={{ position: 'absolute', opacity: 0, height: 0, width: 0, pointerEvents: 'none' }}
          aria-hidden="true"
          tabIndex={-1}
        />
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.ul
            id={listboxId}
            role="listbox"
            className={styles.dropdown}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
          >
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt, i) => (
                <li
                  key={`${opt.value}-${i}`}
                  id={`${listboxId}-option-${i}`}
                  role="option"
                  aria-selected={value === opt.value}
                  tabIndex={-1}
                  className={`${styles.option} ${value === opt.value ? styles.selected : ""} ${highlightedIndex === i ? styles.highlighted : ""}`}
                  onMouseEnter={() => setHighlightedIndex(i)}
                  onClick={() => handleOptionClick(opt.value)}
                >
                  {opt.label}
                </li>
              ))
            ) : (
              <li className={styles.noResults} role="presentation">
                {allowCustom && inputValue.trim() !== ""
                  ? t("createNew", { value: inputValue })
                  : t("noOptions")}
              </li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
