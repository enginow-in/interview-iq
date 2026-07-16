import React from 'react';
import Editor from '@monaco-editor/react';

function CodeEditor({ value, onChange }) {
  return (
    <div className="w-full h-64 sm:h-80 border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
      <Editor
        height="100%"
        defaultLanguage="javascript"
        theme="vs-dark"
        value={value}
        onChange={(val) => onChange(val || '')}
        options={{ minimap: { enabled: false }, fontSize: 14 }}
      />
    </div>
  );
}

export default CodeEditor;
