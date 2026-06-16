import React, { useRef, useEffect, useCallback, useState } from 'react';
import {
  Bold, Italic, Underline, Strikethrough, Link, Image as ImageIcon,
  List, ListOrdered, Quote, Code, AlignLeft, AlignCenter, AlignRight,
  Minus, Undo, Redo, Type, RemoveFormatting,
} from 'lucide-react';

const FORMATS = [
  { label: 'Paragraph',    tag: 'p'          },
  { label: 'Heading 1',    tag: 'h1'         },
  { label: 'Heading 2',    tag: 'h2'         },
  { label: 'Heading 3',    tag: 'h3'         },
  { label: 'Heading 4',    tag: 'h4'         },
  { label: 'Blockquote',   tag: 'blockquote' },
  { label: 'Code Block',   tag: 'pre'        },
];

function ToolbarBtn({ icon: Icon, title, onClick, active, disabled }) {
  return (
    <button
      type="button"
      className={`rte-btn${active ? ' active' : ''}`}
      title={title}
      onClick={onClick}
      disabled={disabled}
      onMouseDown={e => e.preventDefault()}
    >
      <Icon size={14} />
    </button>
  );
}

function ToolbarSep() {
  return <span className="rte-sep" />;
}

export default function RichTextEditor({ value = '', onChange, placeholder = 'Start writing…', minHeight = 320 }) {
  const editorRef  = useRef(null);
  const savedRange = useRef(null);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl,       setLinkUrl]       = useState('');
  const [formatTag,     setFormatTag]     = useState('p');

  // Initialise once — intentionally empty deps so we don't re-run on every value change
  useEffect(() => {
    if (editorRef.current && !editorRef.current.innerHTML && value) {
      editorRef.current.innerHTML = value;
    }
  }, []); // eslint-disable-line

  // Sync external value changes (e.g. when editing existing post)
  useEffect(() => {
    if (editorRef.current && value !== editorRef.current.innerHTML) {
      editorRef.current.innerHTML = value;
    }
  }, [value]);

  const saveRange = useCallback(() => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) savedRange.current = sel.getRangeAt(0).cloneRange();
  }, []);

  const restoreRange = useCallback(() => {
    if (!savedRange.current) return;
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(savedRange.current);
    editorRef.current?.focus();
  }, []);

  const exec = useCallback((cmd, val = null) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, val);
    onChange(editorRef.current?.innerHTML || '');
  }, [onChange]);

  const handleFormatBlock = useCallback((tag) => {
    setFormatTag(tag);
    exec('formatBlock', tag);
  }, [exec]);

  const handleLink = useCallback(() => {
    saveRange();
    setLinkUrl('');
    setShowLinkInput(true);
  }, [saveRange]);

  const insertLink = useCallback(() => {
    if (!linkUrl.trim()) return;
    restoreRange();
    exec('createLink', linkUrl.trim());
    setShowLinkInput(false);
    setLinkUrl('');
  }, [linkUrl, restoreRange, exec]);

  const handleImage = useCallback(() => {
    const url = window.prompt('Image URL (or use Media Library below):');
    if (url) exec('insertImage', url);
  }, [exec]);

  const handleInput = useCallback(() => {
    onChange(editorRef.current?.innerHTML || '');
  }, [onChange]);

  return (
    <div className="rte-wrap">
      {/* Toolbar */}
      <div className="rte-toolbar">
        {/* Format block dropdown */}
        <div className="rte-format-wrap">
          <Type size={13} className="rte-format-icon" />
          <select
            className="rte-format-sel"
            value={formatTag}
            onChange={e => handleFormatBlock(e.target.value)}
            onMouseDown={e => e.stopPropagation()}
          >
            {FORMATS.map(f => (
              <option key={f.tag} value={f.tag}>{f.label}</option>
            ))}
          </select>
        </div>

        <ToolbarSep />

        <ToolbarBtn icon={Bold}          title="Bold (Ctrl+B)"          onClick={() => exec('bold')} />
        <ToolbarBtn icon={Italic}        title="Italic (Ctrl+I)"        onClick={() => exec('italic')} />
        <ToolbarBtn icon={Underline}     title="Underline (Ctrl+U)"     onClick={() => exec('underline')} />
        <ToolbarBtn icon={Strikethrough} title="Strikethrough"          onClick={() => exec('strikeThrough')} />

        <ToolbarSep />

        <ToolbarBtn icon={AlignLeft}     title="Align Left"             onClick={() => exec('justifyLeft')} />
        <ToolbarBtn icon={AlignCenter}   title="Align Center"           onClick={() => exec('justifyCenter')} />
        <ToolbarBtn icon={AlignRight}    title="Align Right"            onClick={() => exec('justifyRight')} />

        <ToolbarSep />

        <ToolbarBtn icon={List}          title="Bullet List"            onClick={() => exec('insertUnorderedList')} />
        <ToolbarBtn icon={ListOrdered}   title="Numbered List"          onClick={() => exec('insertOrderedList')} />
        <ToolbarBtn icon={Quote}         title="Blockquote"             onClick={() => exec('formatBlock', 'blockquote')} />
        <ToolbarBtn icon={Code}          title="Inline Code"            onClick={() => exec('formatBlock', 'pre')} />
        <ToolbarBtn icon={Minus}         title="Horizontal Rule"        onClick={() => exec('insertHorizontalRule')} />

        <ToolbarSep />

        <ToolbarBtn icon={Link}          title="Insert Link"            onClick={handleLink} />
        <ToolbarBtn icon={ImageIcon}     title="Insert Image URL"       onClick={handleImage} />

        <ToolbarSep />

        <ToolbarBtn icon={Undo}              title="Undo (Ctrl+Z)"      onClick={() => exec('undo')} />
        <ToolbarBtn icon={Redo}              title="Redo (Ctrl+Y)"      onClick={() => exec('redo')} />
        <ToolbarBtn icon={RemoveFormatting}  title="Remove Formatting"  onClick={() => exec('removeFormat')} />
      </div>

      {/* Link input bar */}
      {showLinkInput && (
        <div className="rte-link-bar">
          <span className="rte-link-label">URL:</span>
          <input
            className="rte-link-input"
            type="url"
            placeholder="https://example.com"
            value={linkUrl}
            onChange={e => setLinkUrl(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') insertLink(); if (e.key === 'Escape') setShowLinkInput(false); }}
            autoFocus
          />
          <button type="button" className="rte-link-ok"     onClick={insertLink}>Insert</button>
          <button type="button" className="rte-link-cancel" onClick={() => setShowLinkInput(false)}>Cancel</button>
        </div>
      )}

      {/* Editable area */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        className="rte-body"
        style={{ minHeight }}
        data-placeholder={placeholder}
        onInput={handleInput}
        onKeyUp={saveRange}
        onMouseUp={saveRange}
        onBlur={saveRange}
      />

      {/* Footer */}
      <div className="rte-footer">
        <span className="rte-wordcount">
          {editorRef.current
            ? (editorRef.current.innerText.trim().split(/\s+/).filter(Boolean).length)
            : 0} words
        </span>
        <span className="rte-hint">Ctrl+B Bold · Ctrl+I Italic · Ctrl+Z Undo</span>
      </div>
    </div>
  );
}
