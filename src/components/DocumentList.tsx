import React from 'react';
import { ProjectDocument } from '../types/Project';
import {
  FileText,
  FilePlus,
  Trash2,
  Sparkles,
  ExternalLink,
  Eye,
} from 'lucide-react';

interface DocumentListProps {
  documents: ProjectDocument[];
  projectId: string;
  onAddDocument: () => void;
  onRemoveDocument?: (docId: string) => void;
  onReadDocument?: (doc: ProjectDocument) => void;
}

function getDocIcon(docType: string | null) {
  switch (docType) {
    case 'pdf': return '📕';
    case 'md': return '📝';
    case 'docx': return '📘';
    case 'txt': return '📄';
    case 'auto-generated': return '🤖';
    default: return '📄';
  }
}

export default function DocumentList({
  documents,
  projectId,
  onAddDocument,
  onRemoveDocument,
  onReadDocument,
}: DocumentListProps) {
  return (
    <div className="space-y-3 animate-fade-in">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-zinc-400">
          Documents ({documents.length})
        </h4>
        <button onClick={onAddDocument} className="btn-ghost text-xs">
          <FilePlus className="w-3.5 h-3.5" />
          Add Document
        </button>
      </div>

      {documents.length === 0 ? (
        <div className="glass-panel p-6 text-center">
          <FileText className="w-8 h-8 text-zinc-700 mx-auto mb-2" />
          <p className="text-xs text-zinc-600">
            No documents attached. Add documents or generate an AI report.
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between p-3 rounded-lg bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.04] transition-all group"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <span className="text-lg flex-shrink-0">{getDocIcon(doc.docType)}</span>
                <div className="min-w-0">
                  <p className="text-sm text-zinc-300 truncate font-medium">
                    {doc.fileName}
                  </p>
                  <p className="text-[10px] text-zinc-600 truncate font-mono">
                    {doc.filePath}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                {doc.isAiGenerated && (
                  <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> AI
                  </span>
                )}
                {onReadDocument && (doc.isAiGenerated || doc.docType === 'md' || doc.docType === 'txt') && (
                  <button
                    onClick={() => onReadDocument(doc)}
                    className="p-1.5 text-zinc-600 hover:text-indigo-400 opacity-0 group-hover:opacity-100 transition-all"
                    title="Read in App"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                )}
                {onRemoveDocument && (
                  <button
                    onClick={() => onRemoveDocument(doc.id)}
                    className="p-1.5 text-zinc-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                    title="Delete Document"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
